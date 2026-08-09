# Morph Lab

WebXR Gaussian Splat reality lab for Quest 3 and desktop browsers.

Morph Lab loads immersive World Labs / Spark splat scenes, aligns them in a shared playspace, and experiments with stereo-safe displacement and morph effects. The `v0.6.0` line focuses on runtime reliability, Quest frame stability, and reusable integration boundaries.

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

## Quest 3

Quest WebXR requires HTTPS. The current shared build is deployed at:

[https://morph-lab.vercel.app](https://morph-lab.vercel.app)

For your own Vercel deploy:

```bash
npm run build:vercel
npx vercel deploy --prod
```

Production Vercel currently serves active scenes as LR `.spz` files from Vercel Blob for stability. Local development uses the RAD catalog in `public/config/scenes.json` for LoD experimentation. These catalogs are intentionally separate deployment profiles.

## What Works

- One base splat scene in normal viewing; morph mode temporarily owns a source and target scene.
- Desktop HUD and Quest XR spatial menu.
- Scene deck with Previous / Next / Reality Selector.
- Per-scene alignment offsets and saved anchor viewpoints.
- Rendering diagnostics and optional FPS overlay.
- Experimental displacement effects.
- Microphone and browser-supported system-audio analysis with splat-space cymatics, pulse,
  frequency-gate, and bass-melt modes.
- Experimental morph effects and demo presets.
- Cinematic Camera editor: editable XYZ/PTZ/FOV/roll keyframes, timeline scrubbing, per-segment ramps, composition guides, preview, JSON paths, and ZIP video export.
- Quest controls:
  - left stick Y: fly along left-controller ray
  - left stick X: snap turn
  - left `Y`: toggle XR menu
  - right stick Y: scene scale
  - right `A/B`: previous / next reality

## Important Caveats

- This is prototype art software. Expect rough edges.
- RAD is still experimental in public deploys. Do not switch production back to RAD until every `.rad` manifest and `.radc` chunk is uploaded and verified.
- World Labs scene assets may be large and may have separate license/usage terms. Confirm rights before redistribution.
- This checkout currently contains about 1 GB of tracked scene assets. Treat external asset hosting and license review as prerequisites before distributing a lightweight source-only package.
- Vite bundle size warnings are known and should be addressed before a broader public release.

## Cinematic Camera

Open `Cinematic Camera` in the desktop HUD, then choose `Open Cinematic Editor`. The lower dock is the live editor: click a track diamond to edit a keyframe; click a ramp curve between diamonds to choose the interpolation; click or drag the playhead to scrub. `Preview From Playhead` uses the same high-quality scene preparation as export.

## Audio Reactivity

Open `Audio Reactivity`, then choose `Use Microphone` or `Capture System Audio`. Capture requires
`localhost` or HTTPS and an explicit browser permission. System-audio capture depends on the browser,
operating system, and selected share target; microphone input is the reliable Quest path.

Audio is analyzed locally with Web Audio and is never uploaded or connected to an output node. The
render loop receives a fixed 16-bin spectrum and bass/mid/treble/full levels without per-frame React
updates. `Frequency Gate` changes per-splat alpha; it is a visual cull, not a guaranteed reduction in
Spark sorting or GPU work because Spark does not expose a fragment-shader discard hook here.

## Project Layout

- `src/app`: application shell
- `src/config`: environment normalization
- `src/types`: shared contracts
- `src/services`: catalog loading, validation, control math
- `src/rendering`: Three, Spark, XR rigs, scene lifecycle
- `src/sceneAnchor`: scene alignment state and math
- `src/performance`: diagnostics and FPS overlays
- `src/audio`: audio capture, FFT analysis, smoothing, and frame-safe state
- `src/splatEffects`: displacement effects
- `src/morphEffects`: morph/reveal effects
- `src/ui/desktop`: browser HUD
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
- [Integration guide](./docs/integration.md)
- [v0.6 audit](./docs/audit-v0.6.md)
- [Scripts](./docs/scripts.md)
- [Quest controls](./docs/controller-layout.md)
- [Contributing](./CONTRIBUTING.md)
