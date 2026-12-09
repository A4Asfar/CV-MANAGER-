# NESPAK CV Engine

- `backend/`  Express API that renders CV JSON to Word (.docx). `cd backend && npm i && npm start` (port 3001)
- `frontend/` Vite + React editor with live A4 preview. `cd frontend && npm i && npm run dev` (port 5173, proxies /api)
- `NESPAK CV Manager Full Prototype.jsx` original single-file prototype (kept for reference)

Status: World Bank template -> .docx works. ADB TECH-6 and Custom renderers, extraction from uploaded files, and storage are next.


## Run on an intranet server (one port, offline)
```
cd frontend && npm install && npm run build      # creates frontend/dist
cd ../backend && npm install && npm start        # API + UI on http://localhost:3001
```
Set `PORT=8080` to change the port. Endpoints: `GET /api/health`, `POST /api/cv/extract` (multipart: `file` + `templateId` = world_bank | adb_tech6 | nespak_standard | custom_dynamic; returns `data` + `missingFields`), `POST /api/cv/generate-docx` (`{templateId, data, layout?}`). Upload types: .pdf, .docx, .txt (.doc must be saved as .docx first). Dev mode: `npm start` in backend and `npm run dev` in frontend.
