# Architecture

## Runtime Invariants

- Targets: Quest 3 WebXR and desktop browser.
- XR UI is spatial Three.js content; no DOM overlay inside XR.
- Normal mode owns one base `SplatMesh` tree.
- Morph mode temporarily owns source + target splat trees; completion promotes the target.
- Rendering components own Three/Spark mutation and disposal.
- React state stores user configuration; frame-rate values live in refs/external snapshot stores.
- Scene alignment moves the scene around the player rig. Saved viewpoint restores XYZ/yaw only.
- Diagnostics are throttled approximations plus `renderer.info`, not a GPU profiler.

## Runtime Flow

```text
env -> scene catalog -> MorphLabApp coordinator
                         |-> base SparkScene
                         |-> optional MorphScene(source + target)
                         |-> desktop/XR UI

scene selection -> asset policy -> Spark renderer -> SplatMesh lifecycle
alignment state -> stable anchor Group -> splat content
effect config -> frame-local modifier state -> splat update/dirty
audio stream -> Web Audio FFT -> mutable 16-bin frame -> splat modifier uniforms
diagnostic samples -> external snapshot store -> diagnostics UI only
```

## Ownership Boundaries

| Area | Owns | Must not own |
| --- | --- | --- |
| `app` | composition, workflows, error routing | per-frame math, Spark internals |
| `config` | normalized environment/defaults | rendering side effects |
| `services` | validation, selection, pure controllers | JSX, scene mutation |
| `rendering` | Three/Spark objects, frame callbacks, disposal | product UI state |
| `sceneAnchor` | per-scene alignment and viewpoint math | asset loading |
| `splatEffects` | displacement configuration and modifiers | scene navigation |
| `morphEffects` | source/target blend configuration and modifiers | catalog ownership |
| `performance` | sampling and isolated snapshots | root render cadence |
| `audio` | permissioned capture, FFT analysis, smoothed frame data | rendering, scene navigation |
| `ui/desktop`, `ui/xr` | display and command dispatch | business/render logic |
| `demo` | removable preset orchestration | core scene semantics |

## State Strategy

- Low-frequency product state: React hooks in the owning subsystem.
- Frame-frequency animation: mutable refs exposed through `getSettings()`.
- Throttled live UI: `ExternalSnapshotStore` + `useSyncExternalStore`.
- Audio analysis: mutable preallocated frame at render cadence; UI snapshot throttled to 10 Hz.
- Async readiness: `SceneReadinessCoordinator`; timeout/failure rejects explicitly.
- Demo runs: cancellable `useDemoPresetRunner`; stale async work must not mutate a newer run.

Do not lift timeline progress, FPS samples, or hand-tracking frames into `MorphLabApp`. That rerenders the Canvas subtree and can damage Quest frame pacing.

## Splat Lifecycle

- `useSparkRenderer` applies shared Spark renderer configuration.
- `useSceneAnchorGroup` returns a stable transform group.
- `splatMeshLifecycle` centralizes dirtying and idempotent disposal.
- `splatAssetMetrics` reads SPZ/PLY/RAD metrics without coupling UI to Spark internals.
- Load callbacks are generation-scoped; stale completion/errors are ignored.
- `MorphScene` depends only on settings that change its asset topology. Unrelated diagnostics changes must not reload scenes.

## Asset Policy

- Local catalog: RAD LoD assets for development.
- Hosted catalog: remote LR SPZ assets for predictable Vercel/Quest delivery.
- Morph assets: complete low-resolution SPZ files to avoid loading two HR worlds.
- Never assume every catalog URL uses the same format.
- Never upload scene assets during a frontend-only deploy.

## Performance Contract

- Quest target: 72 FPS.
- Keep `useFrame` allocation-free and avoid React state writes per frame.
- Call splat `update()`/dirty only while an effect changes data.
- Keep one base world; two worlds are permitted only for an active morph.
- Prefer shader/splat modifier math over CPU object animation.
- Treat splat density, stereo fill rate, and Spark sorting as primary GPU costs.
- Keep diagnostics throttled and UI draw calls modest.
- Keep audio analysis at one 1024-point FFT and 16 GPU spectrum uniforms; never allocate per frame.

## First Files To Read

1. `src/app/MorphLabApp.tsx`
2. `src/rendering/SparkScene.tsx`
3. `src/rendering/MorphScene.tsx`
4. `src/services/sceneAssetSelection.ts`
5. `src/splatEffects/useSplatEffects.ts`
6. `src/morphEffects/useMorphEffects.ts`
7. `src/sceneAnchor/useSceneAnchor.ts`
8. `docs/integration.md`
