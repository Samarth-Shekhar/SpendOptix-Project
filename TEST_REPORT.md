# SpendOptix Inventory Explorer — Test Report

**Test Date:** December 17, 2026  
**Environment:** Windows, Node.js `v24.21.0`, npm `11.19.0`, Google Chrome (headless CDP on port `9223`) against production server `http://localhost:3010`

---

## 1. Automated Build & Backend Test Suite

| Check | Command | Result | Details |
| --- | --- | --- | --- |
| Data Pipeline Generation | `npm run build:data` | **PASS** | `30` CSV rows -> `26` live properties, `3` excluded, `1` merged (`29` total JSON records). |
| TypeScript + Vite Build | `npm run build` | **PASS** | `@spendoptix/server` (`tsc`) and `@spendoptix/client` (`tsc -b && vite build`) exited `0`. |
| Automated Verification Suite | `npm test` (`server/src/tests/verify.ts`) | **PASS** | Verified `5/5` data consistency checks, Aaj Tak deduplication, OTT/CTV separation, Tamil/Telugu matching, Test Brief (`21` matches, Avg CPM `₹146`), empty-state suggestions, and budget formula. |

---

## 2. Backend API & Functional Invariant Verification

All endpoints verified live on `http://localhost:3010/api`:

| Endpoint / Functional Test | Observed Result | Status |
| --- | --- | --- |
| `GET /api/health` | `{"status":"ok","service":"spendoptix-inventory-explorer"}` | **PASS** |
| `GET /api/filters` | `11` languages, `4` platforms, `4` environments, `12` content categories, `11` affinities | **PASS** |
| `GET /api/analytics/overview` | `26` total live properties, `981,797,000` gross India MAU | **PASS** |
| `GET /api/analytics/metros` | `8` metro buckets (`Mumbai`, `Delhi NCR`, `Bengaluru`, `Hyderabad`, `Chennai`, `Pune`, `Kolkata`, `Ahmedabad`) | **PASS** |
| `GET /api/analytics/reach` | Gross reach `981,797,000` vs indicative deduplicated reach `634,308,650` | **PASS** |
| `GET /api/data-quality` | `5 / 5` automated validation checks passed | **PASS** |
| `GET /api/shortlists` & `POST /api/shortlists` | Seeded shortlist persisted and retrieved cleanly in UTF-8 | **PASS** |
| `POST /api/budget/estimate` | `₹10,00,000` across `jiohotstar-ott` + `zee5-ott` -> `5,952,381` impressions at `₹168` effective CPM | **PASS** |
| **OR logic within filter** | `genders=Male,Female` returns `26`; `languages=Tamil,Telugu` returns `12` (`JioHotstar`, `Sun NXT`, `eenadu.net`, etc.) | **PASS** |
| **AND logic across filters** | Adding `environments=CTV` to `Tamil|Telugu` narrows to `6`; 4-way (`Female + CTV + Telugu + Premium HHI`) returns `6` (Avg CPM `₹227`) | **PASS** |
| **Non-zero live reach invariant** | `all.items.every(p => p.filteredReach > 0 && p.totalIndiaReach > 0)` = `true` | **PASS** |
| **Test Brief (`MediaType=Video`, `Floor<=250`)** | `21` matches, Avg CPM `₹146`, top 1 `JioHotstar` (`22,299,900` filtered reach) | **PASS** |
| **Test Brief Strict OTT/CTV** | Adding `environments=OTT,CTV` narrows to `15` streaming matches (Avg CPM `₹176`) | **PASS** |

---

## 3. Real Chrome Browser E2E Verification (`e2e-browser-audit.mjs`)

Executed via Chrome DevTools Protocol against `http://localhost:3010` (`1440×900` desktop & `390×844` mobile):

1. **Dashboard Layout & KPIs:** `26` initial table rows, all `5` KPI cards, Recharts Top-8 Metro bar chart SVG rendered; horizontal overflow `false`. (**PASS**)
2. **Filter Dropdowns, OR/AND Persistence, Apply & Clear All:** Selected `Language: Tamil, Telugu` (`12` rows), then added `Environment: CTV` (`6` rows) without `Language` resetting; `Clear all` restored `26` rows. (**PASS**)
3. **Test Brief & Premium Video Toggle:** Clicking `Test Brief: Women 25–34 Metros Video <₹250` updated table to `21 properties match` and `Avg CPM ₹146` and rendered the `"Premium video" interpretation` banner; clicking `Restrict to OTT & CTV Only` narrowed to `15 properties match`. (**PASS**)
4. **Paste a Brief:** Pasting/mapping the default brief via the brief modal applied filters cleanly (`21` matches). (**PASS**)
5. **Sorting & Pagination:** Sorting by `CPM (₹)` ascending placed `₹70` properties first; switching page size to `10` rendered `1–10 of 26` (`10` rows), and advancing page rendered `11–20 of 26`. (**PASS**)
6. **Property Detail Drawer & Charts:** Clicking `JioHotstar` opened the right-side drawer with Reach cards, Video Tier badge (`In-Stream OTT/CTV Video`), Gender (`56% / 42%`), Age (`37%`), Household Income (`₹1,00,000+`), Recharts Metro bar chart SVG, and `How Every Field Was Derived` provenance table. (**PASS**)
7. **CSV Export:** Clicked `Export CSV` on filtered results cleanly with zero errors. (**PASS**)
8. **Empty State:** Combined `Language: Odia` + `Platform: CTV / Smart TV` (`0` matches), verified `Suggested filters to loosen:` guidance rendered, and recovered via `Clear all filters`. (**PASS**)
9. **Saved Shortlists:** Navigated via sidebar, verified `Q1 Metro Women 25-34 Video Plan` and side-by-side comparison matrix rendered. (**PASS**)
10. **Analytics & Budget Calculator:** Navigated via sidebar, verified `Campaign Budget & Impressions Calculator`, `Estimated Impressions`, and 2 Recharts environment/language SVGs rendered. (**PASS**)
11. **Data Quality Page:** Navigated via sidebar, verified `5/5` validation cards, `Aaj Tak` merge audit, `Plex` / `Coolita` / `BrowseHere` exclusions, and `Samsung TV Plus` CPM outlier card. (**PASS**)
12. **Settings Page:** Navigated via sidebar, verified PostgreSQL readiness & excluded-inventory toggle. (**PASS**)
13. **Mobile Responsive (`390×844`):** Verified mobile hamburger menu button became visible and opened the drawer navigation cleanly. (**PASS**)
14. **Runtime Health:** `0` JavaScript console/runtime exceptions and `0` failed HTTP (`>=400`) network requests throughout the entire run. (**PASS**)
