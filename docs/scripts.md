# Scripts

- `npm run dev`: localhost-only Vite development server.
- `npm run dev:lan`: Vite development server exposed to a trusted local network for device testing.
- `npm run dev:scene-editor`: localhost-only development server with scene JSON writes enabled.
- `npm run build`: TS + production build.
- `npm run build:vercel`: Vercel production build using `public/config/scenes.vercel.json`.
- `npm run preview`: localhost-only production preview.
- `npm run preview:lan`: production preview exposed to a trusted local network.
- `npm run catalog:vercel`: generate Vercel scene catalog from `public/config/scenes.json`.
- `npm run assets:upload-vercel`: upload catalog splat assets to Vercel Blob; run only when scene files change.
- `npm run assets:upload-morph-vercel`: upload only LR morph `.spz` assets to Vercel Blob.
- `npm run preview`: serve `dist`.
- `npm run typecheck`: `tsc --noEmit`.
- `npm run lint`: Biome.
- `npm run lint:fix`: Biome write fixes.
- `npm run test`: Vitest.
- `npm run qa:camera`: focused camera timeline, keyframe editing, playback, and output-framing
  tests.
- Browser camera QA: run `npm run dev`, open the app with `?qa=1`, then call
  `window.__MORPH_LAB_QA__.camera.runTimelineAuthoringQa()` from the browser automation console.
