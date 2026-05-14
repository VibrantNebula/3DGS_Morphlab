# Architecture

## Invariants

- XR-first; desktop = debug parity.
- One active `SplatMesh`; dispose previous on scene change.
- `SparkScene` owns Spark lifecycle.
- `XROrigin` = player rig.
- Anchor = splat offset + saved viewpoint XYZ/yaw; never restore HMD pitch/roll.
- Perf = cheap app approximations + `renderer.info`; not GPU profiler.

## Modules

- `app`: compose env/catalog/menu/render/ui.
- `config`: env normalization.
- `types`: stable contracts.
- `services`: validation/fetch/control math.
- `rendering`: Spark, desktop rig, XR rig.
- `sceneAnchor`: state/math/probe.
- `performance`: counters/FPS/XR overlay.
- `ui/desktop`: HUD.
- `ui/xr`: `XRPanel/Button/Menu/MenuPages/useXRMenu`.
- `public/config`: scene deck.

## Flow

- `env -> useSceneCatalog -> useXRMenu -> activeScene -> SparkScene`
- `sceneAnchor -> SparkScene(anchorOffset)`
- `sceneAnchor -> SceneAnchorProbe(save desktop view)`
- `sceneAnchor -> XRLocomotionRig(restore XROrigin)`
- `PerformanceMonitor -> diagnostics -> HUD/XR menu/FPS overlay`

## Boundaries

- UI: render + dispatch.
- Services/math: no JSX; no Three scene mutation.
- Rendering: Three/Spark/XR side effects.
- Config: normalize once.
