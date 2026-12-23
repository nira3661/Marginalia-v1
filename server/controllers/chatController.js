import { body, param } from "express-validator";
import { PIECE_COLLECTIONS, Piece } from "../models/index.js";
import { AppError } from "../utils/AppError.js";
import { logger } from "../utils/logger.js";

function getAiConfig() {
  const apiKey = process.env.AI_API_KEY || process.env.LOVABLE_API_KEY || "";
  const baseUrl = (process.env.AI_BASE_URL || "https://api.openai.com/v1").replace(/\/+$/, "");
  const model = process.env.AI_MODEL || "gpt-4o-mini";
  return { apiKey, baseUrl, model };
}

const chatMessagesValidation = [
  body("messages")
    .isArray({ min: 1, max: 40 })
    .withMessage("messages must be an array of 1 to 40 messages"),
  body("messages.*.role")
    .isIn(["user", "assistant"])
    .withMessage("Each message role must be 'user' or 'assistant'"),
  body("messages.*.content")
    .isString()
    .isLength({ min: 1, max: 4000 })
    .withMessage("Each message content must be 1 to 4,000 characters"),
];

export const chatValidation = [
  body("pieceId").isUUID().withMessage("pieceId must be a valid UUID"),
  ...chatMessagesValidation,
];

export const pieceParamChatValidation = [
  param("pieceId").isUUID().withMessage("pieceId must be a valid UUID"),
  ...chatMessagesValidation,
];

export const draftAnalysisValidation = [
  param("pieceId").optional().isUUID().withMessage("pieceId must be a valid UUID"),
  body("title")
    .optional()
    .isString()
    .isLength({ max: 300 })
    .withMessage("title must be at most 300 characters"),
  body("body")
    .isString()
    .custom((val) => val.trim().length > 0)
    .withMessage("Write something first")
    .isLength({ max: 60000 })
    .withMessage("body must be at most 60,000 characters"),
  body("collection")
    .isIn(PIECE_COLLECTIONS)
    .withMessage("collection must be 'own' or 'loved'"),
  body("originalAuthor")
    .optional({ nullable: true })
    .isString()
    .isLength({ max: 300 })
    .withMessage("originalAuthor must be at most 300 characters"),
];

/**
 * POST /api/public/chat  (also mounted at POST /api/pieces/:pieceId/chat)
 * Right edge drawer: mirrors src/routes/api/public/chat.ts.
 * Only discusses public/unlisted pieces loaded server-side from MongoDB.
 */
export async function publicChat(req, res, next) {
  try {
    const pieceId = req.params.pieceId || req.body.pieceId;
    const { messages } = req.body;

    const piece = await Piece.findOne({
      _id: pieceId,
      visibility: { $in: ["public", "unlisted"] },
    })
      .select("title body collection original_author source music_title analysis")
      .lean();

    if (!piece) {
      return next(new AppError("Piece not found", 404));
    }

    const { apiKey, baseUrl, model } = getAiConfig();
    if (!apiKey) {
      return next(
        new AppError(
          "AI reading companion is not configured. Set AI_API_KEY (or LOVABLE_API_KEY) in server/.env.",
          503,
        ),
      );
    }

    const whose =
      piece.collection === "own"
        ? "It was written by the owner of this archive."
        : `The archive owner saved it because they love it${piece.original_author ? `; it was written by ${piece.original_author}` : ""}${piece.source ? ` (${piece.source})` : ""}.`;

    const instructions = [
      "You are a thoughtful reading companion inside a quiet personal writing archive.",
      "Discuss only the piece below with the reader: meaning, images, craft, feelings it stirs, connections.",
      "Be concise (usually under 150 words), curious and warm. Ask a question back when it helps.",
      "If asked about unrelated topics, gently steer back to the piece.",
      whose,
      piece.music_title ? `It is paired with the music: ${piece.music_title}.` : "",
      piece.analysis ? `Public analysis note attached to the piece:\n${piece.analysis}` : "",
      `---\nTitle: ${piece.title || "(untitled)"}\n\n${piece.body}`,
    ]
      .filter(Boolean)
      .join("\n");

    const upstream = await fetch(`${baseUrl}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        stream: true,
        messages: [
          { role: "system", content: instructions },
          ...messages.map((m) => ({ role: m.role, content: m.content })),
        ],
      }),
    });

    if (!upstream.ok || !upstream.body) {
      const msg =
        upstream.status === 402
          ? "AI credits have run out for now."
          : upstream.status === 429
            ? "The AI is busy. Try again in a minute."
            : "The AI couldn't answer right now.";
      return next(new AppError(msg, upstream.status === 402 || upstream.status === 429 ? upstream.status : 502));
    }

    res.setHeader("Content-Type", "text/plain; charset=utf-8");
    res.setHeader("Cache-Control", "no-store");

    const reader = upstream.body.getReader();
    const decoder = new TextDecoder();
    let buffer = "";

    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() || "";

        for (const line of lines) {
          const trimmed = line.trim();
          if (!trimmed.startsWith("data:")) continue;
          const payload = trimmed.slice(5).trim();
          if (payload === "[DONE]") continue;
          try {
            const parsed = JSON.parse(payload);
            const delta = parsed?.choices?.[0]?.delta?.content;
            if (typeof delta === "string" && delta.length > 0) {
              res.write(delta);
            }
          } catch {
            // Skip malformed SSE chunks
          }
        }
      }
    } catch (err) {
      logger.error("Chat stream interrupted", { error: err instanceof Error ? err.message : String(err) });
      res.write("\n\n_(the answer was cut off — try again)_");
    } finally {
      res.end();
    }
    return undefined;
  } catch (err) {
    return next(err);
  }
}

/**
 * POST /api/pieces/analysis/draft  (writer-only)
 * Mirrors draftAnalysis serverFn in src/lib/pieces.functions.ts.
 */
export async function draftAnalysis(req, res, next) {
  try {
    const { title = "", body: pieceBody, collection, originalAuthor } = req.body;
    const { apiKey, baseUrl, model } = getAiConfig();

    if (!apiKey) {
      return next(
        new AppError(
          "AI drafting is not configured. Set AI_API_KEY (or LOVABLE_API_KEY) in server/.env.",
          503,
        ),
      );
    }

    const framing =
      collection === "own"
        ? "This is the archive owner's own writing. Give honest, warm, specific feedback: what works, what the piece is reaching for, and one or two concrete suggestions."
        : `This is a piece the archive owner loves${originalAuthor ? `, written by ${originalAuthor}` : ""}. Write a short close reading: themes, images, craft, and why it might linger.`;

    const upstream = await fetch(`${baseUrl}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        messages: [
          {
            role: "system",
            content: `You write short public analysis notes for a personal writing archive. ${framing} Keep it to 120-220 words, in plain prose (no headings, no bullet lists), lowercase-friendly and literary in tone. Quote at most one short line.`,
          },
          {
            role: "user",
            content: `Title: ${title || "(untitled)"}\n\n${pieceBody}`,
          },
        ],
      }),
    });

    if (!upstream.ok) {
      const msg =
        upstream.status === 402
          ? "AI credits have run out for now."
          : upstream.status === 429
            ? "The AI is busy. Try again in a minute."
            : "Couldn't draft a note right now.";
      return next(new AppError(msg, upstream.status === 402 || upstream.status === 429 ? upstream.status : 502));
    }

    const data = await upstream.json();
    const text = String(data?.choices?.[0]?.message?.content || "").trim();

    return res.status(200).json({
      status: "success",
      text,
      error: null,
    });
  } catch (err) {
    return next(err);
  }
}
