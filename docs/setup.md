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
