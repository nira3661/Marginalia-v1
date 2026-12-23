import { cn } from "@/lib/utils";
import { SITE_NAME } from "@/lib/pieces";

const tones = ["text-accent", "text-paper", "text-primary", "text-paper", "text-accent", "text-primary"];

/** Hand-painted multicolour wordmark, one colour per letter. */
export function Wordmark({ className }: { className?: string }) {
  return (
    <span className={cn("font-display uppercase leading-none tracking-tight", className)} aria-label={SITE_NAME}>
      {SITE_NAME.split("").map((ch, i) => (
        <span key={i} aria-hidden className={tones[i % tones.length]}>
          {ch}
        </span>
      ))}
    </span>
  );
}
