# Setup

## Prerequisites

- Node.js 20 or newer, matching the range in `package.json`
- npm and Git
- A modern WebGL-capable browser
- Gaussian Splat assets that you are authorized to use

## Install and Run

```bash
git clone https://github.com/VibrantNebula/3DGS_Morphlab.git
cd 3DGS_Morphlab
npm ci
cp .env.example .env
npm run dev
```

Open the local URL printed by Vite. Use `npm ci` for normal setup and CI because it installs exactly from `package-lock.json`. Use `npm install` only when intentionally changing the dependency graph.

The default development server listens only on localhost. For phone testing on a trusted local
network, run `npm run dev:lan` and open the printed Network URL. Local scene JSON writes are disabled
by default; use `npm run dev:scene-editor` only while intentionally editing scene alignment data.

The example environment file provides application defaults. `VITE_SCENE_CATALOG_URL` selects the catalog, and `VITE_DEFAULT_SCENE_ID` must match an ID in that catalog.

## Source-Only Asset Setup

Morph Lab does not grant redistribution rights to any scene referenced by its configuration. Treat a public source checkout as bring-your-own asset software.

For local assets:

1. Put files under `public/assets/`.
2. Add scene definitions to `public/config/scenes.json` with `/assets/...` URLs.
3. Give every scene a stable, unique `id` and make `VITE_DEFAULT_SCENE_ID` match one of them.
4. Start the app and use the browser Network panel to confirm the catalog and scene files return successful responses.

For remotely hosted assets, use absolute HTTPS URLs. The host should allow your application origin through CORS and support byte-range requests for formats or loaders that stream data. Prefer immutable or versioned asset paths so a deployed catalog cannot silently resolve to different data later.

At minimum, each scene needs a label, a supported format, a primary source URL, and transform and camera defaults. Low-resolution, high-resolution, morph, collider, panorama, prompt, and source-page fields are optional capabilities. Validate changes through the application's catalog loader rather than assuming syntactically valid JSON is a valid scene contract.

Production builds emit the scene catalogs but do not copy `public/assets/world-labs-scenes` into
`dist`. Scene data must be hosted separately. Local development still serves files from `public` so
contributors can test assets they are authorized to use.

Common scene-load failures:

- `404`: the catalog URL does not match the file's served or hosted path.
- CORS error: the asset host does not permit the application origin.
- Range-request or decode failure: the host or file format is incompatible with the selected loader.
- Empty/default scene: `VITE_DEFAULT_SCENE_ID` does not exist in the selected catalog.

## Environment Values

Vite-exposed values use the `VITE_` prefix and are bundled into client code. Never place secrets in them.

- `VITE_APP_NAME`: optional display-name override.
- `VITE_APP_VERSION`: optional release-label override; normally leave empty so `package.json` is authoritative.
- `VITE_SCENE_CATALOG_URL`: catalog URL, defaulting to `/config/scenes.json`.
- `VITE_DEV_SERVER_PORT`: local Vite port.
- `VITE_DEFAULT_SCENE_ID`: startup scene ID.
- `VERCEL_BLOB_PUBLIC_BASE_URL`: public Blob base corresponding to the catalog's `/assets` root.
- `BLOB_READ_WRITE_TOKEN`: secret used only by the asset upload scripts when an authenticated Vercel context is not otherwise available.

Keep secrets in `.env.local`, the shell environment, or the deployment provider's secret store. The repository ignores local environment files.

## Vercel and Blob Assets

The checked-in Vercel profile runs:

```bash
npm run catalog:vercel
npm run build:vercel
```

It also excludes local `.spz`, `.rad`, `.radc`, collider, panorama, and prompt files from the app deployment. A production deployment therefore requires a linked Vercel project and scene assets already present in Vercel Blob or another host.

Before the first production deployment:

1. Create or link the Vercel project and provision a Blob store.
2. Confirm you have permission to upload and publicly serve every asset.
3. Authenticate with Vercel or provide `BLOB_READ_WRITE_TOKEN` outside version control.
4. Upload catalog assets with `npm run assets:upload-vercel` when the local catalog files change.
5. Set `VERCEL_BLOB_PUBLIC_BASE_URL` to the public asset base, without a trailing slash.
6. Run `npm run build:vercel` and inspect `public/config/scenes.vercel.json` for the expected public URLs.
7. Deploy with `npx vercel --prod` and verify scene requests from the deployed browser Network panel.

`npm run assets:upload-vercel` stops with a non-zero exit when a local catalog asset is missing or the Vercel upload command fails. It does not make an incomplete upload safe to publish; verify every referenced object before deploying the catalog.

`npm run catalog:vercel` requires a valid HTTPS `VERCEL_BLOB_PUBLIC_BASE_URL` and fails before
writing the hosted catalog when it is missing or invalid. It does not verify remote object
existence, so a wrong base URL or partially populated Blob store can still produce scene `404`s.
Verify the generated URLs before deployment.

Frontend-only changes do not require asset re-uploads when the existing immutable objects and catalog URLs are unchanged. Do not upload secrets, unlicensed data, or private source material to a public Blob store.

## Browser and Device Checks

Use a desktop browser for the full authoring workflow and a representative touch-sized viewport for responsive behavior. Microphone capture requires `localhost` or HTTPS and explicit user permission. System-audio capture depends on the browser, operating system, and selected share target; captured audio is analyzed in the browser and is not uploaded by Morph Lab.

XR is deferred and is not part of public v1 setup or release validation.

## Release Checks

Use [Release Readiness](./release-readiness.md) for automated checks, browser QA, asset verification, and version consistency.
