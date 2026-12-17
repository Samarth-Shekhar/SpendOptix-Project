# SpendOptix Inventory Explorer — Data Estimation & Processing Methodology

All data processing, normalization, and heuristic derivations live centrally in:
- `server/src/data/pipeline.ts` (CSV ingestion, deduplication, exclusions, outlier detection, validation)
- `server/src/data/estimationEngine.ts` (property-specific demographic, metro, language, and floor CPM models)

UI components contain **zero** hardcoded audience numbers or filter overrides.

---

## 1. Source Data & Record Hygiene

Input source: `data/original/inventory_sample.csv` (`30` rows, `4` columns: `property_name`, `type`, `cpm_inr`, `monthly_users`).

### A. Deduplication & Merging (`Aaj Tak`)
- **Source rows:**
  - Row #3: `Hindi News:Aaj Tak Live TV App` (`OTT`, `₹110` CPM, `15,000,000` MAU)
  - Row #30: `aajtak.in` (`Web`, `₹70` CPM, `70,000,000` MAU)
- **Combined Reach (`75,000,000`):**
  $$\text{Combined Reach} = 70\text{M} + 15\text{M} - 10\text{M} = 75\text{M}$$
  The `10,000,000` overlap (`2/3` of the 15M app audience) is an **assumed, unverified overlap** because the input CSV contains no cross-device panel or user IDs. It is marked `status: "estimated"`, `confidence: "Medium"`, and flagged in Data Quality.
- **Blended CPM (`₹77`):**
  $$\text{Blended CPM} = \text{round}\left(\frac{70\text{M} \times ₹70 + 15\text{M} \times ₹110}{70\text{M} + 15\text{M}}\right) = \text{round}(₹77.06) = ₹77$$
  Gross surface-reach weighting (`70M + 15M = 85M`) is consistent with impression economics: even when a user overlaps across web and app, ad impressions are delivered on each distinct surface at that surface's rate card.

### B. Cross-Screen Format Separation (OTT vs CTV)
Distinct ad-buying formats for the same brand remain separate properties:
- `JioHotstar` (OTT/App/Web: `₹155`, `350M`) vs `JioHotstar (CTV)` (`₹220`, `35M`)
- `ZEE5` (OTT/App/Web: `₹180`, `79M`) vs `ZEE5 (CTV)` (`₹235`, `7.5M`)
- `JioTV+` (OTT: `₹155`, `18M`) vs `JioTV+ (CTV)` (`₹165`, `18M` — flagged for identical cross-screen MAU) vs `Jio Set-Top Box (CTV)` (`₹165`, `15M`)

### C. Exclusions (`3` Records)
- **`Plex` (`OTT`, `₹265`, `200K`):** Global/US personal media server & Western FAST service; minimal Indian relevance and high CPM outlier.
- **`Coolita Channel` (`CTV`, `₹205`, `2M`):** Primarily Southeast Asian smart TV OS FAST feed without verified Indian audience delivery.
- **`Browser TV Web - BrowseHere` (`CTV`, `₹220`, `3M`):** Generic CTV browser utility rather than brand-safe curated publisher inventory.

### D. CPM Outliers & Data Warnings
- **Category Medians:** OTT = `₹155`, CTV = `₹220`, Web = `₹70`.
- **High CPM Outliers (`>= 1.4×` median or high CPM on sub-scale MAU):**
  - `Samsung TV Plus`: `₹330` vs `₹220` CTV median (`+50%`).
  - `Sun NXT`: `₹245` vs `₹155` OTT median (`+58%`, reflects tier-1 South regional OTT positioning).
  - `Plex`: `₹265` vs `₹155` OTT median (`+71%`, excluded).
  - `Fun Drama`: `₹155` on `50K` MAU (sub-scale CPM-to-reach warning).
- **Web Flat-Rate Cluster:** `7` Web publishers share an identical `₹70` placeholder rate card (flagged for planner awareness).

---

## 2. Derived Field Heuristics

| Field | Rule / Source | Provenance |
| --- | --- | --- |
| **Platforms & Environments** | Mapped from CSV `type` + verified app-store / web presence (`Android`, `iOS`, `Web`, `CTV / Smart TV`) | `Estimated` (except CSV `type` mapping) |
| **Media Type** | `Video` for OTT/CTV; `Display` + `Video` (outstream/pre-roll) for major news/sports/finance web; `Display` only for text/study portals (`learncbse.in`, `newsbytesapp.com`) | `Estimated` |
| **Languages** | Verified publisher & app-store language catalogs (e.g., `JioHotstar` & `ZEE5` support 11 Indian languages including Tamil & Telugu; `Sun NXT` has South languages without Hindi; `eenadu.net` is Telugu only) | `Estimated`, `High`–`Low` confidence |
| **Floor CPM (₹)** | Environment/tier discount factor (`0.68`–`0.78`) applied to rate-card CPM, strictly guaranteeing `0 < floorCpmInr <= cpmInr` | `Estimated`, `Medium` confidence |
| **Gender, Age, Household Income** | Property-specific weights calibrated by genre, language, and device class (e.g., CTV smart-TV affluence vs Hindi-heartland news vs K-drama mobile). Allocated via **Largest Remainder Method** so percentages sum to **100%** and user counts sum to **Total India Reach**. | `Estimated`, `High`–`Low` confidence |
| **Top 8 Metros Share** | Property-level metro concentration (`29%` on HSM Hindi portals up to `76%` on Samsung TV Plus) distributed across `Mumbai`, `Delhi NCR`, `Bengaluru`, `Hyderabad`, `Chennai`, `Pune`, `Kolkata`, `Ahmedabad` using regional weights (e.g., Hyderabad-led Telugu, Chennai/Bengaluru/Hyderabad-led South, Mumbai-led Finance). | `Estimated`, `High`–`Low` confidence |

---

## 3. Dynamic Reach & Budget Calculations

### Filtered Audience Reach
$$\text{Filtered Reach} = \max\left(1,\ \text{round}\left(\text{Total India Reach} \times m_{\text{geo}} \times m_{\text{gender}} \times m_{\text{age}} \times m_{\text{income}}\right)\right)$$
- When `>= 2` demographic/geographic dimensions are combined, the result assumes conditional independence across marginal splits and is explicitly labelled **Modelled Estimate** in both the API (`isModelledIntersection: true`) and UI drawer.
- Live inventory never collapses to zero reach.

### Multi-Property Overlap & Budget Calculator
- **Combined Filtered Reach** sums individual property reaches and is always labelled **Gross (may overlap)**.
- **Budget Calculator Formula:**
  $$\text{Estimated Impressions} = \left(\frac{\text{Budget (INR)}}{\text{Effective CPM (INR)}}\right) \times 1{,}000$$
- Impressions represent total ad deliveries (including frequency), while Selected Inventory Reach reports both **Gross Reach** and an indicative **Deduplicated Pool Range** (`35%–65%` incremental contribution beyond the largest single property).
