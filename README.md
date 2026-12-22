# NESPAK CV Manager

Intranet/offline tool that turns CVs into standard Word (.docx) formats, with login and a saved-CV library.

- `backend/`  Express API + embedded SQLite (`node:sqlite`, **needs Node >= 22.5**). Port 3001.
- `frontend/` Vite + React editor with live A4 preview. Dev port 5173, proxies /api.

Templates: World Bank, ADB TECH-6, NESPAK Standard, Custom builder (all render to .docx).
Features: pick a template, optionally upload the person's existing CV (.pdf/.docx/.txt, World Bank layout is parsed in detail) and its data is extracted into the template, roles (admin/editor/viewer), staff directory linked to CVs, versioned CV library with search/filter, status (draft/review/approved) and tags, trash with restore, version history (compare + restore), bulk .docx export (zip), dashboard, completeness check before export, undo/redo, local draft autosave, unsaved-changes warning, dark mode, audit log, DB backup download, automatic daily backups (data/backups, last 7 kept), forced password change on first login.

## Dev
```
cd backend && npm i && npm start      # API
cd frontend && npm i && npm run dev   # UI
cd backend && npm test                # docx + API tests
cd frontend && npm run lint           # ESLint
cd frontend && npm run build && cd ../e2e && npm i && npx playwright install chromium && npm test   # browser tests (PW_CHANNEL=msedge to use installed Edge)
```

## Run on an intranet server (one port, offline)
```
cd frontend && npm install && npm run build      # creates frontend/dist
cd ../backend && npm install && npm start        # API + UI on http://localhost:3001
```
`PORT=8080` changes the port. On first run an `admin` account is created and its random password is printed once (or set `ADMIN_PASSWORD`). Data lives in `backend/data/` (`cvmanager.db`, `session.key`) — back it up, and keep it out of git.

## API
`GET /api/health`, `POST /api/cv/extract` (multipart `file` + `templateId` = world_bank | adb_tech6 | nespak_standard | custom_dynamic; returns `data` + `missingFields`), `POST /api/cv/generate-docx` (`{templateId, data, layout?}`), plus `/api/auth/*`, `/api/users`, `/api/cvs`, `/api/audit`. Legacy `.doc` must be saved as `.docx` first.

## Security notes
- Same-origin only by default; set `CORS_ORIGIN` for a separate UI host. Behind a reverse proxy set `TRUST_PROXY=1`.
- helmet headers + API rate limit (300/min) + login throttle (5 fails / 15 min). HSTS is off on purpose: the intranet server speaks plain HTTP. Put it behind HTTPS if your network allows.
- Passwords: scrypt, min 10 chars. Sessions: signed HttpOnly SameSite=Strict cookie, 8 h.

## Docker
```
docker build -t nespak-cv .
docker run -d -p 3001:3001 -v cvdata:/data -e ADMIN_PASSWORD=change-me nespak-cv
```
