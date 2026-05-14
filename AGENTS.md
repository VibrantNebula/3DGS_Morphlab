# AGENTS.md

- Mode: surgical edits; minimal reads; concise status/final.
- Refactor: warn/scope if broad; preserve user changes; no destructive git.
- Stack: TS strict, React, R3F, `@react-three/xr`, WebXR, Spark2, Three, Vite.
- Target: Quest 3 + desktop; XR-first; no DOM overlay menus in XR.
- Rendering: 1 active splat scene; low draw calls; `MeshBasicMaterial`/cheap shaders; avoid blur/refraction/transmission/postFX.
- Perf: Quest target 72 FPS; diagnostics cheap; asset density likely bottleneck; LoD user-controlled only.
- Structure: `app/ config/ types/ services/ rendering/ sceneAnchor/ performance/ ui/{desktop,xr}/ tests/`.
- Boundaries: UI renders/dispatches; services validate/fetch/math; rendering owns Three/Spark/XROrigin; config normalizes env.
- XR UI: `XRPanel`, `XRButton`, `XRMenu`, `XRMenuPages`, `useXRMenu`; controller rays + desktop pointer.
- XR controls: left stick flies along left-controller ray; left `Y` menu; right stick X snap-turn; right stick Y scale; right `A/B` prev/next.
- Anchor: per-scene manual offset + saved viewpoint XYZ/yaw only; no HMD pitch/roll restore.
- Code: semantic names; files ≲300 LOC; no hidden state/magic constants; avoid `any`.
- Validate before checkpoint: `typecheck`, `lint`, `test`, `build`.
- Footer every reply: `[T: ~4k | LOW]`, `[T: ~18k | MED]`, or `[T: ~60k | HIGH]`.
