# Splat Morph Lab

Splat Morph Lab is a React and Three.js workspace for viewing and transforming Gaussian Splat scenes with Spark. It includes scene alignment, displacement and reveal effects, morph transitions, audio reactivity, performance diagnostics, and cinematic camera tools.

The public v1 scope is desktop and mobile web. XR support is deferred. Some XR-related source and dependencies remain in the repository, but XR is not a supported release target or contributor acceptance baseline.

## Requirements

- Node.js 20 or newer, as declared by `package.json`
- npm and Git
- A modern browser with WebGL support
- Scene assets that you are allowed to use and redistribute

## Quick Start

```bash
git clone https://github.com/VibrantNebula/3DGS_Morphlab.git
cd 3DGS_Morphlab
npm ci
cp .env.example .env
npm run dev
```

Open the URL printed by Vite. `npm ci` is the supported install path because it reproduces `package-lock.json`; use `npm install` only when intentionally changing dependencies.

Splat Morph Lab is distributed as source code, not as a licensed scene library. A successful startup does not guarantee that the catalog's asset URLs are available. Configure your own catalog and assets before evaluating scene loading. See [Setup](./docs/setup.md) for local and hosted asset options.

## Bring Your Own Assets

Scene definitions live in `public/config/scenes.json`. Each scene needs a unique ID, display label, format, transform and camera defaults, and a reachable primary source URL. Optional low-resolution, high-resolution, morph, collider, panorama, and prompt URLs enable additional workflows.

You can either:

- place assets under `public/assets/` and reference them with `/assets/...` URLs for local development; or
- host assets on storage you control and use absolute HTTPS URLs with suitable CORS and byte-range support.

Do not commit or upload third-party scene data unless its license permits that use. Catalog entries and source-page links are not grants to redistribute the referenced assets.

Production builds contain application code and catalogs, not the local
`public/assets/world-labs-scenes` library. Host scene data separately and keep its licensing distinct
from Morph Lab's MIT-licensed code.

## Development

```bash
npm run typecheck
npm run lint
npm run test
npm run build
```

Pull requests are expected to pass the same checks in GitHub Actions. Run `npm run build:vercel` as well when changing catalog generation or deployment behavior.

## Vercel Deployment

The Vercel profile generates `public/config/scenes.vercel.json` and excludes local scene binaries from the application deployment. Public scene assets must therefore already exist in Vercel Blob or another compatible host.

```bash
npm run build:vercel
npx vercel --prod
```

Set `VERCEL_BLOB_PUBLIC_BASE_URL` so generated catalog URLs point at the uploaded Blob asset root.
Catalog generation stops with a clear error when it is absent or is not an HTTPS URL. The full
prerequisite and failure behavior is documented in [Setup](./docs/setup.md#vercel-and-blob-assets).

## Project Layout

- `src/app`: application shell and shared state
- `src/rendering`: Three, Spark, and scene lifecycle ownership
- `src/services`: catalog loading, validation, and asset selection
- `src/splatEffects`: displacement and audio-reactive effects
- `src/morphEffects`: scene morph and reveal effects
- `src/fractal`: effect contracts and reference math
- `src/audio`: browser capture and frame-safe analysis state
- `src/performance`: diagnostics and FPS reporting
- `src/ui`: desktop, mobile, and retained deferred XR UI code
- `public/config`: local and hosted scene catalogs
- `docs`: setup, architecture, integration, and release guidance
- `tests`: focused unit tests

## Documentation

- [Setup](./docs/setup.md)
- [Integration guide](./docs/integration.md)
- [Architecture](./docs/architecture.md)
- [Release readiness](./docs/release-readiness.md)
- [QA testing](./docs/qa-testing.md)
- [Contributing](./CONTRIBUTING.md)
- [Release process](./RELEASING.md)
- [Security policy](./SECURITY.md)
- [Code of Conduct](./CODE_OF_CONDUCT.md)
- [Changelog](./CHANGELOG.md)
- [SEO and GEO plan](./docs/seo-geo-plan.md)

## License

Splat Morph Lab source code is available under the [MIT License](./LICENSE). Scene data and other third-party assets may have separate terms and are not covered by the source-code license.
