# Morph Lab

Desktop and mobile web Gaussian Splat reality lab.

Morph Lab loads immersive World Labs / Spark splat scenes, aligns them in a shared playspace, and combines displacement effects, Fractal Reveals, Morph Effects, and cinematic camera paths. The v1 release target is desktop and mobile web; XR code is retained for a later release but is not a v1-facing entry point.

## Quick Start

```bash
git clone https://github.com/VibrantNebula/3DGS_Morphlab.git
cd 3DGS_Morphlab
cp .env.example .env
npm install
npm run dev
```

Open the Vite URL shown in the terminal. Desktop controls:

- `W/A/S/D`: move
- `Q/E`: vertical move
- `Shift`: faster move
- left mouse drag: look around

## Mobile

Open the same URL in a modern touch browser. No install is required.

- Left stick: move forward, backward, and strafe.
- Right stick: look around.
- Up/down buttons: rise and lower.
- `Menu`: scene selection, displacement, morphs, demos, and quality.
- `Balanced`: LR splat at `0.75x` render scale; default on touch devices.
- `Quality`: adaptive RAD LoD when available at `1.0x` render scale.

Portrait `9:16` and landscape `16:9` are supported. Precise scene-alignment authoring, cinematic video export, webcam tracking, and audio capture remain desktop tools; saved alignments and their rendered results still apply on mobile.

## Deploy

```bash
npm run build:vercel
npx vercel deploy --prod
```

Production Vercel currently serves active scenes as LR `.spz` files from Vercel Blob for stability. Local development uses the RAD catalog in `public/config/scenes.json` for LoD experimentation. These catalogs are intentionally separate deployment profiles.

## What Works

- One base splat scene in normal viewing; morph mode temporarily owns a source and target scene.
- Dedicated mobile HUD and desktop HUD backed by shared runtime state.
- Scene deck with Previous / Next / Reality Selector.
- Per-scene alignment offsets and saved anchor viewpoints.
- Rendering diagnostics and optional FPS overlay.
- Parameterized displacement effects.
- Microphone and browser-supported system-audio analysis with splat-space cymatics, pulse,
  frequency-gate, and bass-melt modes.
- Fractal Reveals: zero-to-one cinematic/fractal reveals from black into a target scene.
- Morph Effects: volumetric/spatial scene transformations.
- Cinematic Camera editor: editable XYZ/yaw/pitch/roll/FOV keyframes, timeline scrubbing, per-segment ramps, overview path view, composition guides, preview, JSON paths, and ZIP video export.

## Important Caveats

- This is creative web software. Review browser compatibility, asset licensing, and performance before redistribution.
- RAD is disabled in public deploys. Do not switch production back to RAD until every `.rad` manifest and `.radc` chunk is uploaded and verified.
- World Labs scene assets may be large and may have separate license/usage terms. Confirm rights before redistribution.
- This checkout currently contains about 1 GB of tracked scene assets. Treat external asset hosting and license review as prerequisites before distributing a lightweight source-only package.
- Vite bundle size warnings are known and should be addressed before a broader public release.
- XR is deferred from v1. Do not surface Launch XR in product UI or public setup docs.

## Cinematic Camera

Open `Cinematic Camera` in the desktop HUD, then choose `Open Cinematic Editor`. The lower dock is the live editor: click a track diamond to edit a keyframe; click a ramp curve between diamonds to choose the interpolation; click or drag the playhead to scrub. `Preview From Playhead` uses the same high-quality scene preparation as export.

## Audio Reactivity

Open `Audio Reactivity`, then choose `Use Microphone` or `Capture System Audio`. Capture requires
`localhost` or HTTPS and an explicit browser permission. System-audio capture depends on the browser,
operating system, and selected share target; microphone input is the reliable Quest path.

Audio is analyzed locally with Web Audio and is never uploaded or connected to an output node. The
render loop receives a fixed 16-bin spectrum and bass/mid/treble/full levels without per-frame React
updates. `Frequency Gate` changes per-splat alpha; it is a visual cull, not a guaranteed reduction in
Spark sorting or GPU work because Spark does not expose a fragment-shader discard hook here. Audio
displacement preserves scene color by default; use `Color Tint` only when audio-driven palette color
is intentional.

## Project Layout

- `src/app`: application shell
- `src/config`: environment normalization
- `src/types`: shared contracts
- `src/services`: catalog loading, validation, control math
- `src/rendering`: Three, Spark, XR rigs, scene lifecycle
- `src/sceneAnchor`: scene alignment state and math
- `src/performance`: diagnostics and FPS overlays
- `src/audio`: audio capture, FFT analysis, smoothing, and frame-safe state
- `src/input`: semantic commands plus desktop and touch input adapters
- `src/splatEffects`: displacement effects
- `src/morphEffects`: morph/reveal effects
- `src/fractal`: renderer-neutral effect registries, parameter contracts, and CPU reference math
- `src/ui/desktop`: browser HUD
- `src/ui/mobile`: touch HUD and virtual controls
- `src/ui/xr`: spatial XR menu
- `src/demo`: removable demo presets
- `public/config`: local and Vercel scene catalogs
- `public/assets/world-labs-scenes`: local development assets
- `docs`: architecture, setup, controls, handoff notes
- `tests`: focused unit tests

## Validation

Run before sharing a checkpoint:

```bash
npm run typecheck
npm run lint
npm run test
npm run build
```

For Vercel parity:

```bash
npm run build:vercel
```

## Handoff Docs

- [Hackathon handoff](./docs/hackathon-handoff.md)
- [Setup](./docs/setup.md)
- [Architecture](./docs/architecture.md)
- [Fractal Effects and Reveals](./docs/fractal-effects.md)
- [Porting Fractal Effects to a 3DGS Renderer](./docs/porting-fractal-effects-to-3dgs.md)
- [Release Readiness](./docs/release-readiness.md)
- [Integration guide](./docs/integration.md)
- [v0.6 audit](./docs/audit-v0.6.md)
- [Scripts](./docs/scripts.md)
- [Quest controls](./docs/controller-layout.md)
- [Contributing](./CONTRIBUTING.md)
