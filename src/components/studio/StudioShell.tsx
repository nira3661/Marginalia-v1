import { Link, useNavigate } from "@tanstack/react-router";
import type { ReactNode } from "react";

import { Wordmark } from "@/components/Wordmark";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/use-auth";

/** Frame for owner-only pages; shows a friendly wall to signed-in non-owners. */
export function StudioShell({ children, title }: { children: ReactNode; title: string }) {
  const { user, loading, isWriter, signOut } = useAuth();
  const navigate = useNavigate();

  function handleSignOut() {
    signOut();
    navigate({ to: "/" });
  }

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-border bg-background/85 px-4 py-3 backdrop-blur sm:px-8">
        <div className="flex items-center gap-4">
          <Link to="/" aria-label="Home"><Wordmark className="text-2xl" /></Link>
          <Link to="/studio" className="text-xs text-muted-foreground hover:text-foreground">studio</Link>
        </div>
        <div className="flex items-center gap-3 text-xs text-muted-foreground">
          <span className="hidden sm:inline">{user?.email}</span>
          <Button variant="ghost" size="sm" onClick={handleSignOut}>sign out</Button>
        </div>
      </header>
      <main className="mx-auto max-w-3xl px-4 py-10 sm:px-8">
        <h1 className="font-serif text-4xl font-light italic">{title}</h1>
        <div className="mt-8">
          {loading ? (
            <p className="text-sm text-muted-foreground">loading…</p>
          ) : !isWriter ? (
            <div className="rounded-xl border border-border p-6 text-sm text-muted-foreground">
              This archive belongs to its owner — only they can add or edit pieces. You can still{" "}
              <Link to="/" className="text-primary hover:underline">read everything public</Link>.
            </div>
          ) : (
            children
          )}
        </div>
      </main>
    </div>
  );
}
