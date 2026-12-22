# NESPAK CV Manager

Intranet/offline tool that turns CVs into standard Word (.docx) formats, with login and a saved-CV library.

- `backend/`  Express API + embedded SQLite (`node:sqlite`, **needs Node >= 22.5**). Port 3001.
- `frontend/` Vite + React editor with live A4 preview. Dev port 5173, proxies /api.

Templates: World Bank, ADB TECH-6, NESPAK Standard, Custom builder (all render to .docx).
Features: upload extraction (.pdf/.docx/.txt), roles (admin/editor/viewer), versioned CV library, audit log, admin user panel.

## Dev
```
cd backend && npm i && npm start      # API
cd frontend && npm i && npm run dev   # UI
cd backend && npm test                # docx generation checks
```

## Run on an intranet server (one port, offline)
```
cd frontend && npm install && npm run build      # creates frontend/dist
cd ../backend && npm install && npm start        # API + UI on http://localhost:3001
```
`PORT=8080` changes the port. On first run an `admin` account is created and its random password is printed once (or set `ADMIN_PASSWORD`). Data lives in `backend/data/` (`cvmanager.db`, `session.key`) — back it up, and keep it out of git.

## API
`GET /api/health`, `POST /api/cv/extract` (multipart `file` + `templateId` = world_bank | adb_tech6 | nespak_standard | custom_dynamic; returns `data` + `missingFields`), `POST /api/cv/generate-docx` (`{templateId, data, layout?}`), plus `/api/auth/*`, `/api/users`, `/api/cvs`, `/api/audit`. Legacy `.doc` must be saved as `.docx` first.
