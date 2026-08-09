# Integration Guide

Use this guide when adapting Morph Lab rendering or effects to another React Three Fiber project.

## Minimum Stack

- React 19
- TypeScript strict mode
- Three.js + React Three Fiber
- Spark 2
- `@react-three/xr` only when XR is required

Keep dependency versions aligned with `package.json`; Spark preview APIs may change.

## Choose What To Reuse

### Scene loading only

Reuse:

- `src/types/scene.ts`
- `src/services/sceneCatalogService.ts`
- `src/services/sceneAssetSelection.ts`
- `src/rendering/useSparkRenderer.ts`
- `src/rendering/splatMeshLifecycle.ts`
- the loading/disposal pattern in `src/rendering/SparkScene.tsx`

Provide your own catalog, UI, and alignment state.

### Displacement effects

Also reuse:

- `src/splatEffects/splatEffectTypes.ts`
- `src/splatEffects/splatEffectDefaults.ts`
- `src/splatEffects/useSplatEffects.ts`
- the relevant modifier functions from `src/splatEffects/twistSplatModifier.ts`

Preserve the split between React configuration and frame-local settings. Mount one timeline driver and one modifier owner.

### Morph transitions

Also reuse:

- `src/morphEffects/*`
- `src/rendering/MorphScene.tsx`
- `src/rendering/SceneReadinessCoordinator.ts`

Morphing requires two simultaneously loaded splat trees. Use low-resolution morph assets and dispose/promote deterministically at completion.

### Audio reactivity

Also reuse:

- `src/audio/*`
- `src/rendering/AudioAnalysisDriver.tsx`
- the audio field in `src/splatEffects/twistSplatModifier.ts`

Mount one analysis driver inside the R3F canvas. Keep capture permission calls in direct user actions.
The engine deliberately does not connect its source to an audio destination. If your renderer exposes a
fragment hook, a true `discard` gate can replace Morph Lab's per-splat alpha gate; do not claim GPU
culling from alpha alone.

## Scene Contract

Each `SceneDefinition` needs:

- stable unique `id`
- human-readable `label`
- valid primary source URL and format
- transform/camera defaults
- optional LR, HR, RAD, collider, pano, prompt, and morph URLs

Validate catalogs through `sceneCatalogService`; do not pass unchecked JSON into rendering code.

## Integration Rules

- Keep Three/Spark mutation inside R3F rendering components.
- Keep UI components declarative: read values, dispatch commands.
- Dispose replaced splat trees exactly once.
- Ignore stale async load callbacks after a source changes or component unmounts.
- Avoid allocations and React state writes in `useFrame`.
- Do not dirty static splats.
- Do not copy `MorphLabApp` wholesale unless adopting the entire product shell.

## Validation Checklist

1. Load, switch, and unload scenes repeatedly; mounted splat count returns to one.
2. Trigger a rapid scene switch; stale callbacks do not overwrite current state.
3. Start/cancel/complete a morph; source and target dispose correctly.
4. Run idle with all effects disabled; no splat updates occur.
5. Run one effect; animation continues without camera movement.
6. Test desktop and Quest XR separately.
7. Verify 72 FPS target using on-device diagnostics.
8. Run `typecheck`, `lint`, `test`, and `build`.
9. Start/stop microphone and system capture repeatedly; permissions, cancellation, and ended shares fail visibly.

## Asset Distribution

Morph Lab's checked-in sample assets are large and may carry third-party terms. For a reusable package:

1. Publish source code separately from scene data.
2. Host assets on immutable object storage with CORS and byte-range support.
3. Ship a small example catalog using assets you can redistribute.
4. Keep local and hosted catalog profiles explicit.
