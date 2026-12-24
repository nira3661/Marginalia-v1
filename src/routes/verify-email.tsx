import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { CheckCircle2, Loader2, XCircle } from "lucide-react";

import { Wordmark } from "@/components/Wordmark";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/use-auth";
import { apiFetch, getStoredToken } from "@/lib/api";

export const Route = createFileRoute("/verify-email")({
  validateSearch: (search: Record<string, unknown>) => ({
    token: typeof search["token"] === "string" ? search["token"] : "",
  }),
  head: () => ({
    meta: [
      { title: "Verify email — Marginalia" },
      { name: "description", content: "Confirm your Marginalia email address." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: VerifyEmailPage,
});

type VerifyState =
  | { status: "verifying" }
  | { status: "success"; message: string }
  | { status: "error"; message: string };

function VerifyEmailPage() {
  const { token } = Route.useSearch();
  const { user, isWriter, refreshAuth } = useAuth();
  const [state, setState] = useState<VerifyState>(
    token
      ? { status: "verifying" }
      : { status: "error", message: "Verification token is missing from the link." },
  );
  const attemptedRef = useRef(false);

  useEffect(() => {
    if (!token || attemptedRef.current) return;
    attemptedRef.current = true;

    let cancelled = false;

    async function verify() {
      try {
        const res = await apiFetch<{ status: string; message?: string }>(
          `/auth/verify-email?token=${encodeURIComponent(token)}`,
          { method: "GET", token: null },
        );
        if (cancelled) return;
        setState({
          status: "success",
          message: res.message || "Your email address has been verified.",
        });
        if (getStoredToken()) {
          await refreshAuth();
        }
      } catch (err) {
        if (cancelled) return;
        setState({
          status: "error",
          message:
            err instanceof Error
              ? err.message
              : "This verification link is invalid or has expired.",
        });
      }
    }

    void verify();
    return () => {
      cancelled = true;
    };
  }, [token, refreshAuth]);

  return (
    <div className="flex min-h-screen flex-col items-center justify-center px-6">
      <Link to="/" className="mb-10">
        <Wordmark className="text-5xl" />
      </Link>
      <div className="w-full max-w-sm rounded-2xl border border-border bg-card/70 p-7 text-center shadow-panel backdrop-blur">
        {state.status === "verifying" && (
          <>
            <Loader2 className="mx-auto h-7 w-7 animate-spin text-muted-foreground" />
            <h1 className="mt-4 font-serif text-2xl italic">verifying your email…</h1>
            <p className="mt-2 text-xs text-muted-foreground">
              Please wait a moment while we confirm your link.
            </p>
          </>
        )}

        {state.status === "success" && (
          <>
            <CheckCircle2 className="mx-auto h-8 w-8 text-primary" />
            <h1 className="mt-4 font-serif text-2xl italic">email verified</h1>
            <p className="mt-2 text-xs text-muted-foreground">{state.message}</p>
            <div className="mt-6 flex flex-col gap-2">
              {user ? (
                <Button asChild className="h-10">
                  <Link to={isWriter ? "/studio" : "/"}>
                    {isWriter ? "Go to studio" : "Start reading"}
                  </Link>
                </Button>
              ) : (
                <Button asChild className="h-10">
                  <Link to="/auth">Sign in</Link>
                </Button>
              )}
            </div>
          </>
        )}

        {state.status === "error" && (
          <>
            <XCircle className="mx-auto h-8 w-8 text-destructive" />
            <h1 className="mt-4 font-serif text-2xl italic">link invalid or expired</h1>
            <p className="mt-2 text-xs text-muted-foreground">{state.message}</p>
            <div className="mt-6 flex flex-col gap-2">
              <Button asChild variant="outline" className="h-10">
                <Link to={user ? "/" : "/auth"}>
                  {user ? "Back to reading room" : "Back to sign in"}
                </Link>
              </Button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
