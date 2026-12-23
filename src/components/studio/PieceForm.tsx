import { useEffect, useMemo, useRef, useState, type DragEvent, type ReactNode } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { FileAudio, Globe, Link2, Lock, Music2, Trash2, Upload, Wand2, X, EyeOff, Sparkles } from "lucide-react";
import { toast } from "sonner";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useAuth } from "@/hooks/use-auth";
import { apiFetch, apiUpload } from "@/lib/api";
import { MAX_AUDIO_BYTES, isValidAudioUrl, resolveMusicSrc } from "@/lib/music";
import { COLLECTIONS, VISIBILITY, type Collection, type Piece, type Visibility } from "@/lib/pieces";
import { READER_THEMES, DEFAULT_READER_THEME, parseReaderTheme, type ReaderTheme } from "@/lib/reader-themes";
import { cn } from "@/lib/utils";

type MusicMode = "none" | "upload" | "link";

type FormState = {
  collection: Collection;
  title: string;
  originalAuthor: string;
  source: string;
  body: string;
  theme: string;
  musicMode: MusicMode;
  musicUrl: string;
  musicTitle: string;
  notes: string;
  analysis: string;
  visibility: Visibility;
};

type Errors = Partial<Record<keyof FormState | "musicFile", string | undefined>>;

function initialState(existing: Piece | undefined, note: string, collection: Collection): FormState {
  return {
    collection: existing?.collection ?? collection,
    title: existing?.title ?? "",
    originalAuthor: existing?.original_author ?? "",
    source: existing?.source ?? "",
    body: existing?.body ?? "",
    theme: parseReaderTheme(existing?.theme) ?? (existing ? "" : DEFAULT_READER_THEME),
    musicMode: existing?.music_storage_path ? "upload" : existing?.music_url ? "link" : "none",
    musicUrl: existing?.music_url ?? "",
    musicTitle: existing?.music_title ?? "",
    notes: note,
    analysis: existing?.analysis ?? "",
    visibility: existing?.visibility ?? "public",
  };
}

