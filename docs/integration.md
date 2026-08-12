# Integration Guide

Use this guide when adapting Morph Lab rendering or effects to another React Three Fiber application. Morph Lab is currently a source integration, not a published npm library; copy narrowly and preserve the ownership boundaries around the code you adopt.

## Compatible Stack

- Node.js 20 or newer for the development toolchain
- React and React Three Fiber
- Three.js
- Spark 2
- TypeScript strict mode

Keep exact dependency versions aligned with `package.json` while integrating. Spark preview APIs may change. XR-related dependencies remain in the repository for deferred work, but XR is not required for the public v1 integration path.

## Choose What to Reuse

### Scene loading

The scene types, catalog service, asset selection, Spark renderer hook, mesh lifecycle, and loading/disposal pattern can be reused without adopting the full application shell. Provide your own catalog, UI, error handling, and alignment state.

Keep these responsibilities intact:

- validate catalog JSON before it reaches rendering code;
- select one asset profile explicitly;
- ignore stale asynchronous callbacks after a source changes or a component unmounts; and
- dispose every replaced splat tree exactly once.

### Displacement effects

Reuse the effect types, defaults, hook, and relevant modifier functions together. Preserve the split between React configuration and frame-local settings. Mount one timeline driver and one modifier owner, avoid per-frame allocations, and do not route animation values through top-level React state.

### Morph transitions

Morphing requires source and target splat trees to be loaded simultaneously. Use a suitable lower-resolution target when memory pressure matters, then dispose or promote resources deterministically when the transition completes or is canceled.

### Audio reactivity

Keep browser permission requests in direct user actions and mount one analysis driver inside the React Three Fiber canvas. Morph Lab intentionally does not connect the capture source to an audio destination. Its alpha gate is a visual effect, not proof of reduced sorting or GPU work.

## Scene and Asset Contract

Every scene needs:

- a stable unique `id`;
- a human-readable `label`;
- a valid primary source URL and supported format; and
- transform and camera defaults.

Low-resolution, high-resolution, morph, collider, panorama, prompt, and source-page URLs are optional. Do not infer redistribution rights from an existing catalog entry.

For a source-only integration:

1. Create a catalog containing only scenes you control or are licensed to use.
2. Host large assets outside the source repository when practical.
3. Use versioned or immutable HTTPS URLs with appropriate CORS headers.
4. Confirm byte-range behavior for streaming formats.
5. Keep local-development and hosted-production catalogs explicit.
6. Fail visibly when an asset is missing; do not silently substitute a developer's local file.

Morph Lab's Vercel catalog generator requires `VERCEL_BLOB_PUBLIC_BASE_URL`, validates that it is
an HTTPS URL, and refuses to generate a hosted catalog without it. It does not probe the generated
URLs. Integrators using that path must treat Blob provisioning and object verification as release
prerequisites.

## Runtime Rules

- Keep Three and Spark mutation inside React Three Fiber rendering components.
- Keep UI components declarative: read values and dispatch commands.
- Keep one base scene mounted in normal operation.
- Permit two scene trees only for workflows, such as morphing, that require both.
- Avoid allocations and React state writes in `useFrame`.
- Do not dirty static splats.
- Do not copy `MorphLabApp` wholesale unless adopting the entire product shell.
- Surface catalog, network, decode, permission, and resource-exhaustion failures to users and diagnostics.

## Validation Checklist

1. Install with `npm ci` under a supported Node version.
2. Run `npm run typecheck`, `npm run lint`, `npm run test`, and `npm run build`.
3. Load, switch, and unload scenes repeatedly; mounted splat count returns to one.
4. Trigger rapid scene switches; stale callbacks do not overwrite current state.
5. Start, cancel, and complete a morph; source and target resources dispose correctly.
6. Run idle with effects disabled; static splats are not updated unnecessarily.
7. Start and stop supported audio capture repeatedly; denial, cancellation, and ended shares fail visibly.
8. Test representative desktop and touch layouts with browser developer tools open.
9. Verify hosted catalog URLs from a clean browser session that has no local asset access.
10. Run the host application's normal CI and production build before release.
