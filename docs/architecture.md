# Architecture

## Runtime Invariants

- Targets: mobile touch and desktop web first; XR retained in code for a later release.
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
                         |-> mobile/desktop/XR UI

device adapter -> semantic InputRouter intent -> platform locomotion/commands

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
| `morphEffects` | source/target blend configuration, Fractal Reveals, and Morph Effect modifiers | catalog ownership |
| `fractal` | renderer-neutral shader ids, field contracts, parameter ranges, and CPU references | Spark mutation, UI state |
| `performance` | sampling and isolated snapshots | root render cadence |
| `audio` | permissioned capture, FFT analysis, smoothed frame data | rendering, scene navigation |
| `input` | semantic commands, normalized motion intent, device adapters | scene/render ownership |
| `ui/desktop`, `ui/mobile`, `ui/xr` | display and command dispatch | business/render logic |
| `demo` | removable preset orchestration | core scene semantics |

## State Strategy

- Low-frequency product state: React hooks in the owning subsystem.
- Frame-frequency animation: mutable refs exposed through `getSettings()`.
- Throttled live UI: `ExternalSnapshotStore` + `useSyncExternalStore`.
- Audio analysis: mutable preallocated frame at render cadence; UI snapshot throttled to 10 Hz.
- Async readiness: `SceneReadinessCoordinator`; timeout/failure rejects explicitly.
- Demo runs: cancellable `useDemoPresetRunner`; stale async work must not mutate a newer run.

Do not lift timeline progress, FPS samples, or hand-tracking frames into `MorphLabApp`. That rerenders the Canvas subtree and can damage Quest frame pacing.

## Input Contract

- UI and device code dispatch product intent; it does not move Three objects directly.
- `InputRouter` owns normalized motion and semantic commands such as scene navigation and reset.
- Desktop publishes keyboard/mouse input; mobile publishes virtual-stick/touch input.
- Non-XR camera locomotion consumes either desktop or touch intent.
- XR command bindings use the same router; XR flight remains controller-ray-relative inside the XR rig.
- Add new platforms by writing an adapter, not by duplicating scene/effect workflows.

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

- Desktop/mobile v1 target: stable interactive frame pacing on representative WebGL browsers.
- Keep `useFrame` allocation-free and avoid React state writes per frame.
- Call splat `update()`/dirty only while an effect changes data.
- Keep one base world; two worlds are permitted only for an active morph.
- Prefer shader/splat modifier math over CPU object animation.
- Treat splat density, stereo fill rate, and Spark sorting as primary GPU costs.
- Keep diagnostics throttled and UI draw calls modest.
- Keep audio analysis at one 1024-point FFT and 16 GPU spectrum uniforms; never allocate per frame.

## First Files To Read

1. `src/app/MorphLabApp.tsx`
2. `src/input/InputRouter.ts`
3. `src/rendering/SparkScene.tsx`
4. `src/rendering/MorphScene.tsx`
5. `src/services/sceneAssetSelection.ts`
6. `src/splatEffects/useSplatEffects.ts`
7. `src/morphEffects/useMorphEffects.ts`
8. `docs/integration.md`
9. `docs/fractal-effects.md`
10. `docs/porting-fractal-effects-to-3dgs.md`
