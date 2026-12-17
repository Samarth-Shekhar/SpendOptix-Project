# SpendOptix Inventory Explorer — Final Production & Product Owner Audit Report

**Audit Date:** December 17, 2026  
**Workspace:** `c:\Users\SamarthShekhar\Downloads\spendoptix-inventory-explorer`  
**Runtime Endpoint Verified:** `http://localhost:3010` (Node.js v24.21.0 + Express + React/Vite production bundle)

---

## Executive Summary

The SpendOptix Inventory Explorer has been audited across **data accuracy (all 30 raw CSV rows & 26 live properties)**, **Test Brief behavior**, **real Chrome browser UI/UX**, **functional invariants**, and **API correctness**.

- **All automated data validation checks pass (5/5):** 100% demographic percentage sums, exact user-count reconciliation via Largest Remainder Method, `0 < Floor CPM <= CPM`, zero-reach prevention, and 26 distinct demographic profiles (no copied splits).
- **All backend verification tests (`npm test`) and production builds (`npm run build`) pass.**
- **Real Chrome DevTools Protocol (headless Chrome) E2E testing passed all 13 UI workflows with 0 console errors and 0 HTTP >=400 errors.**

---

## 1. Data Accuracy Audit (TASK 1)

### A. CSV Ingestion & Reconciliation (`30` Raw Rows -> `29` Normalized Records)
- **Raw input:** `data/original/inventory_sample.csv` (`30` rows: `10` OTT, `10` CTV, `10` Web).
- **Merged duplicates (`1` group, `2` rows -> `1` property):** `Hindi News:Aaj Tak Live TV App` (OTT, ₹110, 15M) + `aajtak.in` (Web, ₹70, 70M) merged into **`Aaj Tak`**.
- **Excluded properties (`3` rows):**
  1. `Plex: Find Movies & TV Shows` (`OTT`, ₹265, 200K MAU) — US/global media server & Western FAST catalog; high CPM outlier + non-Indian primary audience.
  2. `Coolita Channel` (`CTV`, ₹205, 2M MAU) — Southeast Asia-focused smart TV OS FAST feed without verified Indian delivery.
  3. `Browser TV Web - BrowseHere` (`CTV`, ₹220, 3M MAU) — Generic smart-TV web browser utility rather than curated brand-safe publisher inventory.
- **Live properties (`26` total):** `14` clean live + `12` flagged live (retained in Explorer by default, toggleable via `Include flagged inventory`).
  - *Audit Fix Applied:* During audit, `pipeline.ts` previously marked `25/26` live properties as `flagged` due to informational notes (such as `"Name variant normalized"` or `"Cross-screen sibling"`). Updated `estimationEngine.ts` + `pipeline.ts` with `hasQualityWarning` so only the `12` properties with material planning caveats carry `status: "flagged"`.

### B. Deep-Dive on Key Properties
1. **JioHotstar (`jiohotstar-ott` vs `jiohotstar-ctv`):**
   - **Kept separate:** OTT/App/Web (`₹155` CPM, `₹115` Floor, `350M` MAU) vs CTV (`₹220` CPM, `₹169` Floor, `35M` MAU).
   - **Languages:** Multi-language support verified across `11` Indian languages including **Tamil** and **Telugu** on OTT (`10` languages on CTV).
   - **Audience contrast:** OTT skews mass mobile (`56% M / 42% F`, `41%` Top-8 metros, `15%` Premium HHI); CTV skews living-room co-viewing (`51% M / 45% F`, `68%` Top-8 metros, `34%` Premium HHI).
2. **ZEE5 (`zee5-ott` vs `zee5-ctv`):**
   - Normalized from `"ZEE5: Movies, TV Shows, Series"`, kept separate across OTT (`₹180` CPM, `79M` MAU, `44%` Top-8 metros) and CTV (`₹235` CPM, `7.5M` MAU, `66%` Top-8 metros). Supports `11` languages on OTT (`8` on CTV).
3. **JioTV+ & Jio Set-Top Box (`jiotv-plus-ott`, `jiotv-plus-ctv`, `jio-set-top-box-ctv`):**
   - Casing (`"Jiotv+"`) and spelling (`"Jio Setup Box"` -> `"Jio Set-Top Box (CTV)"`) normalized.
   - Kept separate by buying environment (OTT `₹155` vs CTV `₹165` vs STB `₹165`), with explicit quality warning on `JioTV+` reporting identical `18M` MAU across OTT and CTV rows.
4. **Samsung TV Plus (`samsung-tv-plus-ctv`):**
   - Normalized from `"SAMSUNG TV PLUS"`. Flagged as **High CPM Outlier**: `₹330` vs `₹220` CTV median (`+50%`). Floor CPM is `₹254` (`77%` of rate card), which correctly excludes it from `"under ₹250 CPM"` briefs. High metro (`76%`) and Premium HHI (`42%`) skew reflects Samsung smart TV buyer households.
