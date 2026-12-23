import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { ArrowRight, Shuffle, ListOrdered } from "lucide-react";

import { Wordmark } from "@/components/Wordmark";
import { ThemeToggle } from "@/components/reader/ThemeToggle";
import { useAuth } from "@/hooks/use-auth";
import { useTheme } from "@/hooks/use-theme";
import { COLLECTIONS, type Collection } from "@/lib/pieces";
import type { ReadingOrder } from "@/lib/sequence";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Marginalia — writing, and writing worth keeping" },
      {
        name: "description",
        content: "Step into a personal archive: my own writing and the writing of others I love, each with its own music.",
      },
      { property: "og:title", content: "Marginalia — writing, and writing worth keeping" },
      {
        property: "og:description",
        content: "Step into a personal archive: my own writing and the writing of others I love, each with its own music.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Landing,
});

function Landing() {
  const { user, isWriter } = useAuth();
  const [order, setOrder] = useState<ReadingOrder>("linear");
  const { theme, setGlobalTheme } = useTheme();

  return (
    <div
      className={cn(
        "relative flex min-h-screen flex-col overflow-hidden transition-colors duration-500",
        `theme-${theme}`,
      )}
      data-theme={theme}
    >
      <div className="pointer-events-none absolute inset-0 vignette" />

      {/* top bar */}
      <header className="relative z-20 flex items-center justify-between px-6 py-5 sm:px-8">
        <span className="text-[11px] tracking-[0.25em] text-muted-foreground uppercase font-mono">
          reading room
        </span>
        <ThemeToggle current={theme} onSelect={setGlobalTheme} />
      </header>

      <main className="relative z-10 flex flex-1 flex-col items-center justify-center px-6 text-center">
        <p className="animate-rise text-xs tracking-[0.3em] text-muted-foreground">nira presents</p>
        <h1 className="animate-rise mt-6 [animation-delay:120ms]">
          <Wordmark className="text-[clamp(3.2rem,13vw,10rem)]" />
        </h1>
        <p className="animate-rise mt-6 max-w-md font-serif text-xl italic text-paper/85 [animation-delay:240ms]">
          an archive of things written, and things worth keeping.
        </p>
        <p className="animate-rise mt-2 text-xs text-muted-foreground [animation-delay:300ms]">
          turn your sound on — every piece has its own music.
        </p>

        <div className="animate-rise mt-12 grid w-full max-w-2xl gap-4 sm:grid-cols-2 [animation-delay:420ms]">
          {(Object.keys(COLLECTIONS) as Collection[]).map((c) => (
            <Link
              key={c}
              to="/read/$collection"
              params={{ collection: c }}
              search={{ order }}
              className={cn(
                "group relative rounded-full border border-paper/40 px-6 py-4 text-left transition-all",
                "hover:border-primary hover:bg-primary hover:text-primary-foreground",
              )}
            >
              <span className="block font-serif text-2xl italic">{COLLECTIONS[c].label}</span>
              <span className="block text-[11px] text-muted-foreground group-hover:text-primary-foreground/80">
                {COLLECTIONS[c].blurb}
              </span>
              <ArrowRight className="absolute right-6 top-1/2 h-5 w-5 -translate-y-1/2 transition-transform group-hover:translate-x-1" />
            </Link>
          ))}
        </div>

        <div className="animate-rise mt-8 inline-flex items-center gap-1 rounded-full border border-border p-1 text-xs [animation-delay:520ms]">
          <span className="px-3 text-muted-foreground">next piece:</span>
          {(["linear", "random"] as const).map((o) => (
            <button
              key={o}
              type="button"
              onClick={() => setOrder(o)}
              aria-pressed={order === o}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 transition-colors",
                order === o ? "bg-paper text-ink" : "text-muted-foreground hover:text-foreground",
              )}
            >
              {o === "linear" ? <ListOrdered className="h-3.5 w-3.5" /> : <Shuffle className="h-3.5 w-3.5" />}
              {o === "linear" ? "in order" : "shuffle"}
            </button>
          ))}
        </div>
      </main>

      <footer className="relative z-10 flex items-center justify-between px-6 py-5 text-[11px] text-muted-foreground">
        <span>© nira — a personal archive</span>
        {user && isWriter ? (
          <Link to="/studio" className="hover:text-primary">
            studio →
          </Link>
        ) : user ? (
          <span>signed in — your notes are kept</span>
        ) : (
          <Link to="/auth" className="hover:text-primary">
            sign in
          </Link>
        )}
      </footer>
    </div>
  );
}