export function PieceForm({
  existing,
  existingNote = "",
  initialCollection = "own",
}: {
  existing?: Piece;
  existingNote?: string;
  initialCollection?: Collection;
}) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const start = useMemo(() => initialState(existing, existingNote, initialCollection), [existing, existingNote, initialCollection]);
  const [form, setForm] = useState<FormState>(start);
  const [file, setFile] = useState<File | null>(null);
  const [errors, setErrors] = useState<Errors>({});
  const [saving, setSaving] = useState(false);
  const [drafting, setDrafting] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);
  const savedRef = useRef(false);

  const dirty = file !== null || JSON.stringify(form) !== JSON.stringify(start);

  useEffect(() => {
    function warn(e: BeforeUnloadEvent) {
      if (dirty && !savedRef.current) e.preventDefault();
    }
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  function set<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((f) => ({ ...f, [key]: value }));
    setErrors((e) => ({ ...e, [key]: undefined }));
  }

  // Preview of whatever music is currently chosen.
  const filePreview = useMemo(() => (file ? URL.createObjectURL(file) : null), [file]);
  useEffect(() => () => { if (filePreview) URL.revokeObjectURL(filePreview); }, [filePreview]);
  const storedPreview = useQuery({
    queryKey: ["music-src-edit", existing?.music_storage_path],
    enabled: !!existing?.music_storage_path && form.musicMode === "upload" && !file,
    queryFn: () => resolveMusicSrc({ music_storage_path: existing!.music_storage_path, music_url: null }),
  });
  const previewSrc =
    form.musicMode === "upload"
      ? filePreview ?? storedPreview.data ?? null
      : form.musicMode === "link" && isValidAudioUrl(form.musicUrl)
        ? form.musicUrl.trim()
        : null;

  function pickFile(f: File | undefined) {
    if (!f) return;
    if (!f.type.startsWith("audio/")) {
      setErrors((e) => ({ ...e, musicFile: "That isn't an audio file (try mp3, m4a, wav, ogg)." }));
      return;
    }
    if (f.size > MAX_AUDIO_BYTES) {
      setErrors((e) => ({ ...e, musicFile: "That file is over 50 MB." }));
      return;
    }
    setFile(f);
    setErrors((e) => ({ ...e, musicFile: undefined }));
    if (!form.musicTitle.trim()) set("musicTitle", f.name.replace(/\.[^.]+$/, "").replace(/[_-]+/g, " "));
  }

  function onDrop(e: DragEvent) {
    e.preventDefault();
    setDragOver(false);
    pickFile(e.dataTransfer.files[0]);
  }

  function validate(): Errors {
    const e: Errors = {};
    if (!form.body.trim()) e.body = "The writing itself can't be empty.";
    if (form.body.length > 60000) e.body = "That's a little long (max 60,000 characters).";
    if (form.title.length > 300) e.title = "Keep the title under 300 characters.";
    if (form.collection === "loved" && !form.originalAuthor.trim()) e.originalAuthor = "Who wrote it?";
    if (form.musicMode === "link" && !isValidAudioUrl(form.musicUrl)) e.musicUrl = "Paste a full link starting with https://";
    if (form.musicMode === "upload" && !file && !existing?.music_storage_path) e.musicFile = "Choose an audio file, or pick another music option.";
    return e;
  }

  async function aiDraft() {
    if (!form.body.trim()) {
      setErrors((e) => ({ ...e, body: "Write something first, then the AI can respond to it." }));
      return;
    }
    setDrafting(true);
    try {
      const res = await apiFetch<{ text: string; error: string | null }>("/pieces/analysis/draft", {
        method: "POST",
        body: {
          title: form.title,
          body: form.body,
          collection: form.collection,
          ...(form.originalAuthor.trim() ? { originalAuthor: form.originalAuthor.trim() } : {}),
        },
      });
      if (res.error) toast.error(res.error);
      else set("analysis", res.text);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't draft a note right now");
    } finally {
      setDrafting(false);
    }
  }

  async function save() {
    if (!user) return;
    const found = validate();
    setErrors(found);
    if (Object.keys(found).length > 0) {
      toast.error("A few things need a look before saving");
      document.querySelector("[data-invalid=true]")?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    setSaving(true);
    try {
      let storagePath: string | null = null;
      let musicUrl: string | null = null;
      if (form.musicMode === "upload") {
        storagePath = existing?.music_storage_path ?? null;
        if (file) {
          const uploaded = await apiUpload("music", file);
          storagePath = uploaded.storage_path;
        }
      } else if (form.musicMode === "link") {
        musicUrl = form.musicUrl.trim();
      }

      const payload = {
        collection: form.collection,
        title: form.title.trim(),
        original_author: form.collection === "loved" ? form.originalAuthor.trim() || null : null,
        source: form.collection === "loved" ? form.source.trim() || null : null,
        body: form.body,
        theme: form.theme,
        music_storage_path: storagePath,
        music_url: musicUrl,
        music_title: form.musicMode === "none" ? null : form.musicTitle.trim() || null,
        analysis: form.analysis.trim(),
        visibility: form.visibility,
      };

      let id = existing?.id;
      if (existing) {
        // Server automatically deletes any replaced uploaded file path.
        await apiFetch<{ piece: Piece }>(`/pieces/${encodeURIComponent(existing.id)}`, {
          method: "PATCH",
          body: payload,
        });
      } else {
        const res = await apiFetch<{ piece: Piece }>("/pieces", {
          method: "POST",
          body: payload,
        });
        id = res.piece.id;
      }
      if (!id) throw new Error("Saved, but couldn't find the piece");

      if (form.notes !== start.notes) {
        try {
          await apiFetch(`/pieces/${encodeURIComponent(id)}/notes`, {
            method: "PUT",
            body: { body: form.notes },
          });
        } catch {
          toast.error("The piece saved, but your private notes didn't");
        }
      }

      savedRef.current = true;
      await queryClient.invalidateQueries();
      toast.success(existing ? "Changes saved" : "Piece added to the archive");
      navigate({ to: "/p/$pieceId", params: { pieceId: id }, search: { order: undefined } });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't save");
    } finally {
      setSaving(false);
    }
  }

  async function remove() {
    if (!existing) return;
    try {
      // Server cascades deletion of piece_notes, piece_marginalia, and uploaded files.
      await apiFetch(`/pieces/${encodeURIComponent(existing.id)}`, {
        method: "DELETE",
      });
    } catch {
      toast.error("Couldn't delete");
      return;
    }
    savedRef.current = true;
    await queryClient.invalidateQueries();
    toast.success("Piece deleted");
    navigate({ to: "/studio" });
  }

  const words = form.body.trim() ? form.body.trim().split(/\s+/).length : 0;

  return (
    <form
      className="space-y-12 pb-28"
      onSubmit={(e) => {
        e.preventDefault();
        void save();
      }}
      noValidate
    >
      {/* 01 */}
      <Section n="01" title="the piece">
        <div className="grid gap-2">
          <Label>Which collection?</Label>
          <div className="grid gap-3 sm:grid-cols-2">
            {(["own", "loved"] as const).map((c) => (
              <ChoiceCard
                key={c}
                selected={form.collection === c}
                onSelect={() => set("collection", c)}
                title={COLLECTIONS[c].label}
                hint={COLLECTIONS[c].blurb}
              />
            ))}
          </div>
        </div>

        <Field label="Title" error={errors.title} htmlFor="title" hint="Optional — it shows as “untitled” otherwise.">
          <Input id="title" value={form.title} onChange={(e) => set("title", e.target.value)} placeholder="e.g. the year the river froze" className="font-serif text-lg" />
        </Field>

        {form.collection === "loved" ? (
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Written by" error={errors.originalAuthor} htmlFor="author">
              <Input id="author" value={form.originalAuthor} onChange={(e) => set("originalAuthor", e.target.value)} placeholder="e.g. Mary Oliver" />
            </Field>
            <Field label="Source" htmlFor="source" hint="Book, site, or link — optional.">
              <Input id="source" value={form.source} onChange={(e) => set("source", e.target.value)} placeholder="e.g. Devotions, 2017" />
            </Field>
          </div>
        ) : null}

        <Field label="The writing" error={errors.body} htmlFor="body" hint={`${words} word${words === 1 ? "" : "s"} · line breaks are kept exactly as you type them`}>
          <Textarea
            id="body"
            value={form.body}
            onChange={(e) => set("body", e.target.value)}
            rows={16}
            placeholder="write or paste here…"
            className="font-serif text-lg leading-relaxed"
          />
        </Field>
      </Section>

      {/* 02 */}
      <Section n="02" title="music">
        <div className="grid gap-3 sm:grid-cols-3">
          <ChoiceCard selected={form.musicMode === "none"} onSelect={() => set("musicMode", "none")} title="No music" hint="Silence suits it." icon={<X className="h-4 w-4" />} />
          <ChoiceCard selected={form.musicMode === "upload"} onSelect={() => set("musicMode", "upload")} title="Upload a file" hint="mp3, m4a, wav, ogg · up to 50 MB" icon={<Upload className="h-4 w-4" />} />
          <ChoiceCard selected={form.musicMode === "link"} onSelect={() => set("musicMode", "link")} title="Paste a link" hint="Direct audio links, e.g. Catbox" icon={<Link2 className="h-4 w-4" />} />
        </div>

        {form.musicMode === "upload" ? (
          <div data-invalid={!!errors.musicFile}>
            <div
              role="button"
              tabIndex={0}
              onClick={() => fileInput.current?.click()}
              onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") fileInput.current?.click(); }}
              onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
              onDragLeave={() => setDragOver(false)}
              onDrop={onDrop}
              className={cn(
                "flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border border-dashed p-8 text-center transition-colors",
                dragOver ? "border-primary bg-primary/10" : "border-border hover:border-paper/50",
                errors.musicFile && "border-destructive",
              )}
            >
              <FileAudio className="h-6 w-6 text-primary" />
              {file ? (
                <p className="text-sm">{file.name} <span className="text-muted-foreground">· {(file.size / 1024 / 1024).toFixed(1)} MB</span></p>
              ) : existing?.music_storage_path ? (
                <p className="text-sm">A file is already attached. Drop a new one to replace it.</p>
              ) : (
                <p className="text-sm">Drop an audio file here, or click to choose</p>
              )}
              <input ref={fileInput} type="file" accept="audio/*" className="hidden" onChange={(e) => pickFile(e.target.files?.[0])} />
            </div>
            {errors.musicFile ? <p className="mt-2 text-xs text-destructive">{errors.musicFile}</p> : null}
          </div>
        ) : null}

        {form.musicMode === "link" ? (
          <Field label="Audio link" error={errors.musicUrl} htmlFor="musicUrl" hint="Use a link that points straight at the audio file, like https://files.catbox.moe/abc123.mp3">
            <Input id="musicUrl" type="url" value={form.musicUrl} onChange={(e) => set("musicUrl", e.target.value)} placeholder="https://files.catbox.moe/…" />
          </Field>
        ) : null}

        {form.musicMode !== "none" ? (
          <>
            <Field label="Track name" htmlFor="musicTitle" hint="Shown next to the player, e.g. “Nils Frahm — Says”.">
              <Input id="musicTitle" value={form.musicTitle} onChange={(e) => set("musicTitle", e.target.value)} placeholder="artist — song" />
            </Field>
            {previewSrc ? (
              <div className="flex items-center gap-3 rounded-xl border border-border p-3">
                <Music2 className="h-4 w-4 shrink-0 text-primary" />
                <audio controls src={previewSrc} className="h-9 w-full" preload="metadata" />
              </div>
            ) : null}
          </>
        ) : null}
      </Section>

      {/* 03 */}
      <Section n="03" title="atmosphere">
        <div className="grid gap-2">
          <Label>Curated reading environment</Label>
          <p className="text-xs text-muted-foreground">
            Choose the author-curated default palette for this piece. Readers can always toggle environments instantly.
          </p>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <ChoiceCard
              selected={!form.theme || form.theme === "none"}
              onSelect={() => set("theme", "")}
              title="Reader's Default"
              hint="Inherits each reader's last chosen global environment"
              icon={<Sparkles className="h-4 w-4 text-muted-foreground" />}
            />
            {READER_THEMES.map((t) => (
              <ChoiceCard
                key={t.value}
                selected={form.theme === t.value}
                onSelect={() => set("theme", t.value)}
                title={t.label}
                hint={t.description}
                icon={
                  <div
                    className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-border shadow-xs"
                    style={{ backgroundColor: t.bgHex }}
                  >
                    <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: t.accentHex }} />
                  </div>
                }
              />
            ))}
          </div>
        </div>
      </Section>

      {/* 04 */}
      <Section n="04" title="notes">
        <Field label="Private notes" htmlFor="notes" hint="Only you ever see these. They open from the left side of the piece." icon={<Lock className="h-3 w-3" />}>
          <Textarea id="notes" value={form.notes} onChange={(e) => set("notes", e.target.value)} rows={5} placeholder="where it came from, what you'd change…" className="font-serif text-base" />
        </Field>
        <Field label="Public analysis note" htmlFor="analysis" hint="Everyone can read this. It slides up from the bottom of the piece." icon={<Globe className="h-3 w-3" />}>
          <Textarea id="analysis" value={form.analysis} onChange={(e) => set("analysis", e.target.value)} rows={6} placeholder="a close reading, or feedback…" className="font-serif text-base" />
          <div className="flex justify-end">
            <Button type="button" variant="outline" size="sm" onClick={aiDraft} disabled={drafting}>
              <Wand2 /> {drafting ? "drafting…" : form.analysis ? "redraft with AI" : "draft with AI"}
            </Button>
          </div>
        </Field>
      </Section>

      {/* 05 */}
      <Section n="05" title="who can see it">
        <div className="grid gap-3 sm:grid-cols-3">
          {(["public", "unlisted", "private"] as const).map((v) => (
            <ChoiceCard
              key={v}
              selected={form.visibility === v}
              onSelect={() => set("visibility", v)}
              title={VISIBILITY[v].label}
              hint={VISIBILITY[v].hint}
              icon={v === "public" ? <Globe className="h-4 w-4" /> : v === "unlisted" ? <EyeOff className="h-4 w-4" /> : <Lock className="h-4 w-4" />}
            />
          ))}
        </div>
      </Section>

      {/* actions */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-background/90 backdrop-blur">
        <div className="mx-auto flex max-w-3xl items-center gap-3 px-4 py-3 sm:px-8">
          {existing ? (
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button type="button" variant="ghost" size="sm" className="text-destructive hover:text-destructive">
                  <Trash2 /> delete
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Delete this piece?</AlertDialogTitle>
                  <AlertDialogDescription>
                    “{existing.title || "untitled"}”, its music file and your private notes will be removed for good.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Keep it</AlertDialogCancel>
                  <AlertDialogAction onClick={remove}>Delete</AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          ) : null}
          <span className="ml-auto text-xs text-muted-foreground">{dirty ? "unsaved changes" : "no changes"}</span>
          <Button type="submit" disabled={saving}>
            {saving ? "saving…" : existing ? "save changes" : "add to archive"}
          </Button>
        </div>
      </div>
    </form>
  );
}