5. **Aaj Tak (`aaj-tak`) — Reach & Blended CPM Verification:**
   - Original CSV rows: `Hindi News:Aaj Tak Live TV App` (`15,000,000` MAU, `₹110` CPM) and `aajtak.in` (`70,000,000` MAU, `₹70` CPM).
   - **Combined Reach (`75,000,000`):** Computed as `70M + 15M - 10M = 75M`, where the **`10,000,000` overlap** represents an **assumed, unverified `2/3` (`66.7%`) app-on-web overlap**. *(Audit Fix Applied: changed `0.667` to exact `(appRow.monthly_users * 2) / 3` so reach is exact `75,000,000` instead of `74,995,000`.)*
   - **No overlap evidence invented:** Explicitly documented in `data_quality_report.json` and `estimationEngine.ts` that the CSV includes no device-graph or cross-screen panel, so the 10M overlap is an explicit planning assumption (`Confidence: Medium`).
   - **Blended CPM Consistency (`₹77`):** Calculated via gross surface-reach weighting: `(70M * ₹70 + 15M * ₹110) / (70M + 15M) = 6,550 / 85 = ₹77.06 -> ₹77`. This is consistent with the reach model because overlapping users active on both `aajtak.in` and the Live TV App still generate ad impressions on each surface (`85M` gross surface MAUs) even though unique reach is `75M`.

---

## 2. Test Brief Audit (TASK 2)

**Brief:** *"Reach women aged 25–34 in metros, Hindi and English, on premium video, under ₹250 CPM."*

### Investigation of "Premium Video"
- `"Premium video"` is **not** a separate raw column in the 4-column CSV.
- Under our standard filter mapping (`Gender: Female`, `Age: 25–34`, `Geography: Top 8 metros`, `Languages: Hindi, English`, `Media Type: Video`, `Floor CPM <= ₹250`), the engine dynamically returns **21 matching properties** (Avg Rate Card CPM `₹146`).
- **Audit Improvement Implemented:** Because `Media Type: Video` alone matches both **In-Stream OTT/CTV** properties (`15`) and **Web Outstream / Mixed Video** publishers (`6` news/sports/finance portals) plus `6` Low-confidence/micro-scale apps, we added:
  1. A transparent **`"Premium video" interpretation`** banner in `FilterPanel.tsx` when the Test Brief is active, with a 1-click **"Restrict to OTT & CTV Only"** toggle (`Environment: OTT, CTV` -> **15** matches, Avg CPM `₹176`).
  2. A derived **Video Tier badge** (`In-Stream OTT/CTV Video`, `Web Outstream / Mixed Video`, `Display Only`) inside `PropertyDetailDrawer.tsx`.

### Complete Breakdown of All 21 Matching Properties (Sorted by Filtered Reach)

| # | Property | Env | Media | Languages (Match) | CPM / Floor | Filtered Reach (% of India) | Confidence | Why It Matches |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | **JioHotstar** | OTT, App, Web/mWeb | Video, Display | Hindi, English +9 | ₹155 / **₹115** | **22.3M** (6.4% of 350M) | High | Core pan-India OTT video; Hindi+English; Floor ₹115 ≤ ₹250 |
| 2 | **ZEE5** | OTT, App, Web/mWeb | Video, Display | Hindi, English +9 | ₹180 / **₹135** | **6.1M** (7.8% of 79M) | High | Female-skewing (49%) GEC/movie OTT; Floor ₹135 ≤ ₹250 |
| 3 | **hindustantimes.com** | Web/mWeb | Display, Video | English | ₹70 / **₹50** | **5.4M** (9.0% of 60M) | High | Metro-heavy (63%) English news with video placements; Floor ₹50 |
| 4 | **JioHotstar (CTV)** | CTV, OTT | Video | Hindi, English +8 | ₹220 / **₹169** | **3.5M** (10.1% of 35M) | High | Living-room CTV co-viewing (68% metros); Floor ₹169 ≤ ₹250 |
| 5 | **Aaj Tak** | App, OTT, Web/mWeb | Video, Display | Hindi | ₹77 / **₹55** | **2.7M** (3.6% of 75M) | Medium | Merged Live TV App + Web; Hindi video; Floor ₹55 |
| 6 | **moneycontrol.com** | Web/mWeb | Display, Video | English, Hindi, Gujarati | ₹85 / **₹60** | **2.5M** (5.5% of 44.9M) | High | Metro-heavy (64%) finance web with video; Floor ₹60 |
| 7 | **navbharattimes.indiatimes.com** | Web/mWeb | Display, Video | Hindi | ₹70 / **₹50** | **2.0M** (5.0% of 40M) | High | Hindi metro news web with outstream video; Floor ₹50 |
| 8 | **cricbuzz.com** | Web/mWeb | Display, Video | English, Hindi +5 | ₹70 / **₹50** | **1.7M** (2.8% of 60M) | High | Supports Video + Hindi/English; low 17% female share limits reach |
| 9 | **jagran.com** | Web/mWeb | Display, Video | Hindi | ₹70 / **₹49** | **1.6M** (3.2% of 50M) | High | Hindi portal with outstream video; Floor ₹49 |
| 10 | **livehindustan.com** | Web/mWeb | Display, Video | Hindi | ₹70 / **₹49** | **1.6M** (3.5% of 45M) | High | Hindi portal with outstream video; Floor ₹49 |
| 11 | **JioTV+ (CTV)** | CTV | Video | Hindi, English +8 | ₹165 / **₹125** | **1.5M** (8.6% of 18M) | Medium | CTV live-TV aggregator; 62% metros; Floor ₹125 |
| 12 | **Jio Set-Top Box (CTV)** | CTV | Video, Display | Hindi, English +8 | ₹165 / **₹125** | **1.2M** (7.8% of 15M) | Medium | JioFiber STB CTV video; Floor ₹125 |
| 13 | **JioTV+** | OTT, App | Video | Hindi, English +9 | ₹155 / **₹115** | **1.0M** (5.7% of 18M) | Medium | Mobile OTT aggregator; Floor ₹115 |
| 14 | **DramaBox** | OTT, App | Video | Hindi, English | ₹155 / **₹115** | **853K** (11.6% of 7.4M) | Low | Vertical short-drama app; strong 62% F / 39% 25–34 skew |
| 15 | **ZEE5 (CTV)** | CTV, OTT | Video | Hindi, English +6 | ₹235 / **₹181** | **767K** (10.2% of 7.5M) | Medium | Female-skewing (50%) CTV OTT; Floor ₹181 ≤ ₹250 |
| 16 | **Xiaomi TV+** | CTV | Video | Hindi, English +3 | ₹245 / **₹191** | **566K** (9.7% of 5.8M) | Medium | OEM CTV FAST; Floor ₹191 ≤ ₹250 |
| 17 | **TCL Channel** | CTV | Video | English, Hindi | ₹220 / **₹165** | **296K** (8.5% of 3.5M) | Low | Global OEM FAST; Floor ₹165 |
| 18 | **Rakuten Viki** | OTT, App, Web/mWeb | Video | English, Hindi | ₹180 / **₹130** | **153K** (19.2% of 800K) | Low | Niche K-drama OTT; 73% F, 71% metro; Floor ₹130 |
| 19 | **MovieArk** | CTV | Video | English | ₹220 / **₹161** | **105K** (8.4% of 1.2M) | Low | English FAST CTV; Floor ₹161 |
| 20 | **Soda Reels** | OTT, App | Video | English, Hindi | ₹110 / **₹80** | **16K** (10.7% of 150K) | Low | Micro-scale short-drama app; Floor ₹80 |
| 21 | **Fun Drama** | OTT, App | Video | English, Hindi | ₹155 / **₹105** | **5.1K** (10.2% of 50K) | Low | Sub-scale short-drama app; Floor ₹105 |

