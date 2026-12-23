# Project Architecture & Guidelines

## Stack

- **Frontend:** TanStack Start + React 19 + Tailwind CSS v4 + TanStack Query (`src/`).
- **Backend API:** Node.js + Express + Mongoose 8 (`server/`) connected to local MongoDB 7.0.43.
- **API Client:** [src/lib/api.ts](src/lib/api.ts) targets `VITE_API_URL` (default `http://localhost:3000/api`), attaches `Authorization: Bearer <token>` from `localStorage` (`marginalia:token`), and handles JSON and `FormData` uploads.
- **Authentication:** JWT + `bcryptjs` (`POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`). The first registered user atomically receives both `admin` and `writer` roles via `SystemLock`.
- **Media Storage:** Local disk storage via `multer` under `server/uploads/{music,recitations,cover-art}/<userId>/<uuid>.<ext>`, served statically by Express at `/uploads/...`.
- **AI Features:** Reading companion chat (`POST /api/public/chat`, `POST /api/pieces/:pieceId/chat`) and analysis drafting (`POST /api/pieces/analysis/draft`, `POST /api/pieces/:pieceId/analysis/draft`) live in `server/controllers/chatController.js` and read optional `AI_API_KEY` (or `LOVABLE_API_KEY`), `AI_BASE_URL`, and `AI_MODEL` from `server/.env`.

## Conventions

- Keep string UUID `_id` values (generated with `crypto.randomUUID()`), exposed as `id` via Mongoose `toJSON`/`toObject` transforms.
- Preserve `snake_case` field names across API payloads and frontend types (`author_id`, `original_author`, `music_storage_path`, `recitation_storage_path`, `cover_image_storage_path`, `origin_notes`, `origin_date`, `origin_location`, `created_at`, `updated_at`).
- Enforce authorization, ownership checks, and `ON DELETE CASCADE` (deleting `piece_notes`, `piece_marginalia`, and local uploaded media files) in `server/`.
- Never store secrets (such as `JWT_SECRET`, `MONGODB_URI`, or `AI_API_KEY`) in frontend code or commit `server/.env`.
