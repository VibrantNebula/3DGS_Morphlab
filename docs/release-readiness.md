# Release Readiness

This checklist defines the desktop and mobile web baseline for public v1 releases. XR remains deferred. Retained XR source must not be presented as a supported release target.

## Clean Install and Automated Checks

Use Node.js 20 or newer, start from a clean checkout, and reproduce the locked dependency graph:

```bash
npm ci
npm run typecheck
npm run lint
npm run test
npm run build
```

GitHub Actions must pass the same install and validation sequence on the release commit. Known Vite chunk-size warnings should be reviewed for material regressions, but a warning alone is not a functional build failure. Record new compatibility, memory, or load-time risks in the release notes.

Run this additional build when Vercel deployment, catalog generation, or hosted asset selection is affected:

```bash
npm run build:vercel
```

## Asset and Deployment Gate

Public releases are source-only and bring-your-own asset software. Before publishing a hosted demonstration or deployment:

- confirm redistribution and public-hosting rights for every referenced asset;
- confirm the production catalog contains no private or machine-local URLs;
- verify every catalog and asset URL from a clean browser session;
- verify CORS and byte-range behavior on the production origin;
- confirm `VERCEL_BLOB_PUBLIC_BASE_URL` points to the intended public Blob asset root; and
- confirm no secret or Blob write token is present in client-visible environment values, generated files, logs, or commits.

Vercel's build does not prove that Blob objects exist. Catalog generation rejects a missing or
invalid Blob base URL, but a missing object under a valid base can still make scenes fail with
`404`. Treat browser network verification as a release gate.

## Browser QA

Use the visible product UI and browser developer tools:

1. Start with `npm run dev` or preview the production build with `npm run preview`.
2. Confirm the displayed version matches `package.json`.
3. Load the default scene and switch scenes repeatedly without stale loads or leaked mounted assets.
4. Exercise affected displacement, reveal, morph, audio, camera, and diagnostics workflows.
5. Verify permission denial and network/decode failures are visible and recoverable.
6. Repeat affected flows at a representative touch viewport and check that controls remain usable without overlap.
7. Review the console and Network panel for uncaught errors, failed requests, and unexpected local URLs.
8. Confirm no public release UI or documentation presents XR as supported.

Use `Rendering & Perf` and its optional FPS overlay for regression checks. Diagnostics are throttled runtime indicators, not a GPU profiler. During normal viewing, mounted splat assets should return to one; two are expected only while a morph owns both source and target.

## Version and Release Consistency

Before tagging:

- choose the version using Semantic Versioning, remembering that pre-1.0 minor releases may contain breaking changes;
- update `package.json` and `package-lock.json` to the same version;
- move relevant `CHANGELOG.md` entries from `Unreleased` into that version with the release date;
- confirm the in-app version uses package metadata unless an intentional `VITE_APP_VERSION` override is documented;
- confirm the release commit is on the intended branch and CI is green; and
- create an annotated `v<version>` tag that points exactly to the validated release commit.

Follow [RELEASING.md](../RELEASING.md) for commands, deployment verification, and rollback expectations.

## Release Notes

Release notes should identify user-visible changes, fixes, breaking integration changes, known limitations, and asset/deployment prerequisites. Do not claim support for browsers, devices, XR, or hosted scenes that were not included in the release validation.
