# PlanAI Field — Terminology (vs PIGO)

PlanAI Field and **PIGO** are independent products with different domain models.

| PIGO (Journey-centric) | PlanAI Field (Project-centric) |
|------------------------|--------------------------------|
| Journey | **Saha Çalışması** / **Field Project** / **Project** |
| Trip / Travel | **Inspection** / **Field work session** |
| Story | **Report** / **Inspection playback** |
| Replay | **Spatial inspection playback** / **Track playback** (GPS scrub) |

## Use in PlanAI Field

**Always use:**
- Saha Çalışması (TR UI)
- Project / Field Project (EN UI & code identifiers)
- Inspection
- Field Data
- Reports
- Inspection playback (interactive HTML reports, cinematic export)

**Never use in Field UI, storage keys, user-facing docs, or new code:**
- Journey, Trip, Travel, Story, Replay, Gezi, Yolculuk

## Storage

- IndexedDB store: `projects` (not `journeys`)
- Snapshot `version: 3` — `metadata`, `stats`, `archived` on each project
- Legacy names in old snapshots are migrated at read time via `PROJECT_NAME_PREFIX_RE`

## Modules

- Start hub: `#field-start-hub-overlay` (mission screen before map)
- Project hub: `#project-overlay` (Saha Çalışmaları list)
- `js/replay/*` — legacy folder name; globals alias `FieldSafeInspectionPlayback`, etc. New code should prefer inspection/playback naming.

## SaaS (reserved)

Future sync fields: `cloudSync`, `teams`, `sharedProjects` — scoped per **project**, not journey.

## Enforcement

```powershell
node D:\planai\field\scripts\enforce-field-terminology.mjs
```

Run after large i18n or hub changes; review `js/app.js` grep for `journey|replay|gezi|yolculuk` before release.
