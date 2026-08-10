# Hackathon Handoff

Use this when handing Morph Lab to another developer for the first time.

## Demo Link

[https://morph-lab.vercel.app](https://morph-lab.vercel.app)

Recommended first demo:

1. Open on desktop or mobile web.
2. Confirm the first scene renders.
3. Click `Demo`.
4. Try `Idle Fractals`.
5. Try `Scene to Scene Morph`.
6. Try `Fractal Reveals` for a zero-to-one reveal from black.

## Local Setup

```bash
git clone <repo-url>
cd morph-lab
cp .env.example .env
npm install
npm run dev
```

Vite prints local and network URLs. Desktop is best for code iteration. Mobile web testing should use a device or responsive browser viewport. XR code is retained for a later experimental release and is not part of the v1 demo path.

## Validation

```bash
npm run typecheck
npm run lint
npm run test
npm run build
npm run build:vercel
```

## Deploy

Frontend-only deploy:

```bash
npm run build:vercel
npx vercel deploy --prod
```

Scene asset deploy, only when scene `.spz` files change:

```bash
npm run assets:upload-vercel
npm run catalog:vercel
npx vercel deploy --prod
```

## Asset Modes

- Local catalog: `public/config/scenes.json`
- Vercel catalog: `public/config/scenes.vercel.json`
- Local/dev active scenes: RAD LoD assets.
- Public/Vercel active scenes: LR `.spz` Blob assets for stable sharing.
- Morph scenes: LR `.spz` Blob assets.

Do not switch public Vercel back to RAD until all `.rad` and `.radc` files are uploaded and verified in one pass.

## Where To Start

- Scene lifecycle: `src/rendering/SparkScene.tsx`
- Morph scene lifecycle: `src/rendering/MorphScene.tsx`
- Desktop menu: `src/ui/desktop/DesktopHud.tsx`
- XR menu: `src/ui/xr/XRMenuPages.tsx`
- Demo presets: `src/demo/demoPresets.ts`
- Scene catalog: `public/config/scenes.json`

## Known Risks

- Effect families are intentionally broad; curate labels and defaults around the v1 creative workflows.
- Mobile perf depends heavily on active scene density.
- Vercel production currently favors stable LR `.spz` over RAD LoD.
- Demo presets are removable and not core architecture.
- Some scene metadata such as file size/splat count may be approximate depending on asset format.

## Git Rule

Use one branch per focused change. Before sharing:

```bash
git status --short
npm run typecheck
npm run lint
npm run test
npm run build
git commit
git tag vX.Y.Z
```
