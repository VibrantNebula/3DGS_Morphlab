# Setup

```bash
cd /Users/navi/Documents/Spark2Preview/morph-lab
cp .env.example .env
npm install
npm run dev
```

Quest HTTPS:

```bash
cloudflared tunnel --url http://localhost:5173
ngrok http 5173
```

If blocked: set `VITE_ALLOWED_HOSTS`, restart.

Scenes: edit `public/config/scenes.json`; local files under `public/assets/world-labs-scenes`; IDs unique.

## Vercel Quest HTTPS

Use Vercel when tunnels block XR testing.

```bash
cd /Users/navi/Documents/Spark2Preview/morph-lab
npm run catalog:vercel-lr
npm run build:vercel
vercel
```

First deploy prompts:

- scope: choose your Vercel account
- link existing project: `N`
- project name: `morph-lab`
- framework: Vite
- build command: keep `npm run catalog:vercel-lr && npm run build:vercel`
- output directory: keep `dist`

Production deploy:

```bash
vercel --prod
```

This repo's Vercel profile intentionally excludes HR `.spz`, collider `.glb`, pano `.png`, and prompt `.jpg` files via `.vercelignore`; it deploys the LR catalog at `public/config/scenes.vercel-lr.json`.
