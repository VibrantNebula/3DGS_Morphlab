# AGENTS.md

- Workstyle: surgical edits; minimal traversal/reads; concise replies.
- Broad refactor/arch: warn + scope.
- Reuse architecture; no parallel UI/runtime systems.
- Stack: TS strict, React, R3F, `@react-three/xr`, WebXR, Spark2, Three.
- XR first: Quest 3 perf/readability; immersive spatial UI > DOM overlays.
- Rendering: low draws; `MeshBasicMaterial`/cheap shaders; GPU/shaders > CPU animation; no blur/refraction/transmission/post FX.
- Structure: `app/`, `config/`, `types/`, `services/`, `rendering/`, `ui/xr/`.
- UI: `XRPanel/Button/Select/Menu`, `useXRMenu`; controller rays + desktop pointer.
- Controls: left `Y` menu; right X snap turn; right Y scale; left trigger/grip up/down.
- Code: semantic names; files ≲300 LOC; no hidden state/magic constants; no `any` except documented edge.
- Validate: `typecheck`, `test`, `lint`, `build` before checkpoint.
- Footer/reply: `[T: ~4k | LOW]`, `[T: ~18k | MED]`, or `[T: ~60k | HIGH]`.
