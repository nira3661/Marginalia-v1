# Lined Notes Reading Room

Create "Lined Notes" (formerly Marginalia / Page and Palimpsest), an intimate digital reading room and archive for poetry and notes inspired by because-recollection.com.

The starting codebase is attached as lined-notes.zip (containing a full TanStack Start + React + Tailwind v4 + Supabase architecture). You must build upon and evolve this codebase.

## Locked
- Brand & Name: "Lined Notes" with tagline "poems, reflections, and the music they were written to."
- Logo & Wordmark: "Margin & Stanza" SVG mark with wordmark set in Google Font "Newsreader", as provided in the attached lockup.svg and logo.svg.
- Color Environments (5 tactile palettes switchable via reader toggle, plus an author-set default per piece):
  1. Dark Maroon: Background oklch(0.20 0.04 15) / #2B1117, text oklch(0.92 0.02 15) / #F3E6E8, accent #C94A5E
  2. Listening Room (Current dark): Warm near-black charcoal oklch(0.165 0.006 60) / #191817, paper text oklch(0.94 0.014 85) / #F0EDE6, cadmium orange accent oklch(0.7 0.17 48) / #E06D3B
  3. Aged Parchment: Cream linen paper #F5EFE6, deep sepia ink #2C2520, terracotta accent #964B32
  4. Indigo Twilight: Midnight navy #0F1626, starlight text #E8ECF4, dusty cobalt accent #638ECC
  5. Muted Forest: Spruce moss #141C16, pale sage text #E6EDE8, celadon accent #689D74
- Spatial Panel Navigation:
  - Left panel: Personal Marginalia (private reader notes, saved and editable).
  - Right panel: Reader Dialogue (AI discussion companion).
  - Bottom panel: Public Analysis / Commentary (curated literary context).
  - Top / Slide-Over sheet: "The Origin" (Palimpsest) — holds the full cover artwork/photograph, date & location stamp, and author's note on the circumstance that sparked the piece, keeping the main poem canvas uncrowded and pristine.
- Sound & Dual-Track Audio:
  - Supports both background musical score (uploaded audio or external streaming link) AND author spoken recitation.
  - Auto-ducking: playing spoken recitation automatically smoothly lowers ambient score volume to ~20% so voice stays intimate and clear.
  - Footer player controls with quick toggle between score, voice, or both.
- Reading Sequence:
  - Linear order or shuffle toggle.
  - Arrow key navigation (Left/Right) and edge swipe/click handles.
- Collections:
  - "My Writing" (own) vs "Writings I Love" (loved).
- Studio / Uploader:
  - Piece form with title, body, collection, visibility (public/unlisted/private), music track + recitation audio, cover image/artwork upload, origin context (date, location, circumstance story), and public analysis note.

## Open
- Database schema migrations for Supabase/Drizzle to support the new fields on `pieces`: `theme` enum/string, `recitation_url`, `recitation_storage_path`, `cover_image_url`, `cover_image_storage_path`, `origin_notes`, `origin_date`, `origin_location`.
- Audio mixing implementation: Web Audio API or dual HTML5 `<audio>` elements with smooth volume easing for ducking when recitation begins/pauses.
- In-text marginalia: clicking or tapping on a line or stanza highlights it and links to the margin note.
- Broadsheet postcard export feature: simple modal that renders the poem, title, date, and cover artwork in a bookplate layout that users can download as an image.
- Storage bucket setup for recitations and cover images alongside music.

build a real working app, not a clickable prototype; the screen and kit files show layout, content and look (a wireframe's, structure only) and are never code to copy. The screens are the moments the user designed, not the whole product. Before building, walk through each flow as its user would and design what the pictures leave out, as a product designer would for this product: the steps a flow needs to finish and how the app responds to what the user does, including the moments its users will actually run into, like waiting on something or finding nothing yet. Add nothing a user of this product would never meet, and keep an app the user wants simple, simple. Never leave a step the product's core flows need as "coming soon", unless the brief says the user chose to. Where such a step needs an outside service, build every part up to it and say in your reply what's left to connect. Fill product gaps only, never a look the design set: an added step reuses the UI kit's tokens, chrome and parts and the nearest designed screen's layout, with no new visual direction. Look at every screen's picture before writing code.

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/ed972f0f-c2da-485d-844c-874e34e33538).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
