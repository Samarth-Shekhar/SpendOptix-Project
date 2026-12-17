# SpendOptix – Indian Digital Ad-Tech Inventory Explorer

**SpendOptix** is a media-planning and inventory intelligence dashboard built for Indian digital advertising across **OTT**, **CTV / Smart TV**, **Mobile Apps**, and **Web / mWeb**.

It takes a raw, messy publisher rate-card CSV (`30` rows), cleans and deduplicates it, enriches each property with transparent audience and metro estimates, and lets media planners filter inventory, compare properties, estimate campaign impressions, and export shortlists in seconds.

![SpendOptix Inventory Explorer Dashboard](docs/screenshots/dashboard-explorer.png)

---

## What Problem Does SpendOptix Solve? (In Simple Terms)

When media planners in India plan digital campaigns across OTT, Connected TV, mobile apps, and websites, they usually deal with messy spreadsheets:
- Duplicate entries for the same brand across web and app (e.g., `aajtak.in` and `Aaj Tak Live TV App`).
- Missing audience breakdowns (gender, age, household income, or top-8 metro reach).
- No floor CPM (negotiable minimum rate) or confidence indicator for estimated numbers.
- Non-brand-safe or non-Indian utilities mixed into the same sheet.

**SpendOptix solves this in three steps:**
1. **Clean & Audit the Data:** Automatically merges duplicates (`Aaj Tak`), separates OTT vs. CTV rate cards (`JioHotstar`, `ZEE5`, `JioTV+`), flags pricing outliers (`Samsung TV Plus`, `Fun Drama`), and excludes unsuitable rows (`Plex`, `BrowseHere`, `Coolita Channel`) with full audit notes.
2. **Estimate Missing Metrics Transparently:** Derives gender, age, household income, Top-8 metro splits, and floor CPMs using deterministic, category-calibrated heuristics (`Known` vs `Estimated` provenance + `High` / `Medium` / `Low` confidence badges).
3. **Plan & Estimate Campaigns Fast:** Planners can filter by audience + inventory, click **Test Brief** or **Paste a Brief**, ask **Optix AI** to compare platforms or estimate impressions for a ₹ budget, save shortlists, and export CSVs.

---

## Key Features

- **Inventory Explorer:** Filter across Platform, Media Type, Environment, Geography, Content Category, Language, Floor CPM, Affinity, Gender, Age, and Household Income (`OR` within a filter, `AND` across groups).
- **One-Click Campaign Brief & Paste-a-Brief:** Includes the built-in *"Women 25–34 Metros Video <₹250"* brief preset plus natural-language brief parsing.
- **Optix AI:** Deterministic, backend-powered assistant that answers property comparisons (*"Compare JioHotstar and ZEE5"*) and budget/impression queries (*"Estimate impressions for a ₹10 lakh campaign"*) using live `/api` endpoints.
- **Analytics & Budget Calculator:** Visualizes Top-8 Metro reach distribution, environment/language breakdowns, gross vs. indicative deduplicated reach, and `(Budget / CPM) × 1,000` impression estimates.
- **Saved Shortlists & Comparison Matrix:** Save, compare, and export curated media plans to CSV.
- **Data Quality & Methodology View:** Full audit trail showing all `30` original CSV rows, `26` live properties, `1` merged group, `3` excluded records, and `12` flagged items.

---

## 1. Technology Stack

- **Frontend:** React 18, TypeScript, Vite, Tailwind CSS, Radix UI primitives, Lucide React icons, Recharts
- **Backend:** Node.js, Express.js, TypeScript, Zod validation, `csv-parse`
- **Data Storage:** Original CSV preserved at `data/original/inventory_sample.csv`; normalized dataset, data quality report, and shortlists persisted in `data/processed/` behind an `IInventoryRepository` abstraction (`server/src/data/store.ts`) ready for PostgreSQL integration.

---

## 2. Project Structure

