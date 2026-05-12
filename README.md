# Morph Lab v0.2

Morph Lab is an XR-first Gaussian Splat scene viewer built around Spark 2.0,
Three.js, WebXR, and a long-term path toward scene alignment, transitions, and
3DGS-aware visual effects.

## v0.2 Working Thread

`v0.1.0` is preserved as the first Git checkpoint and XR viewer baseline.
`v0.2.0` is the active working line for multi-scene loading, alignment tooling,
and the first transition/effects architecture.

## Current Implemented Baseline

- View a configured Gaussian Splat environment in a browser and immersive XR.
- Load scenes from a validated JSON catalog.
- Use 15 degree comfort snap turns from the right controller thumbstick in XR.
- Use an HTTPS tunnel workflow for Quest 3 testing from a laptop-hosted dev server.
- Establish production-grade project structure, documentation, typing, and tests.

## Architecture Summary

- `src/config`: environment and runtime configuration.
- `src/types`: durable data contracts.
- `src/services`: scene catalog loading, XR capability detection, runtime orchestration.
- `src/rendering`: Three.js and Spark renderer setup.
- `src/ui`: focused DOM controls only.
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

Use `VITE_HMD_TEST_ITEMS` to define the short checklist shown in the headset-facing
control panel. Separate items with `|` so each working version can state what
changed and what to verify in VR.

## Scene Catalog

Edit `public/config/scenes.json`. Each scene declares:

- `sourceUrl`
- file `format`
- whether Spark should use `paged` and `lod`
- a world transform
- an initial camera pose

Use `public/config/scenes.example.json` as the contributor-facing template.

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
- Unit tests cover env parsing and catalog validation.

## Roadmap

1. Scene library with multiple calibrated environments.
2. Alignment workspace for scale, origin, and transform persistence.
3. Transition engine for splat displacement and shader effects.
4. 3DGS-aware spatial distortions such as spirals and kaleidoscopic transforms.
5. Performance telemetry and headset-specific quality profiles.

## Contributor Docs

- [Setup](./docs/setup.md)
- [Architecture](./docs/architecture.md)
- [Scripts](./docs/scripts.md)
- [Contributing](./CONTRIBUTING.md)
