import { useState } from "react";
import { useLocation } from "@tanstack/react-router";
import { Mail, X } from "lucide-react";

import { useAuth } from "@/hooks/use-auth";

const HIDDEN_PATHS = new Set(["/verify-email", "/auth", "/forgot-password", "/reset-password"]);

/**
 * Subtle reminder banner shown to signed-in users whose email is not yet verified.
 * Never blocks access so legacy accounts continue working seamlessly.
 */
export function UnverifiedEmailBanner() {
  const { user, loading } = useAuth();
  const location = useLocation();
  const [dismissed, setDismissed] = useState(false);

  if (loading || !user || user.isVerified !== false || dismissed) {
    return null;
  }

  if (HIDDEN_PATHS.has(location.pathname)) {
    return null;
  }

  return (
    <div
      role="status"
      aria-live="polite"
      className="relative z-40 flex items-center justify-center gap-2 border-b border-border bg-card/90 px-10 py-2 text-center text-xs text-muted-foreground backdrop-blur"
    >
      <Mail className="h-3.5 w-3.5 shrink-0 text-primary" aria-hidden="true" />
      <span>
        Please verify your email address (<span className="text-foreground">{user.email}</span>) —
        check your inbox for the verification link.
      </span>
      <button
        type="button"
        onClick={() => setDismissed(true)}
        aria-label="Dismiss email verification reminder"
        className="absolute right-3 top-1/2 -translate-y-1/2 rounded p-1 text-muted-foreground transition-colors hover:text-foreground"
      >
        <X className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}
