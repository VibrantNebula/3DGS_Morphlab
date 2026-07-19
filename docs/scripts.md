# Scripts

- `npm run dev`: Vite `--host`.
- `npm run build`: TS + production build.
- `npm run build:vercel`: Vercel production build using `public/config/scenes.vercel.json`.
- `npm run catalog:vercel`: generate Vercel scene catalog from `public/config/scenes.json`.
- `npm run assets:upload-vercel`: upload catalog splat assets to Vercel Blob; run only when scene files change.
- `npm run assets:upload-morph-vercel`: upload only LR morph `.spz` assets to Vercel Blob.
- `npm run preview`: serve `dist`.
- `npm run typecheck`: `tsc --noEmit`.
- `npm run lint`: Biome.
- `npm run lint:fix`: Biome write fixes.
- `npm run test`: Vitest.
