# SpendOptix Deployment Guide

This guide covers production verification and deployment for **SpendOptix — Indian Digital Ad-Tech Inventory Explorer**.

---

## Architecture Summary

SpendOptix is a TypeScript monorepo (`server`, `client`, `shared`) with a deterministic data pipeline:

- **Backend (`@spendoptix/server`)**: Express API server on Node.js (`PORT`, default `3010`). In production, when `client/dist` exists, Express automatically serves the built React SPA and all static assets (including `/logos/*`) alongside `/api/*`.
- **Frontend (`@spendoptix/client`)**: React + Vite + Tailwind CSS SPA. Uses `VITE_API_BASE_URL` (defaults to `/api` for same-origin hosting).
- **Optix AI**: Uses `DeterministicOptixAiProvider` (`client/src/services/optixAiEngine.ts`), which queries live backend endpoints (`/api/inventory`, `/api/budget/estimate`) with zero external LLM API keys required.
- **Data & Methodology (`data/`)**:
  - Original CSV: `data/original/inventory_sample.csv`
  - Processed JSON artifacts: `data/processed/inventory.json`, `data/processed/data_quality_report.json`, `data/processed/shortlists.json`
  - Methodology specification: `data/methodology/estimation_methodology.json` and `DATA_METHODOLOGY.md`

---

## Environment Variables

Copy `.env.example` to `.env` for local production testing, or configure these variables in your hosting provider:

| Variable | Default | Required | Description |
| --- | --- | --- | --- |
| `PORT` | `3010` | No | Port the Express server listens on (most PaaS hosts inject `PORT` automatically). |
| `NODE_ENV` | `production` | Recommended | Set to `production` in deployed environments. |
| `CORS_ORIGIN` | *(empty — allows all)* | Only for split hosting | Comma-separated allowed origins (e.g. `https://spendoptix.vercel.app`). Leave empty for same-origin hosting. |
| `VITE_API_BASE_URL` | `/api` | Only for split hosting | Build-time Vite variable. Leave `/api` for same-origin Express hosting, or set to `https://<backend-domain>/api` if hosting the frontend separately. |
| `DATA_STORE_DRIVER` | `json` | No | Storage driver (`json` is active; `postgres` reserved for future integration). |
| `DATABASE_URL` | — | Only if `postgres` | PostgreSQL connection string (unused in `json` mode). |

---

## Local Production Verification

Run the full test suite, build pipeline, and production server from the repository root:

```bash
npm ci
npm test
npm run build
npm start
```

Verify the running production server:

- **Frontend SPA**: `http://localhost:3010/`
- **Health Check**: `http://localhost:3010/api/health` → `{"status":"ok","service":"spendoptix-inventory-explorer"}`
- **Inventory API**: `http://localhost:3010/api/inventory`
- **Budget / Optix AI Estimate API**: `POST http://localhost:3010/api/budget/estimate`

---

## Option 1: Single-Service Deployment on Render (Recommended)

Because Express serves both `/api/*` and `client/dist`, SpendOptix deploys cleanly as a single Web Service using the included `render.yaml`:

1. Push this repository to GitHub/GitLab.
2. In the Render Dashboard, choose **New → Blueprint** and select the repository (Render will detect `render.yaml`).
3. Alternatively, create a **Web Service** manually with:
   - **Runtime**: Node
   - **Build Command**: `npm ci --include=dev && npm run build`
   - **Start Command**: `npm start`
   - **Health Check Path**: `/api/health`
   - **Environment Variables**: `NODE_ENV=production`, `DATA_STORE_DRIVER=json`
4. Deploy and verify `https://<your-service>.onrender.com/api/health`.

---

## Option 2: Docker Deployment (Any Cloud / VM)

A production `Dockerfile` and `.dockerignore` are included at the repository root:

```bash
docker build -t spendoptix-inventory-explorer .
docker run -d -p 3010:3010 -e NODE_ENV=production --name spendoptix spendoptix-inventory-explorer
```

Verify with `curl http://localhost:3010/api/health`.

---

## Option 3: Split Frontend (Vercel) + Backend (Render/Railway)

If you prefer hosting the static frontend on Vercel and the API on Render or Railway:

1. **Deploy the Backend** (Render/Railway/Fly):
   - **Build Command**: `npm ci && npm run build:data && npm run build --workspace=server`
   - **Start Command**: `npm start`
   - **Environment Variables**:
     - `NODE_ENV=production`
     - `CORS_ORIGIN=https://<your-vercel-domain>.vercel.app`
2. **Deploy the Frontend** (Vercel, using `vercel.json`):
   - Connect the repository in Vercel (it will use `vercel.json`: `npm run build --workspace=client`, output `client/dist`).
   - Add **Environment Variable** in Vercel Project Settings:
     - `VITE_API_BASE_URL=https://<your-backend-domain>/api`
   - Trigger a production deploy so Vite bakes `VITE_API_BASE_URL` into the client bundle.

---

## Post-Deployment Smoke Test Checklist

After deploying to your target URL (`<BASE_URL>`):

1. `GET <BASE_URL>/api/health` returns `200 OK` with `{"status":"ok","service":"spendoptix-inventory-explorer"}`.
2. `GET <BASE_URL>/` loads the SpendOptix UI with all brand logos under `/logos/*.png` rendering cleanly.
3. Filtering, sorting, and property detail drawers return live backend data from `/api/inventory`.
4. **Optix AI** responds to comparison queries (e.g., *"Compare JioHotstar and ZEE5"*) and budget queries (e.g., *"Estimate impressions for a ₹10 lakh campaign"*) via `/api/budget/estimate`.
5. **Data Quality & Methodology** tab displays `26` live properties, `3` excluded, and `1` merged from `data/processed/data_quality_report.json`.
