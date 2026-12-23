import { createFileRoute } from "@tanstack/react-router";

import { PieceForm } from "@/components/studio/PieceForm";
import { StudioShell } from "@/components/studio/StudioShell";

export const Route = createFileRoute("/_authenticated/studio/new")({
  validateSearch: (search: Record<string, unknown>) => ({
    collection: search["collection"] === "loved" ? ("loved" as const) : ("own" as const),
  }),
  head: () => ({
    meta: [
      { title: "New piece — Marginalia" },
      { name: "description", content: "Add a new piece to the Marginalia archive." },
      { property: "og:title", content: "New piece — Marginalia" },
      { property: "og:description", content: "Add a new piece to the Marginalia archive." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: NewPiece,
});

function NewPiece() {
  const { collection } = Route.useSearch();
  return (
    <StudioShell title="a new piece">
      <PieceForm initialCollection={collection} />
    </StudioShell>
  );
}
