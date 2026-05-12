# Setup

## Requirements

- Node.js 20+
- npm 10+
- A modern WebXR-capable browser for immersive testing
- Quest 3 Browser for headset validation

## Local Install

```bash
npm install
cp .env.example .env
npm run dev
```

## Quest 3 Tunnel Workflow

1. Start the dev server with `npm run dev`.
2. Read the configured local port from `.env`.
3. Run `ngrok http <port>`.
4. Open the HTTPS tunnel URL in Quest Browser.
5. Enter immersive VR from the page UI/browser controls.

If host filtering blocks the tunnel, set `VITE_ALLOWED_HOSTS` to the ngrok host
and restart the dev server.

## Scene Setup

1. Copy the structure from `public/config/scenes.example.json`.
2. Add a real `.rad`, `.spz`, `.ply`, or supported Spark scene URL.
3. Configure initial transform and camera pose.
4. Reload the app.
