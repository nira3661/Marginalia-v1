import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Globe, PenLine, Wand2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { apiFetch } from "@/lib/api";
import type { Piece } from "@/lib/pieces";

/** Public analysis / feedback note. Everyone reads it; the writer can edit or redraft it. */
export function AnalysisPanel({ piece, canEdit }: { piece: Piece; canEdit: boolean }) {
  const queryClient = useQueryClient();
  const [editing, setEditing] = useState(false);
  const [text, setText] = useState(piece.analysis);
  const [saving, setSaving] = useState(false);
  const [drafting, setDrafting] = useState(false);

  async function save() {
    setSaving(true);
    try {
      await apiFetch(`/pieces/${encodeURIComponent(piece.id)}/analysis`, {
        method: "PATCH",
        body: { analysis: text },
      });
      toast.success("Analysis note saved");
      setEditing(false);
      await queryClient.invalidateQueries({ queryKey: ["piece", piece.id] });
      await queryClient.invalidateQueries({ queryKey: ["piece-private", piece.id] });
    } catch {
      toast.error("Couldn't save the note");
    } finally {
      setSaving(false);
    }
  }

  async function aiDraft() {
    setDrafting(true);
    try {
      const res = await apiFetch<{ text: string; error: string | null }>(
        `/pieces/${encodeURIComponent(piece.id)}/analysis/draft`,
        {
          method: "POST",
          body: {
            title: piece.title,
            body: piece.body,
            collection: piece.collection,
            ...(piece.original_author ? { originalAuthor: piece.original_author } : {}),
          },
        },
      );
      if (res.error) toast.error(res.error);
      else {
        setText(res.text);
        setEditing(true);
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't draft a note right now");
    } finally {
      setDrafting(false);
    }
  }

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-4">
      <div className="flex items-center gap-2 text-[11px] text-muted-foreground">
        <Globe className="h-3 w-3" /> public note
        {canEdit && !editing ? (
          <div className="ml-auto flex gap-2">
            <Button size="sm" variant="ghost" onClick={aiDraft} disabled={drafting}>
              <Wand2 /> {drafting ? "drafting…" : "draft with AI"}
            </Button>
            <Button size="sm" variant="outline" onClick={() => { setText(piece.analysis); setEditing(true); }}>
              <PenLine /> edit
            </Button>
          </div>
        ) : null}
      </div>
      {editing ? (
        <>
          <Textarea
            autoFocus
            value={text}
            onChange={(e) => setText(e.target.value)}
            rows={8}
            className="font-serif text-lg leading-relaxed"
            placeholder="an analysis, a close reading, or feedback anyone can read"
          />
          <div className="flex justify-end gap-2">
            <Button variant="ghost" size="sm" onClick={aiDraft} disabled={drafting}>
              <Wand2 /> {drafting ? "drafting…" : "redraft with AI"}
            </Button>
            <Button variant="outline" size="sm" onClick={() => setEditing(false)}>cancel</Button>
            <Button size="sm" onClick={save} disabled={saving}>{saving ? "saving…" : "save note"}</Button>
          </div>
        </>
      ) : piece.analysis ? (
        <p className="whitespace-pre-wrap font-serif text-lg leading-relaxed text-paper/90">{piece.analysis}</p>
      ) : (
        <p className="font-serif text-lg italic text-muted-foreground">
          {canEdit ? "no analysis yet — write one or let the AI draft it." : "no analysis for this piece yet."}
        </p>
      )}
    </div>
  );
}