```
spendoptix-inventory-explorer/
├── data/
│   ├── original/inventory_sample.csv      # Untouched 30-row source CSV
│   ├── processed/
│   │   ├── inventory.json                 # Normalized + enriched inventory dataset
│   │   ├── data_quality_report.json       # Duplicates, outliers, exclusions & checks
│   │   └── shortlists.json                # Persisted planner shortlists
│   └── methodology/estimation_methodology.json
├── docs/
│   └── screenshots/dashboard-explorer.png # Dashboard screenshot
├── shared/
│   ├── types/inventory.ts                 # Shared TypeScript domain contracts
│   └── constants/filters.ts               # Canonical platforms, languages, metros, income bands
├── server/
│   └── src/
│       ├── data/
│       │   ├── estimationEngine.ts        # Centralized audience, metro & floor CPM heuristics
│       │   ├── pipeline.ts                # CSV ingestion, normalization, deduplication, QA
│       │   ├── buildData.ts               # CLI script to regenerate processed JSON
│       │   └── store.ts                   # JSON repository (PostgreSQL-ready interface)
│       ├── services/
│       │   ├── inventoryService.ts        # OR/AND filtering, sorting, dynamic reach, empty-state tips
│       │   ├── analyticsService.ts        # Overview KPIs, metro distribution, reach rollup
│       │   ├── shortlistService.ts        # Shortlist CRUD
│       │   └── budgetService.ts           # Impressions & deduplicated reach range calculator
│       ├── controllers/apiController.ts
│       ├── routes/api.ts
│       ├── middleware/errorHandler.ts
│       └── tests/verify.ts                # Automated pipeline, brief & calculation assertions
├── client/
│   ├── public/logos/                      # 19 locally cached publisher brand marks
│   └── src/
│       ├── components/                    # Explorer, Analytics, Shortlists, Data Quality, Optix AI, Drawer
│       ├── services/                      # api.ts & optixAiEngine.ts
│       └── utils/format.ts                # Reach/INR formatting, CSV export, Paste-a-Brief parser
├── DEPLOYMENT_GUIDE.md                    # Render, Docker, and Vercel+Render deployment instructions
├── DATA_METHODOLOGY.md                    # Detailed estimation & data hygiene methodology
├── FINAL_AUDIT_REPORT.md                  # End-to-end audit report
├── LOGO_SOURCES.md                        # Local brand logo provenance registry
└── TEST_REPORT.md                         # Automated verification test summary
```

---

## 3. Installation & Running Locally

### Prerequisites
- Node.js **v20+**
- npm **v10+**

### Quick Start (Development)

```bash
npm install
npm run build:data
npm run dev
```

- **Frontend (Vite):** `http://localhost:5173` (proxies `/api` to Express)
- **Backend (Express API):** `http://localhost:3010`

### Production Build & Start

```bash
npm run build
npm start
```

When built, Express serves both `/api/*` and the compiled React bundle from `client/dist` on `http://localhost:3010` (or `process.env.PORT`).

### Automated Verification Tests

```bash
npm test
```

Runs `server/src/tests/verify.ts` to verify CSV ingestion, exact 100% demographic splits, user count sums, Floor CPM <= CPM invariants, multi-language filtering, the Test Brief, empty-state filter-loosening suggestions, and the budget formula.

---

## 4. Environment Variables

Copy `.env.example` to `.env` if customizing server, CORS, or database settings:

| Variable | Default | Description |
| --- | --- | --- |
| `PORT` | `3010` | Express server port |
| `NODE_ENV` | `production` | Runtime mode (`development` or `production`) |
| `CORS_ORIGIN` | *(empty — allows all)* | Comma-separated allowed origins for split frontend/backend hosting |
| `VITE_API_BASE_URL` | `/api` | Build-time frontend API base URL |
| `DATA_STORE_DRIVER` | `json` | Data store driver (`json` active; `postgres` planned) |
| `DATABASE_URL` | `postgresql://...` | PostgreSQL connection string for future DB integration |

---

## 5. Data Processing & Estimation Methodology

