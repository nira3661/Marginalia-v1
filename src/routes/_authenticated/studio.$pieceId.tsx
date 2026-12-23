import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";

import { PieceForm } from "@/components/studio/PieceForm";
import { StudioShell } from "@/components/studio/StudioShell";
import { useAuth } from "@/hooks/use-auth";
import { ApiError, apiFetch } from "@/lib/api";
import type { Piece, PieceNote } from "@/lib/pieces";

export const Route = createFileRoute("/_authenticated/studio/$pieceId")({
  head: () => ({
    meta: [
      { title: "Edit piece — Marginalia" },
      { name: "description", content: "Edit a piece in the Marginalia archive." },
      { property: "og:title", content: "Edit piece — Marginalia" },
      { property: "og:description", content: "Edit a piece in the Marginalia archive." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: EditPiece,
});

function EditPiece() {
  const { pieceId } = Route.useParams();
  const { user } = useAuth();
  const data = useQuery({
    queryKey: ["edit-piece", pieceId, user?.id],
    enabled: !!user,
    gcTime: 0,
    queryFn: async () => {
      const [pieceRes, noteRes] = await Promise.all([
        apiFetch<{ piece: Piece }>(`/pieces/${encodeURIComponent(pieceId)}`).catch((err) => {
          if (err instanceof ApiError && err.status === 404) return { piece: null };
          throw err;
        }),
        apiFetch<{ note: PieceNote | null }>(`/pieces/${encodeURIComponent(pieceId)}/notes`).catch(
          () => ({ note: null }),
        ),
      ]);
      const piece = pieceRes.piece && pieceRes.piece.author_id === user!.id ? pieceRes.piece : null;
      return { piece, note: noteRes.note?.body ?? "" };
    },
  });

  return (
    <StudioShell title="edit piece">
      {data.isLoading ? (
        <p className="text-sm text-muted-foreground">loading…</p>
      ) : !data.data?.piece ? (
        <p className="text-sm text-muted-foreground">
          This piece doesn't exist or isn't yours. <Link to="/studio" className="text-primary">Back to studio</Link>
        </p>
      ) : (
        <PieceForm key={data.data.piece.id} existing={data.data.piece} existingNote={data.data.note} />
      )}
    </StudioShell>
  );
}
