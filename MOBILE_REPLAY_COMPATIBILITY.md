# PlanAI Field — Mobile Replay Compatibility (F1)

## Root cause

Exported cinematic reports failed on mobile when opened from Downloads / messengers because:

1. **`<script type="module">`** — blocked on `file://` and many `content://` contexts (Android Chrome, iOS Safari).
2. **MapLibre blob workers** — require permissive origin; fail under CSP or `file://`.
3. **Google Fonts** — external HTTPS dependency in reference template.
4. **Missing `audioDataUrl`** — voice metadata only, no embedded audio.
5. **Empty offline basemap** — ArcGIS fetch only at export time; no SVG fallback in payload.

## Solution

| Phase | Implementation |
|-------|----------------|
| F1.2 | **FieldSafeReplay.js** — classic-script bootstrap, no ES modules in export |
| F1.3 | **`audioDataUrl`** embedded from IndexedDB `audio` blobs in `collectReportPhotos()` |
| F1.4 | Runtime capability detect + optional cinematic upgrade only on `https`/`capacitor`/`blob` |
| F1.5 | No Google Fonts in export; system font stack |
| F1.6 | `buildReportBoundsFallbackDataUrl()` when satellite unavailable |
| F1.7 | Export photos resized to 680px; cinematic bundle **not** embedded in share file (~1.4 MB saved) |

## Bootstrap chain (exported HTML)

```
Open report.html
  → window.__PLANAI_REPORT__ (inline JSON)
  → classic <script> BOOT_SCRIPT (FieldSafeReplay)
  → detect file:// / content://
  → if cinematic capable AND __PLANAI_CINEMATIC_JS__ present → try module upgrade
  → else PlanAI Safe Replay renders route, timeline, photos, voice
```

## File changes

- `js/replay/FieldSafeReplay.js` — **new** mobile-safe HTML builder + boot script
- `js/replay/FieldCinematicReport.js` — export routes through safe replay
- `js/app.js` — voice embed, basemap fallback, photo export size
- `index.html` — load FieldSafeReplay.js
- `scripts/_verify-replay-build.js` — updated checks
- `scripts/audit-replay-export-size.js` — size estimates

## Typical export sizes (safe replay, no cinematic bundle)

| Photos | Approx HTML (with mock 48KB photo + 12KB audio each) |
|--------|--------------------------------------------------------|
| 10 | ~0.6 MB payload + ~15 KB shell |
| 25 | ~1.5 MB |
| 50 | ~3.0 MB |

Real basemap JPEG (~100–300 KB) and GPS density add overhead.

## Before / After

| | Before | After |
|---|--------|-------|
| Script type | `type="module"` (1.4 MB MapLibre) | Classic JS (~12 KB boot) |
| `file://` open | Blank / frozen | Safe replay works |
| Voice | Metadata only | `audioDataUrl` embedded |
| Offline fonts | Google Fonts | System fonts |
| Offline map | Empty or tile fetch | Embedded JPEG or SVG fallback |
| Export size | ~1.5 MB+ minimum | ~15 KB shell + payload only |

## Device validation matrix

Automated: `node scripts/_verify-replay-build.js` — **PASS**

Manual device matrix (recommended QA):

| Scenario | Android Chrome | Samsung Internet | iOS Safari | Notes |
|----------|----------------|------------------|------------|-------|
| GPS only | Manual QA | Manual QA | Manual QA | Route auto-play |
| GPS + photos | Manual QA | Manual QA | Manual QA | Tap photo → image |
| GPS + photos + voice | Manual QA | Manual QA | Manual QA | `<audio controls>` |
| Large (50 photos) | Manual QA | Manual QA | Manual QA | Memory watch |

*Agent environment cannot run physical devices; structural checks pass.*

## Remaining limitations

- **Cinematic MapLibre** not included in shared export (size + `file://`). In-app `includeCinematic: true` can still attach bundle for https preview only.
- **Very large reports** (50+ photos with voice) may stress low-RAM devices — consider zip export for huge journeys.
- **Handwriting snapshots** on notes not shown in safe replay (text only).
- **Screenshots** — capture during manual QA on target devices.

## Commands

```powershell
node D:\planai\field\scripts\_verify-replay-build.js
node D:\planai\field\scripts\audit-replay-export-size.js
```
