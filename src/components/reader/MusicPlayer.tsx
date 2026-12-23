import { useEffect, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Pause, Play, Volume2, VolumeX } from "lucide-react";

import { resolveMusicSrc } from "@/lib/music";
import type { Piece } from "@/lib/pieces";
import { cn } from "@/lib/utils";

const SOUND_KEY = "marginalia:sound";

export function MusicPlayer({ piece }: { piece: Piece }) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [soundOn, setSoundOn] = useState(true);
  const [failed, setFailed] = useState(false);
  const hasMusic = Boolean(piece.music_storage_path || piece.music_url);

  useEffect(() => {
    setSoundOn(window.localStorage.getItem(SOUND_KEY) !== "off");
  }, []);

  const src = useQuery({
    queryKey: ["music-src", piece.id, piece.music_storage_path, piece.music_url],
    queryFn: () => resolveMusicSrc(piece),
    enabled: hasMusic,
    staleTime: 1000 * 60 * 60,
  });

  // Try to start the new track whenever the piece changes (browsers may block until a tap).
  useEffect(() => {
    const audio = audioRef.current;
    setFailed(false);
    if (!audio || !src.data) return;
    audio.load();
    if (window.localStorage.getItem(SOUND_KEY) === "off") return;
    audio.play().catch(() => setPlaying(false));
  }, [src.data]);

  if (!hasMusic) return null;

  function toggle() {
    const audio = audioRef.current;
    if (!audio) return;
    if (audio.paused) {
      window.localStorage.setItem(SOUND_KEY, "on");
      setSoundOn(true);
      audio.play().catch(() => setFailed(true));
    } else {
      audio.pause();
    }
  }

  function toggleSound() {
    const next = !soundOn;
    setSoundOn(next);
    window.localStorage.setItem(SOUND_KEY, next ? "on" : "off");
    const audio = audioRef.current;
    if (!audio) return;
    if (next) audio.play().catch(() => setFailed(true));
    else audio.pause();
  }

  return (
    <div className="flex max-w-[16rem] items-center gap-3 rounded-full border border-border bg-background/70 py-1.5 pl-1.5 pr-3 backdrop-blur">
      {src.data ? (
        <audio
          ref={audioRef}
          src={src.data}
          loop
          preload="auto"
          onPlay={() => setPlaying(true)}
          onPause={() => setPlaying(false)}
          onError={() => setFailed(true)}
        />
      ) : null}
      <button
        type="button"
        onClick={toggle}
        disabled={!src.data}
        aria-label={playing ? "Pause music" : "Play music"}
        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-paper text-ink transition-transform hover:scale-105 disabled:opacity-40"
      >
        {playing ? <Pause className="h-3.5 w-3.5" /> : <Play className="ml-0.5 h-3.5 w-3.5" />}
      </button>
      <div className="flex h-4 items-end gap-[3px]" aria-hidden>
        {[0, 1, 2, 3].map((i) => (
          <span
            key={i}
            className={cn("w-[3px] rounded-full bg-primary", playing ? "animate-eq h-4" : "h-1")}
            style={{ animationDelay: `${i * 0.15}s` }}
          />
        ))}
      </div>
      <span className="min-w-0 truncate text-[11px] text-muted-foreground">
        {failed ? "can't play this track" : piece.music_title || "untitled track"}
      </span>
      <button
        type="button"
        onClick={toggleSound}
        aria-label={soundOn ? "Turn sound off" : "Turn sound on"}
        className="shrink-0 text-muted-foreground hover:text-foreground"
      >
        {soundOn ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
      </button>
    </div>
  );
}
