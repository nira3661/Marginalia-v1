import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useEffect } from "react";

import { Wordmark } from "@/components/Wordmark";
import { useAuth } from "@/hooks/use-auth";
import { COLLECTIONS, fetchSequence, parseCollection } from "@/lib/pieces";
import { parseOrder, pickNext } from "@/lib/sequence";

export const Route = createFileRoute("/read/$collection")({
  validateSearch: (search: Record<string, unknown>) => ({ order: parseOrder(search["order"]) }),
  head: ({ params }) => {
    const c = parseCollection(params.collection);
    const label = c ? COLLECTIONS[c].label : "the archive";
    return {
      meta: [
        { title: `${label} — Marginalia` },
        { name: "description", content: `Read ${label} in Marginalia, one piece at a time, each with its own music.` },
        { property: "og:title", content: `${label} — Marginalia` },
        { property: "og:description", content: `Read ${label} in Marginalia, one piece at a time, each with its own music.` },
        { property: "og:type", content: "website" },
        { name: "twitter:card", content: "summary_large_image" },
      ],
    };
  },
  component: ReadEntry,
});

function ReadEntry() {
  const { collection: raw } = Route.useParams();
  const { order } = Route.useSearch();
  const collection = parseCollection(raw);
  const navigate = useNavigate();
  const { user, loading, isWriter } = useAuth();
  const userId = user?.id ?? null;

  const sequence = useQuery({
    queryKey: ["sequence", collection, userId],
    queryFn: () => fetchSequence(collection!, userId),
    enabled: collection !== null && !loading,
  });

  useEffect(() => {
    if (!sequence.data || sequence.data.length === 0) return;
    const first = pickNext(sequence.data, null, order ?? "linear");
    if (first) navigate({ to: "/p/$pieceId", params: { pieceId: first }, search: { order }, replace: true });
  }, [sequence.data, order, navigate]);

  if (!collection) {
    return <Empty title="no such collection" />;
  }
  if (sequence.data && sequence.data.length === 0) {
    return (
      <Empty title={`nothing in ${COLLECTIONS[collection].label} yet`}>
        {isWriter ? (
          <Link to="/studio/new" search={{ collection }} className="text-primary hover:underline">
            add the first piece →
          </Link>
        ) : null}
      </Empty>
    );
  }
  if (sequence.error) return <Empty title="couldn't open the archive" />;
  return (
    <div className="flex min-h-screen items-center justify-center">
      <p className="animate-pulse font-serif text-xl italic text-muted-foreground">the next piece is almost ready…</p>
    </div>
  );
}

function Empty({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-6 px-6 text-center">
      <Link to="/">
        <Wordmark className="text-4xl" />
      </Link>
      <p className="font-serif text-2xl italic">{title}</p>
      <div className="flex gap-6 text-sm">
        {children}
        <Link to="/" className="text-muted-foreground hover:text-foreground">
          ← back
        </Link>
      </div>
    </div>
  );
}
