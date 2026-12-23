import { useEffect, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Lock } from "lucide-react";

import { apiFetch } from "@/lib/api";
import type { PieceNote } from "@/lib/pieces";
import { Textarea } from "@/components/ui/textarea";

type SaveState = "idle" | "saving" | "saved" | "error";

/** Private, autosaving notes. Only ever visible to the signed-in person who wrote them. */
export function NotesPanel({ pieceId, userId }: { pieceId: string; userId: string }) {
  const queryClient = useQueryClient();
  const note = useQuery({
    queryKey: ["note", pieceId, userId],
    queryFn: async () => {
      const res = await apiFetch<{ note: PieceNote | null }>(
        `/pieces/${encodeURIComponent(pieceId)}/notes`,
      );
      return res.note;
    },
  });
  const [text, setText] = useState("");
  const [state, setState] = useState<SaveState>("idle");
  const dirty = useRef(false);

  useEffect(() => {
    if (note.data !== undefined && !dirty.current) setText(note.data?.body ?? "");
  }, [note.data]);

  useEffect(() => {
    if (!dirty.current) return;
    setState("saving");
    const t = window.setTimeout(async () => {
      try {
        const res = await apiFetch<{ note: PieceNote }>(
          `/pieces/${encodeURIComponent(pieceId)}/notes`,
          {
            method: "PUT",
            body: { body: text },
          },
        );
        dirty.current = false;
        setState("saved");
        queryClient.setQueryData(["note", pieceId, userId], res.note);
      } catch {
        setState("error");
      }
    }, 700);
    return () => window.clearTimeout(t);
  }, [text, pieceId, userId, queryClient]);

  return (
    <div className="flex h-full flex-col gap-4">
      <div className="flex items-center gap-2 text-[11px] text-muted-foreground">
        <Lock className="h-3 w-3" /> only you can see this
        <span className="ml-auto">
          {state === "saving" ? "saving…" : state === "saved" ? "saved" : state === "error" ? "couldn't save — keep typing to retry" : ""}
        </span>
      </div>
      <Textarea
        value={text}
        disabled={note.isLoading}
        onChange={(e) => {
          dirty.current = true;
          setText(e.target.value);
        }}
        placeholder="what you were thinking when you wrote it, what you'd change, where it came from…"
        className="min-h-0 flex-1 resize-none border-none bg-transparent p-0 font-serif text-lg leading-relaxed shadow-none focus-visible:ring-0"
      />
    </div>
  );
}
