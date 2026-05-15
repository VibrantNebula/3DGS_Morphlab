# Setup

```bash
cd /Users/navi/Documents/Spark2Preview/morph-lab
cp .env.example .env
npm install
npm run dev
```

Scenes: edit `public/config/scenes.json`; local files under `public/assets/world-labs-scenes`; IDs unique.

## Vercel Quest HTTPS

Use Vercel for Quest XR testing.

```bash
cd /Users/navi/Documents/Spark2Preview/morph-lab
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

This repo's Vercel profile serves LR + HR `.spz` files from Vercel Blob so the Force HR toggle can load real HR assets on Quest. It intentionally excludes local splats, collider `.glb`, pano `.png`, and prompt `.jpg` files from app deploys via `.vercelignore`; it deploys the Vercel catalog at `public/config/scenes.vercel.json`.
