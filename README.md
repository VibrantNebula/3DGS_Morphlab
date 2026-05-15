# Morph Lab

Quest 3 + desktop WebXR Gaussian Splat viewer. Stack: Spark 2.0, React Three Fiber, `@react-three/xr`, Three, TS, Vite.

## State

- Line: `v0.5.x`; checkpoints = commits + tags.
- Anchor tag: `anchor-working-good-enough` at `v0.5.3`.
- Runtime title/version: `VITE_APP_VERSION`.

## Current

- 1 active splat scene; 5-scene catalog: `public/config/scenes.json`.
- Browser HUD + compact XR spatial menu.
- XR menu: prev/next, perf, anchor, exit VR.
- Perf: FPS, frame/render, draw, primitives, mounted splats, textures/geoms, pixel, canvas, LoD, load.
- XR move: left stick flies along left-controller ray; right stick snap-turn/scale; right `A/B` prev/next.
- Anchor: per-scene manual offset + saved viewpoint XYZ/yaw.
- Desktop test: `W/A/S/D`, `Q/E`, `Shift`, left mouse drag.

## Start

```bash
cd /Users/navi/Documents/Spark2Preview/morph-lab
cp .env.example .env
npm install
npm run dev
```

Quest WebXR needs HTTPS:

```bash
cloudflared tunnel --url http://localhost:5173
# or
ngrok http 5173
```

If Vite blocks host: set `VITE_ALLOWED_HOSTS`, restart.

Vercel Quest testing:

```bash
npm run catalog:vercel-lr
npm run build:vercel
vercel
```

Vercel profile ships LR `.spz` assets only; full HR/pano/collider assets stay local until moved to asset storage.

## Env

- `VITE_APP_NAME`
- `VITE_APP_VERSION`
- `VITE_SCENE_CATALOG_URL`
- `VITE_DEV_SERVER_PORT`
- `VITE_ALLOWED_HOSTS`
- `VITE_DEFAULT_SCENE_ID`
- `VITE_HMD_TEST_ITEMS` pipe-separated

## Scripts

- `dev`, `build`, `build:vercel`, `catalog:vercel-lr`, `preview`, `typecheck`, `lint`, `lint:fix`, `test`

## Layout

- `app`: shell
- `config`: env
- `types`: contracts
- `services`: fetch/validation/control math
- `rendering`: Spark + rigs
- `sceneAnchor`: calibration
- `performance`: diagnostics
- `ui/desktop`, `ui/xr`: HUD/spatial menu
- `public/config`, `public/assets/world-labs-scenes`: runtime catalog/assets
- `tests`: pure logic

## Validate

```bash
npm run typecheck
npm run lint
npm run test
npm run build
```

## Perf Note

Quest target 72 FPS. Current PLY scenes vary by asset density; prior captures showed `Splats 1 mounted`, so low FPS is likely heavy active asset cost, not leaked scenes.

At major checkpoints (`v0.6.0`, `v0.7.0`): review Vite chunk warnings before public deploy hardening.

Docs: [Architecture](./docs/architecture.md), [Setup](./docs/setup.md), [Scripts](./docs/scripts.md), [Controls](./docs/controller-layout.md), [Contributing](./CONTRIBUTING.md).
