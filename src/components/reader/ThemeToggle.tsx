import { useState } from "react";
import { Check, Palette } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  READER_THEMES,
  ALPINE_FROST_THEME,
  CLASSIC_THEME,
  type ReaderTheme,
  type LandingTheme,
  getLandingThemeMeta,
} from "@/lib/reader-themes";
import { cn } from "@/lib/utils";

interface ThemeToggleProps<T extends LandingTheme = ReaderTheme> {
  current: T;
  onSelect: (theme: T) => void;
  allowAlpineFrost?: boolean;
  allowClassic?: boolean;
  className?: string;
}

export function ThemeToggle<T extends LandingTheme = ReaderTheme>({
  current,
  onSelect,
  className,
}: ThemeToggleProps<T>) {
  const [open, setOpen] = useState(false);
  const activeMeta = getLandingThemeMeta(current);
  const options = READER_THEMES;

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-label={`Atmospheric theme: ${activeMeta.label}. Click to change.`}
          className={cn(
            "inline-flex items-center gap-2 rounded-full border border-border px-3 py-1.5 text-xs text-muted-foreground transition-all hover:border-primary hover:text-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring",
            className,
          )}
        >
          <span
            className="h-2.5 w-2.5 rounded-full ring-1 ring-border/60 transition-transform"
            style={{ backgroundColor: activeMeta.bgHex, borderColor: activeMeta.accentHex }}
          />
          <span className="font-serif italic">{activeMeta.label}</span>
          <Palette className="h-3 w-3 opacity-60" />
        </button>
      </PopoverTrigger>
      <PopoverContent
        align="end"
        sideOffset={8}
        className="w-72 rounded-2xl border border-border bg-card/95 p-3 shadow-panel backdrop-blur-md"
      >
        <div className="mb-2.5 px-2 pt-1">
          <p className="font-serif text-sm italic text-paper">atmosphere</p>
          <p className="text-[11px] text-muted-foreground">
            tactile reading environments
          </p>
        </div>

        <div className="space-y-1">
          {options.map((t) => {
            const isSelected = t.value === current;
            return (
              <button
                key={t.value}
                type="button"
                onClick={() => {
                  onSelect(t.value as T);
                  setOpen(false);
                }}
                className={cn(
                  "flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-left transition-all",
                  isSelected
                    ? "bg-accent/80 text-foreground"
                    : "text-muted-foreground hover:bg-muted/50 hover:text-foreground",
                )}
              >
                {/* Visual tactile swatch */}
                <div
                  className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-border shadow-xs"
                  style={{ backgroundColor: t.bgHex }}
                >
                  <span
                    className="h-2 w-2 rounded-full ring-1 ring-border/40"
                    style={{ backgroundColor: t.accentHex }}
                  />
                </div>

                <div className="min-w-0 flex-1">
                  <p className="truncate font-serif text-xs font-medium italic text-paper">
                    {t.label}
                  </p>
                  <p className="truncate text-[10px] text-muted-foreground">
                    {t.description}
                  </p>
                </div>

                {isSelected ? (
                  <Check className="h-3.5 w-3.5 shrink-0 text-primary" />
                ) : null}
              </button>
            );
          })}
        </div>
      </PopoverContent>
    </Popover>
  );
}