### A. CSV Data Hygiene (`server/src/data/pipeline.ts`)
Starting from the 30 raw CSV rows (10 OTT, 10 CTV, 10 Web):
1. **Duplicate Merging:** `aajtak.in` (Web, ₹70, 70M) and `Hindi News:Aaj Tak Live TV App` (OTT, ₹110, 15M) are merged into a single **`Aaj Tak`** property with deduplicated reach (`75M`, assuming ~67% app-on-web overlap) and reach-weighted blended CPM (`₹77`).
2. **Format Separation:** `JioHotstar` (OTT ₹155 vs CTV ₹220), `ZEE5` (OTT ₹180 vs CTV ₹235), and `JioTV+` (OTT ₹155 vs CTV ₹165) remain distinct buying lines because OTT mobile/web and living-room CTV carry separate rate cards and co-viewing demographics.
3. **Non-Indian / Unsuitable Exclusions:** `Plex`, `BrowseHere`, and `Coolita Channel` are excluded from default live results with documented reasons in the Data Quality report.
4. **CPM Outlier & Variance Flagging:** `SAMSUNG TV PLUS` (₹330 vs ₹220 CTV median, +50%), `Fun Drama` (₹155 for 50K MAU), `JioTV+` identical 18M MAU across OTT & CTV, and the 8-publisher flat `₹70` Web rate-card cluster are explicitly flagged.

### B. Audience & Metro Estimation (`server/src/data/estimationEngine.ts`)
- Every property uses a distinct, category- and language-calibrated demographic vector.
- **Largest Remainder Method** guarantees Gender, Age, and Household Income each sum to **100%** and exact user counts sum to **Total India Reach**.
- **Floor CPM** is derived per environment/tier (`68%–78%` of rate-card CPM), strictly satisfying `0 < floorCpmInr <= cpmInr`.
- **Every derived field** carries provenance metadata: `Known` vs `Estimated`, estimation method, and `High` / `Medium` / `Low` confidence.

---

## 6. Test Brief Walkthrough

Brief: *"Reach women 25–34 in metros, Hindi and English, on premium video, under ₹250 CPM."*

Clicking **"Test Brief: Women 25–34 Metros Video <₹250"** applies:
- **Gender:** `Female` · **Age:** `25–34` · **Geography:** `Top 8 metros`
- **Languages:** `Hindi`, `English` · **Media Type:** `Video` · **Floor CPM:** `≤ ₹250`

Top matching properties returned dynamically:
1. **JioHotstar (OTT)** — ₹155 CPM (Floor ₹115), ~22.30M filtered reach
2. **ZEE5 (OTT)** — ₹180 CPM (Floor ₹135), ~6.13M filtered reach
3. **hindustantimes.com** — ₹70 CPM (Floor ₹50), ~5.40M filtered reach
4. **JioHotstar (CTV)** — ₹220 CPM (Floor ₹169), ~3.53M filtered reach
5. **Aaj Tak (Merged App + Web)** — ₹77 blended CPM (Floor ₹55), ~2.67M filtered reach

---

## 7. Backend API Reference

| Method & Endpoint | Description |
| --- | --- |
| `GET /api/health` | Health check (`{"status":"ok","service":"spendoptix-inventory-explorer"}`). |
| `GET /api/inventory` | Filter, sort (`sortBy`, `sortDir`), and paginate (`page`, `limit`). |
| `GET /api/inventory/:id` | Single property with full provenance & filtered reach breakdown. |
| `GET /api/filters` | Canonical filter options and Floor CPM min/max bounds. |
| `GET /api/analytics/overview` | Dynamic KPIs, environment breakdown, and language coverage. |
| `GET /api/analytics/reach` | Filtered gross vs indicative deduplicated reach rollup. |
| `GET /api/analytics/metros` | Top 8 metro reach breakdown for active filters. |
| `GET /api/data-quality` | Full audit report (merges, outliers, exclusions, validation checks). |
| `GET /api/shortlists` | List saved shortlists. |
| `POST /api/shortlists` | Create or update a shortlist (`name`, `description`, `propertyIds`). |
| `DELETE /api/shortlists/:id` | Delete a shortlist. |
| `POST /api/budget/estimate` | Compute impressions `(Budget / CPM) × 1,000`, cost, and reach range. |

---

## 8. Deployment

See [DEPLOYMENT_GUIDE.md](DEPLOYMENT_GUIDE.md) for full instructions covering:
- **Render (Recommended single-service)** via `render.yaml`
- **Docker** via `Dockerfile`
- **Vercel (frontend) + Render/Railway (backend)** via `vercel.json`