**Why the remaining 5 live properties did not match:**
- `Samsung TV Plus`: Floor CPM is `₹254` (> `₹250` limit; Rate Card `₹330`).
- `Sun NXT`: Regional South Indian catalog only (no Hindi or English).
- `eenadu.net`: Telugu-only portal (no Hindi or English).
- `newsbytesapp.com`: Display-only media type (no Video).
- `learncbse.in`: Display-only media type (no Video).

---

## 3. Issues Discovered & Resolved During Audit

1. **Port 3001 conflict on local host:** Existing unrelated `node.exe` (`PID 6960`) occupied port `3001`. Updated default server port and Vite proxy to `3010` without touching the unrelated process.
2. **ESM/CJS build mismatch (`server/dist`):** `shared/` lacked `"type": "module"` and server `package.json` `start` pointed to `dist/index.js` instead of `dist/server/src/index.js`. Fixed both so `npm start` runs cleanly out of the box.
3. **Over-broad `flagged` status (`25/26`):** Refined `hasQualityWarning` in `estimationEngine.ts` and `pipeline.ts` so only the `12` properties with material planning caveats are flagged.
4. **Aaj Tak exact overlap rounding:** Updated `0.667` to exact `2/3` (`10,000,000` overlap -> exact `75,000,000` reach).
5. **Shortlist UTF-8 `₹` symbol corruption:** Seeded `shortlists.json` cleanly in UTF-8 so `₹250` renders properly.

---

## 4. Remaining Limitations (Disclosed Honestly)

1. **Independent Marginal Intersections:** Without a cross-tabulated panel (BARC/Comscore raw micro-data), multi-attribute audience reach (`Geo × Gender × Age × Income`) assumes conditional independence and is labelled as a **Modelled Estimate**.
2. **Heuristic Demographics & Floor CPMs:** Gender, Age, HHI, Metro shares, and Floor CPMs are category- and property-calibrated heuristics rather than live publisher first-party telemetry; every field discloses its method and confidence (`High`/`Medium`/`Low`).
3. **Unverified Aaj Tak Overlap:** The `10M` (`2/3` of App) overlap between `aajtak.in` and `Aaj Tak Live TV App` is an explicit assumption because the source CSV has no cross-device user IDs.
4. **No Native `Premium Video` CSV Flag:** Modeled transparently via `Media Type: Video` with an optional 1-click `OTT + CTV` streaming restriction.
5. **Persistence Layer:** Data currently uses JSON files under `data/processed/`; PostgreSQL integration is architected behind `IInventoryRepository` (`server/src/data/store.ts`) but not connected to a live Postgres instance.
