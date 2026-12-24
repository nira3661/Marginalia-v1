import { createFileRoute, Link } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";

import { Wordmark } from "@/components/Wordmark";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { apiFetch } from "@/lib/api";

export const Route = createFileRoute("/forgot-password")({
  head: () => ({
    meta: [
      { title: "Reset password — Marginalia" },
      { name: "description", content: "Request a password reset link for your Marginalia account." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: ForgotPasswordPage,
});

function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [confirmation, setConfirmation] = useState<string | null>(null);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await apiFetch<{ status: string; message?: string }>("/auth/forgot-password", {
        method: "POST",
        body: { email },
        token: null,
      });
      setConfirmation(
        res.message || "If an account with that email exists, a reset link has been sent.",
      );
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Something went wrong");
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
        <h1 className="font-serif text-2xl italic">forgot your password?</h1>
        <p className="mt-1 text-xs text-muted-foreground">
          Enter the email associated with your account and we&apos;ll send you a reset link.
        </p>

        {confirmation ? (
          <div className="mt-6 space-y-4">
            <p className="rounded-lg border border-border bg-background/60 p-3 text-xs leading-relaxed text-foreground">
              {confirmation}
            </p>
            <p className="text-[11px] text-muted-foreground">
              Reset links expire after 15 minutes.
            </p>
            <Button asChild variant="outline" className="h-10 w-full">
              <Link to="/auth">Back to sign in</Link>
            </Button>
          </div>
        ) : (
          <form onSubmit={onSubmit} className="mt-6 grid gap-4">
            <div className="grid gap-1.5">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
            <Button type="submit" disabled={busy} className="h-10">
              {busy ? "…" : "Send reset link"}
            </Button>
          </form>
        )}

        {!confirmation && (
          <Link
            to="/auth"
            className="mt-5 block w-full text-center text-xs text-muted-foreground hover:text-primary"
          >
            Back to sign in
          </Link>
        )}
      </div>
    </div>
  );
}
