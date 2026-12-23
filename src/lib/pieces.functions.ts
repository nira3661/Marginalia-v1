import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { API_BASE_URL } from "./api";
import type { Piece } from "./pieces";

/** Public, read-only lookup used for server rendering and link previews. */
export const getPublicPiece = createServerFn({ method: "GET" })
  .inputValidator((input: { id: string }) => z.object({ id: z.string().uuid() }).parse(input))
  .handler(async ({ data }): Promise<Piece | null> => {
    try {
      const response = await fetch(`${API_BASE_URL}/pieces/${encodeURIComponent(data.id)}`, {
        method: "GET",
      });
      if (response.status === 404) return null;
      if (!response.ok) {
        console.error("getPublicPiece failed", response.status);
        return null;
      }
      const payload = (await response.json()) as { piece?: Piece };
      return payload.piece ?? null;
    } catch (err) {
      console.error("getPublicPiece failed", err);
      return null;
    }
  });
