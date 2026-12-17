# Brand Logo Sources & Usage Registry

All publisher and OTT/CTV icons in `client/public/logos/` are mapped centrally in `client/src/data/propertyLogoRegistry.ts` and rendered via `client/src/components/brand/PropertyLogo.tsx`.

## Asset Provenance

- **Official Publisher Domain Marks (cached locally under `client/public/logos/`):**
  - `jiohotstar.png` (`hotstar.com`) -> `jiohotstar-ott`, `jiohotstar-ctv`
  - `zee5.png` (`zee5.com`) -> `zee5-ott`, `zee5-ctv`
  - `sunnxt.png` (`sunnxt.com`) -> `sun-nxt-ott`
  - `jiotv.png` (`jiotv.com`) -> `jiotv-plus-ott`, `jiotv-plus-ctv`, `jio-set-top-box-ctv`
  - `samsung.png` (`samsung.com`) -> `samsung-tv-plus-ctv`
  - `xiaomi.png` (`mi.com`) -> `xiaomi-tv-plus-ctv`
  - `tcl.png` (`tcl.com`) -> `tcl-channel-ctv`
  - `aajtak.png` (`aajtak.in`) -> `aaj-tak`
  - `cricbuzz.png` (`cricbuzz.com`) -> `cricbuzz-web`
  - `moneycontrol.png` (`moneycontrol.com`) -> `moneycontrol-web`
  - `hindustantimes.png` (`hindustantimes.com`) -> `hindustantimes-web`
  - `jagran.png` (`jagran.com`) -> `jagran-web`
  - `livehindustan.png` (`livehindustan.com`) -> `livehindustan-web`
  - `navbharattimes.png` (`navbharattimes.indiatimes.com`) -> `navbharattimes-web`
  - `eenadu.png` (`eenadu.net`) -> `eenadu-web`
  - `learncbse.png` (`learncbse.in`) -> `learncbse-web`
  - `newsbytes.png` (`newsbytesapp.com`) -> `newsbytesapp-web`
  - `viki.png` (`viki.com`) -> `viki-ott`
  - `plex.png` (`plex.tv`) -> `plex-ott` (excluded by default)
- **Clean Initials Fallbacks:** Used where verified official brand press assets are unavailable (`DramaBox`, `Soda Reels`, `Fun Drama`, `MovieArk`, `BrowseHere`, `Coolita Channel`) or if any image fails to load (`onError` handler).
- **Trademarks:** All brand marks remain the property of their respective media owners and are displayed strictly for media-planning identification inside SpendOptix.
