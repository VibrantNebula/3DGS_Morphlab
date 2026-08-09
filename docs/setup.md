# Setup

```bash
git clone https://github.com/VibrantNebula/3DGS_Morphlab.git
cd 3DGS_Morphlab
cp .env.example .env
npm install
npm run dev
```

Scenes: edit `public/config/scenes.json`; local files under `public/assets/world-labs-scenes`; IDs unique.

## Vercel Quest HTTPS

Use Vercel for Quest XR testing.

```bash
npm run build:vercel
npx vercel --archive=tgz --prod --yes
```

Run `npm run assets:upload-vercel` only when LR/HR `.spz` files change. Frontend-only deploys reuse existing Vercel Blob assets and should not spend bandwidth re-uploading scenes.

First deploy prompts:

- scope: choose your Vercel account
- link existing project: `N`
- project name: `morph-lab`
- framework: Vite
- build command: keep `npm run catalog:vercel && npm run build:vercel`
- output directory: keep `dist`

Production deploy:

```bash
npx vercel --archive=tgz --prod --yes
```

This repo's Vercel profile serves LR `.spz` files from Vercel Blob for stable public sharing. Local development can use RAD LoD assets from `public/config/scenes.json`. It intentionally excludes local splats, collider `.glb`, pano `.png`, and prompt `.jpg` files from app deploys via `.vercelignore`; it deploys the Vercel catalog at `public/config/scenes.vercel.json`.

Do not switch public Vercel back to RAD until every `.rad` manifest and `.radc` chunk is uploaded and verified atomically.

## Asset Profiles

- Local: `public/config/scenes.json` points at repository-local RAD manifests and chunks.
- Hosted: `public/config/scenes.vercel.json` points at Vercel Blob LR SPZ files.
- Morph target: `assets.morphLowResolutionUrl` should resolve to a complete SPZ asset; morphing temporarily loads two scenes.
- Frontend-only changes do not require scene re-uploads.

The tracked sample library is large. A source-only downstream integration should host its own assets, replace the catalog URLs, and avoid copying `public/assets/world-labs-scenes` unless redistribution rights and repository size are acceptable.

## Audio Capture

- Microphone: available on `localhost` or HTTPS after user permission.
- System audio: browser/OS dependent; choose a tab or display with audio sharing enabled.
- Quest: use microphone input unless the Quest Browser exposes system-audio sharing.
- Captured audio stays in the browser and is not played back or uploaded by Morph Lab.