function Section({ n, title, children }: { n: string; title: string; children: ReactNode }) {
  return (
    <section className="space-y-5">
      <div className="flex items-baseline gap-3 border-b border-border pb-2">
        <span className="text-xs text-primary">{n}</span>
        <h2 className="font-serif text-2xl italic">{title}</h2>
      </div>
      {children}
    </section>
  );
}

function Field({
  label,
  htmlFor,
  error,
  hint,
  icon,
  children,
}: {
  label: string;
  htmlFor: string;
  error?: string | undefined;
  hint?: string;
  icon?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="grid gap-2" data-invalid={!!error}>
      <Label htmlFor={htmlFor} className="flex items-center gap-1.5">
        {icon}
        {label}
      </Label>
      {children}
      {error ? <p className="text-xs text-destructive">{error}</p> : hint ? <p className="text-xs text-muted-foreground">{hint}</p> : null}
    </div>
  );
}

function ChoiceCard({
  selected,
  onSelect,
  title,
  hint,
  icon,
}: {
  selected: boolean;
  onSelect: () => void;
  title: string;
  hint: string;
  icon?: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={selected}
      className={cn(
        "flex flex-col items-start gap-1 rounded-xl border p-4 text-left transition-colors",
        selected ? "border-primary bg-primary/10" : "border-border hover:border-paper/40",
      )}
    >
      <span className="flex items-center gap-2 text-sm">
        {icon}
        {title}
      </span>
      <span className="text-xs text-muted-foreground">{hint}</span>
    </button>
  );
}
