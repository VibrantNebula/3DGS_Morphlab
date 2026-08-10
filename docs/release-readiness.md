# Release Readiness

This is the v0.8.4 desktop/mobile web release baseline. XR code is retained for a later
experimental release, but XR is not part of the v1-facing release path.

## Verification Baseline

Run these commands before tagging or deploying a release:

```bash
npm run typecheck
npm test
npm run build
```

The current baseline passes typecheck, the Vitest suite, and production build. The production build
emits Vite's large chunk warning for existing scene/runtime bundles. In the latest checked build,
the main app chunk was roughly 6.7 MB minified / 2.2 MB gzip and the largest scene/runtime chunks
were roughly 1.3-2.1 MB minified.

This warning is a release-readiness risk to track, but it is not a functional build failure. Do not
treat WebGPU or a bundler rewrite as a blocker for the desktop/mobile v1 unless profiling shows a
specific compatibility or frame-pacing failure.

## Runtime Diagnostics

Use the existing UI instead of adding a separate profiler:

- Desktop: open `Rendering & Perf`.
- Mobile: open `Menu -> Quality`.
- Optional desktop overlay: toggle `FPS On` from `Rendering & Perf`.
- Input debugging: open `Rendering & Perf -> Debug Input Monitor`.

The diagnostics panel is backed by `src/performance/usePerformanceDiagnostics.ts`,
`src/performance/PerformanceMonitor.tsx`, and `src/performance/performanceSnapshotStore.ts`.
It reports throttled runtime values only; it is not a GPU profiler.

Important fields for release checks:

- `Live FPS` and `30s Avg FPS`: interactive frame pacing.
- `Frame Time`, `Controls Update`, and `Render`: approximate CPU-side timing.
- `Draw Calls`, `GPU Primitives`, `Textures`, and `Geometries`: renderer pressure.
- `Pixel Ratio`, `Asset Mode`, `LoD Requested`, and `LoD Active`: quality/performance policy.
- `Mounted Splat Assets`: normally one base world, or two only during active morphs.
- `Last Scene Load`: scene lifecycle sanity.

## Browser QA

Use normal visible UI interaction in a local browser pass:

1. Start the local app with `npm run dev`.
2. Open the local URL on desktop.
3. Confirm the visible title/version matches `package.json`.
4. Confirm no v1-facing `Launch XR` action is visible.
5. Open Help & About from the global `?` button.
6. Exercise Fractal Reveals, Morph Effects, Cinematic Camera, Rendering & Perf, and Debug Input Monitor.
7. Repeat the Help & About and main creation flows at a mobile viewport or on a mobile browser.

Avoid macOS screen-recording capture for this QA path. Browser screenshots or DOM inspection are
acceptable when available through the browser testing tool.

## WebGPU Position

WebGPU is optional acceleration only. The current release path uses the existing WebGL/Spark/Dyno
pipeline and must remain compatible with representative desktop and mobile web browsers. Do not add
WebGPU only to satisfy a checklist item. Consider it only if there is a supported low-risk path that
keeps WebGL behavior intact and has concrete profiling evidence.

## Audio-Reactive Color

Audio-reactive displacement uses `src/splatEffects/twistSplatModifier.ts`. Geometry and opacity are
driven by Web Audio levels and spectrum uniforms. Palette tint is an explicit optional control:
`DEFAULT_AUDIO_REACTIVE_SETTINGS.colorIntensity` defaults to `0`, so enabling audio displacement
does not unexpectedly recolor splats. Raising `Color Tint` opts into the shader palette mix.
