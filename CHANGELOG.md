# Changelog

Notable changes to Morph Lab are recorded here. This project uses [Semantic Versioning](https://semver.org/); while the version is below `1.0.0`, minor releases may include breaking changes.

## Unreleased

## 0.8.45 - 2026-08-12

### Changed

- Camera preview now plays in the live viewport instead of using the export resize and warmup path.
- Cinematic camera authoring controls now live in the dedicated editor instead of the main Control
  Studio and mobile Camera tab.
- The cinematic editor uses a compact single-track layout with visible aspect, resolution, duration,
  FPS, JSON, preview, and export controls.

### Added

- Spacebar starts camera preview only while the cinematic editor is open and focus is not inside a
  form control.

## 0.8.44 - 2026-08-12

### Added

- Added an opt-in `?qa=1` browser QA bridge for deterministic camera timeline authoring checks.
- Added third-person selected-keyframe transform handles for camera path overview mode.
- Added `4:5` and `4:3` camera output framing presets.

### Changed

- Documented the repeatable camera/timeline and aspect-ratio QA workflow for contributors.

## 0.8.43 - 2026-08-12

### Changed

- Rebuilt cinematic camera authoring around one deterministic playhead timeline and complete pose
  keyframes containing position, yaw, pitch, roll, and FOV.
- Camera path JSON schema 2 stores explicit orientation angles while continuing to import schema 1
  look-at paths.

### Fixed

- Add Keyframe now inserts at the selected playhead time instead of appending at the clip end.
- Editing or previewing camera roll is no longer overwritten by the normal locomotion update loop.

## 0.8.42 - 2026-08-12

### Fixed

- Scene-to-scene fades now affect the rendered scene without painting over Control Studio, Demo
  Gallery, Help, or mobile controls.

## 0.8.41 - 2026-08-12

### Fixed

- Help remains viewport-safe while allowing Demo Gallery to replace it directly; Help and Demo are
  again mutually exclusive and mutually reachable.
- The live status surface uses the canonical Ribbon Lattice label instead of its internal shader ID.
- Demo descriptions enter the accessibility tree only after the intentional two-second tooltip delay.

## 0.8.40 - 2026-08-12

### Added

- Open-source contributor, security, conduct, release, setup, and integration guidance.
- GitHub Actions checks for clean install, typecheck, lint, tests, and production build.
- A viewport-safe, keyboard-accessible Help dialog and top-level error recovery screen.
- A one-file bring-your-own-scene catalog example and numerical renderer conformance fixtures.

### Changed

- Public v1 documentation now treats scene assets as bring-your-own data and XR as deferred.
- Setup uses the lockfile-reproducible `npm ci` workflow.
- Spark installs from the npm registry, local development binds to localhost by default, and local
  scene-setting writes require an explicit editor command.
- Vercel catalog generation now rejects a missing or invalid public asset base URL.
- Vite, Vitest, PostCSS, and NanoID resolve to patched releases with a clean npm audit.
- Renderer-porting documentation and CPU references now match the runtime displacement-reveal and
  palette math.

## Earlier Pre-Releases

This changelog was introduced after the existing pre-release tags. See the repository's [tags](https://github.com/VibrantNebula/3DGS_Morphlab/tags) and commit history for earlier changes. Do not reconstruct historical entries without verifying them against the tagged source.
