import { createFileRoute, Link } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { CheckCircle2 } from "lucide-react";
import { toast } from "sonner";

import { Wordmark } from "@/components/Wordmark";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { apiFetch } from "@/lib/api";

export const Route = createFileRoute("/reset-password")({
  validateSearch: (search: Record<string, unknown>) => ({
    token: typeof search["token"] === "string" ? search["token"] : "",
  }),
  head: () => ({
    meta: [
      { title: "Set new password — Marginalia" },
      { name: "description", content: "Choose a new password for your Marginalia account." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: ResetPasswordPage,
});

function ResetPasswordPage() {
  const { token } = Route.useSearch();
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setErrorMsg(null);

    if (password !== confirmPassword) {
      setErrorMsg("Passwords do not match.");
      return;
    }

    setBusy(true);
    try {
      await apiFetch<{ status: string; message?: string }>("/auth/reset-password", {
        method: "POST",
        body: { token, password },
        token: null,
      });
      setDone(true);
      toast.success("Password updated successfully");
    } catch (err) {
      const message = err instanceof Error ? err.message : "Could not reset password";
      setErrorMsg(message);
      toast.error(message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center px-6">
      <Link to="/" className="mb-10">
        <Wordmark className="text-5xl" />
      </Link>
      <div className="w-full max-w-sm rounded-2xl border border-border bg-card/70 p-7 shadow-panel backdrop-blur">
        {!token ? (
          <div className="text-center">
            <h1 className="font-serif text-2xl italic">reset link missing</h1>
            <p className="mt-2 text-xs text-muted-foreground">
              This password reset link is missing a token. Request a new link to continue.
            </p>
            <Button asChild className="mt-6 h-10 w-full">
              <Link to="/forgot-password">Request new link</Link>
            </Button>
          </div>
        ) : done ? (
          <div className="text-center">
            <CheckCircle2 className="mx-auto h-8 w-8 text-primary" />
            <h1 className="mt-4 font-serif text-2xl italic">password updated</h1>
            <p className="mt-2 text-xs text-muted-foreground">
              You can now sign in with your new password.
            </p>
            <Button asChild className="mt-6 h-10 w-full">
              <Link to="/auth">Sign in</Link>
            </Button>
          </div>
        ) : (
          <>
            <h1 className="font-serif text-2xl italic">set a new password</h1>
            <p className="mt-1 text-xs text-muted-foreground">
              Choose a password of at least 6 characters.
            </p>
            <form onSubmit={onSubmit} className="mt-6 grid gap-4">
              <div className="grid gap-1.5">
                <Label htmlFor="password">New password</Label>
                <Input
                  id="password"
                  type="password"
                  required
                  minLength={6}
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="confirmPassword">Confirm password</Label>
                <Input
                  id="confirmPassword"
                  type="password"
                  required
                  minLength={6}
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                />
              </div>
              {errorMsg && (
                <p className="text-xs text-destructive" role="alert">
                  {errorMsg}
                </p>
              )}
              <Button type="submit" disabled={busy} className="h-10">
                {busy ? "…" : "Reset password"}
              </Button>
            </form>
            <Link
              to="/forgot-password"
              className="mt-5 block w-full text-center text-xs text-muted-foreground hover:text-primary"
            >
              Need a new reset link?
            </Link>
          </>
        )}
      </div>
    </div>
  );
}
