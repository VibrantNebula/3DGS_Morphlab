# Morph Lab

Morph Lab is an XR-first Gaussian Splat scene viewer built around Spark 2.0,
React Three Fiber, `@react-three/xr`, and a long-term path toward scene
alignment, transitions, and 3DGS-aware visual effects.

## Working Thread

The app title and headset panel version are driven from `VITE_APP_VERSION`.
Git tags and commits remain the durable source for preserved release checkpoints.
`v0.2.0` is preserved at tag `v0.2.0` as the first "scale roughly working" baseline.
`v0.4.0` is now the active working line for a clean one-scene-at-a-time loader.

## Current Implemented Baseline

- View a configured Gaussian Splat environment in a browser and immersive XR.
- Load one reality scene at a time from a five-scene deck.
- Track current, previous, and target reality in the spatial menu.
- Update load status, file size, and splat count after each scene load.
- Use a collapsible Performance Diagnostics panel for FPS, renderer counters,
  scene node counts, XR state, JS heap, scene load timing, pixel ratio, and LoD settings.
- Show an XR-only lightweight FPS overlay during immersive sessions.
- Use desktop keyboard movement for browser performance testing: `W`/`A`/`S`/`D`
  move horizontally, `Q`/`E` move down/up, `Shift` moves faster, and left
  mouse drag looks around.
- Use Scene Anchor Offset to reposition the loaded splat without reloading:
  each reality keeps its own X/Y/Z/yaw/pitch/roll anchor, and `Set home anchor`
  rebases the current camera pose as that reality's origin. `Reset viewpoint / HMD`
  returns the desktop camera or XR rig to that saved origin.
- Use 15 degree comfort snap turns from the right controller thumbstick in XR.
- Use right thumbstick up/down for continuous scene-scale adjustment in XR.
- Use right controller `A`/`B` to target previous/next scenes.
- Use a reusable spatial menu built from `XRPanel`, `XRButton`, `XRSelect`, and `XRMenu`.
- Press left controller `Y` to show or dismiss the spatial XR menu.
- Point a controller ray at a scene row and press trigger to activate it.
- Use an HTTPS tunnel workflow for Quest 3 testing from a laptop-hosted dev server.
- Establish production-grade project structure, documentation, typing, and tests.

## Architecture Summary

- `src/config`: environment and runtime configuration.
- `src/types`: durable data contracts.
- `src/services`: scene catalog loading and reusable control math.
- `src/rendering`: Spark scene bridge and XR locomotion/origin control.
- `src/ui/xr`: reusable spatial menu primitives plus `useXRMenu`.
- `public/config`: editable scene catalogs.
- `tests`: unit coverage for validation and config behavior.
- `docs`: onboarding, architecture, and scripts.

See [docs/architecture.md](./docs/architecture.md) for the full design.

## Setup

1. Install Node.js 20+.
2. Copy `.env.example` to `.env`.
3. Install dependencies with `npm install`.
4. Run `npm run dev`.
5. Open the local URL shown by Vite.

Spark is pinned to upstream GitHub release `v2.0.0` so the app tracks the preview
feature set that introduces streaming `.rad` scenes and Spark 2.0 LoD behavior.

## Quest 3 + ngrok

Quest Browser needs a secure origin for WebXR. Start Morph Lab locally:

```bash
npm run dev
```

Expose the configured dev server port:

```bash
ngrok http 5173
```

Open the printed HTTPS URL in Quest Browser. If Vite rejects the tunnel host,
set `VITE_ALLOWED_HOSTS` in `.env` to the ngrok hostname and restart the dev server.

Use `VITE_HMD_TEST_ITEMS` to define the short checklist shown inside the spatial
menu. Separate items with `|` so each working version can state what changed and
what to verify in VR.

## Scene Catalog

Edit `public/config/scenes.json`. Each scene declares:

- `sourceUrl`
- file `format`
- whether Spark should use `paged` and `lod`
- a world transform
- an initial camera pose

Use `public/config/scenes.example.json` as the contributor-facing template.

For the current development workflow:

- Use local files under `public/assets/scenes` when iterating on known test scenes.
- Use remote URLs when scenes should be shared without committing larger assets.
- Keep the five-scene deck in catalog order for wraparound previous/next controls.

## Scripts

- `npm run dev`: Vite development server.
- `npm run build`: strict TypeScript validation plus production build.
- `npm run preview`: serve the production build locally.
- `npm run typecheck`: TypeScript only.
- `npm run test`: unit tests.
- `npm run lint`: Biome checks.

## Validation Strategy

- Config parsing fails loudly on malformed catalogs.
- Scene IDs must be unique.
- Unsupported splat formats are rejected early.
- Runtime surfaces scene-load and init failures in UI state.
- Performance diagnostics are app-level development approximations, not a GPU profiler.
- Unit tests cover env parsing and catalog validation.

## Quest TODO

- Desktop: verify Live FPS turns green at or above 72 FPS and red below 72 FPS.
- Desktop: verify `W`/`A`/`S`/`D` and `Q`/`E` movement changes Controls Update while diagnostics stay readable.
- Desktop: verify LoD Requested does not blank non-LoD PLY scenes; LoD Active should remain `No` for the current deck.
- Verify the XR-only FPS overlay is readable and not distracting in Quest Browser.
- Compare desktop and Quest values for FPS, draw calls, canvas resolution, and XR buffer scale.
- Confirm right controller `A`/`B` still load previous/next scenes in XR.
- Confirm diagnostics stay cheap while moving, scaling, and switching large splat scenes.

## Roadmap

1. Scene library with multiple calibrated environments.
2. Alignment workspace for scale, origin, and transform persistence.
3. Transition engine for splat displacement and shader effects.
4. 3DGS-aware spatial distortions such as spirals and kaleidoscopic transforms.
5. Headset-specific quality profiles.

## Contributor Docs

- [Setup](./docs/setup.md)
- [Architecture](./docs/architecture.md)
- [Quest 3 Controller Layout](./docs/controller-layout.md)
- [Scripts](./docs/scripts.md)
- [Contributing](./CONTRIBUTING.md)
