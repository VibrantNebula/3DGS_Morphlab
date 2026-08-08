# v0.6 Engineering Audit

Audit baseline: `v0.5.91`. Refactor branch: `v0.6.0/audit-refactor`.

## Completed

### P0 Runtime and frame stability

- Replaced rolling FPS array churn with a fixed circular buffer.
- Removed recurring Three.js object allocations from XR/desktop frame loops.
- Stopped static effects from dirtying/updating splats.
- Removed duplicate 10 Hz effect updates while frame drivers are active.
- Moved live effect/FPS snapshots out of the app root to prevent Canvas-wide rerenders.
- Added generation-safe load callbacks and idempotent splat disposal.
- Added explicit scene readiness timeout/failure handling.

### P1 Architecture

- Consolidated Spark renderer setup, anchor groups, metrics, and splat lifecycle helpers.
- Decoupled morph asset topology from unrelated performance settings.
- Extracted effect exclusivity and cancellable demo workflows from `MorphLabApp`.
- Corrected diagnostics asset-mode reporting.
- Added focused tests for lifecycle, selection, state stores, and controllers.

## Remaining Priorities

### P0 Open-source packaging

`public/assets` is about 1 GB and contains hundreds of tracked scene files. Before a lightweight public SDK/package:

- verify every asset's redistribution terms;
- migrate sample worlds to external immutable storage;
- keep one small redistributable example asset;
- remove migrated binaries from Git history, not only the latest commit.

This audit intentionally did not delete or rewrite asset history because that would change local behavior and require coordinated hosting.

### P1 Bundle and startup

- The production JS bundle is about 6.6 MB minified; Spark is the dominant source.
- Route-level splitting can defer optional desktop editors, but cannot materially shrink Spark itself.
- Evaluate Spark package modularization before adding fragile manual chunk rules.

### P1 Cinematic determinism

- Camera preview/export performs explicit renders while R3F also owns the render loop.
- Export pacing is browser/RAF constrained rather than an offline fixed-step renderer.
- Isolate cinematic rendering behind one render owner before promising deterministic frame-perfect output.

### P2 File size and effect catalog

- Several effect/UI modules exceed 700-1200 lines.
- Split only by stable effect family or panel section; avoid mechanical fragmentation.
- Move effect metadata/defaults into data-driven registries before further catalog expansion.

## Performance Interpretation

Likely Quest bottlenecks, in order:

1. active splat count and Spark sorting;
2. stereo fill rate and XR framebuffer scale;
3. simultaneous source/target splats during morphs;
4. CPU splat modifiers while animated;
5. XR UI geometry/text when large menus are open.

Low-impact items: throttled diagnostics traversal, small React HUD updates, and catalog parsing after startup.

## Compatibility

- Public component and state interfaces were preserved.
- No intended controller, scene-selection, alignment, morph, or effect behavior changes.
- Local RAD and hosted LR SPZ profiles remain separate.
