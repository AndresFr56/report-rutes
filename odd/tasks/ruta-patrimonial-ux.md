# Feature: Visitor-first Ruta Patrimonial UX
Branch: `feat/ruta-patrimonial-ux` | Deliver locally in reviewable work units, no publishing.
Checks: focused regression tests where runnable, then frontend typecheck/build, lint, formatting, and representative browser checks.

## Specs

- **S1 — Preserve work and route context.** A visitor can type and attach an image, switch to the map or cross the desktop breakpoint, then return and send without losing either. Distinguish itinerary conditions from current accessibility/rain preferences. Mark a mismatch with «Ruta pendiente de recalcular» and offer an explicit recalculation action, never misrepresenting the current route. Keep chat reading position unless following the latest response; honor reduced motion and expose meaningful completion/failure status.
- **S2 — Catalog and recovery.** Make every POI detail keyboard-openable with a named native control. Distinguish loading, unavailable data with a retry, empty data, and filtered no results with clear filters. Distinguish free from unpublished/reference prices when the source supports it. Show usable recovery and connection feedback on mobile. Catalog count must not imply data loaded when unavailable.
- **S3 — Mobile planning and route reading.** Use Gentle Design to compare itinerary-first and map-first, then deliver itinerary-first on mobile with easy access to the map. Keep itinerary usable without map tiles. Use visitor-first prompts; separate demo scenarios and technical comparisons from core navigation. Preserve the split desktop workspace, source data and routing/API contracts. Reuse the existing UI kit.
- **S4 — Verify.** Exercise first use, moving between panes, adjusting settings, opening a POI by keyboard, and losing connection; check representative mobile and desktop layouts, short viewports and 200% zoom/reflow where the available browser permits. Mark unavailable or unmeasured checks.

## Tasks

- [x] `T1` | S1 | writer | `34aa4e2`; five focused tests and Firefox text/file continuity passed.
- [x] `T2` | S2 | writer + independent verifier | `9eab980`; catalog access, retry and startup race verified. Risk: items 3 and 4 (shared startup and out-of-order catalog requests).
- [x] `T3` | S3 | parent layout + bounded writer | `3d03511` (layout and artboards), `34aa4e2` (onboarding); Firefox checks passed.
- [ ] `T4` | S4 | parent | partial: integrated tests, build, lint, format, and Firefox smoke checks passed; actual browser zoom, screen-reader output and live LLM recalculation were not measured.
- [x] `T5` | S4 | parent | saved three local work units using the repository-scoped author identity selected by the user.

## Log

- `L1` — «usa gentel design y mejora el design de la app web actual, encuntra gaps de mejora y usabilidad, primero haz un
  descubrimiento de los mismos y luego define un plan de mejora»
- Implementation authorized: «implement the plan».
- Engram mirror pending: no callable Engram memory tools exposed to the parent.
- Design assumption: lead with the visitor; keep demo tools as secondary actions. No backend or source-data changes planned.
- Gentle Design handoff: `design/ruta-patrimonial-mobile/01-itinerary-first.html` selected. `02-map-first.html` remains the alternative. Both artboards passed the self-contained markup, focus-style and default-view structural checks.
- T2 writer: catalog regression RED 0/7 (exit 1), GREEN 10/10, TSC/lint/scoped format passed; independent shared-startup check in progress. Work-unit commit attempt failed because Git has no configured author identity; T2 remains staged.
- T1: five tests passed (initial RED was missing helper, not a failed behavioral assertion). Firefox confirmed unsent text and attachment survived switching panes and crossing the desktop breakpoint.
- T2: independent differential matched baseline in all 16 service outcome combinations; verifier found a stale startup request could hide a newer successful catalog. Request ordering guard added; the new regression passes. Firefox verified keyboard Enter to open a POI and catalog retry after a simulated interrupt.
- T3: onboarding suggestion fills and focuses builder without sending, verified in Firefox. Vite build/typecheck, lint, formatting and all 16 deterministic tests passed; build warned about bundle size.
- T3 Firefox RED: mobile route initially mounted Leaflet, so itinerary-first failed. GREEN: route opens without Leaflet; map is reachable and reversible; no document horizontal overflow at 320×450; 1280×800 retains simultaneous chat and map.
- Independent T2 recheck reproduced the old failure (exit 1) and passed against the corrected store (exit 0); both corrected blobs match the working tree. Native assessment had no candidate while intended files were untracked; no native review was started. No commits or push at that checkpoint.
- Local-save follow-up: catalog `9eab980` (527 changed lines), mobile layout and artboards `3d03511` (311), chat and onboarding `34aa4e2` (617). Kept behavior and its tests together; delivery shape not selected because no publishing was requested. PR #2 was integrated locally into `main` at `39bfcb7` by fast-forward. Nothing was pushed.
