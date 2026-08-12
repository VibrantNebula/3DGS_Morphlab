# Public Release TODO

This is the source of truth for the open-source v1 release. `Blocked` means the item needs
information or an external action that cannot be completed safely from the repository alone.

## Release blockers

- [ ] **Publish the current application to GitHub after this checklist is complete.** The public
  default branch still contains the older v0.5 application. Do not push or retag it until the
  remaining blockers below are closed. At release time, publish the reviewed branch, make it the
  default branch, and create a tag that exactly matches `package.json`.
- [ ] **Finish the scene-asset rights manifest.** The project owner confirmed that the scenes are
  either outputs they generated with a paid World Labs Pro account or downloads from Marble
  Discover. Paid-account outputs can be recorded as owner-generated. A Discover download is another
  creator's output and needs an explicit redistribution license or permission before its binary
  files can be included in this MIT repository or public asset host. Classify every row in
  [`ASSETS.md`](../ASSETS.md), add the original Discover URL and permission where applicable, and
  exclude any scene that cannot be cleared.
- [ ] **Remove uncleared or unnecessary binary assets from public Git history.** Once the manifest
  is complete, keep only assets that are intentionally redistributable. Source-only contributors
  can use their own splat URL and do not need the one-gigabyte internal scene library.

## Code and documentation repairs

- [x] **Keep Help & About inside the viewport and make overlays keyboard-usable.** Help previously
  opens partly off-screen because a native dialog is positioned relative to a small fixed launcher.
  Use a viewport-level modal layout, focus it on open, support Escape, restore focus on close, and
  label interactive controls.
- [x] **Make a clean install work without GitHub SSH credentials.** The published Spark npm
  package instead of a lockfile URL beginning with `git+ssh`, declare the supported Node/npm
  versions, and document `npm ci`.
- [x] **Make hosted catalog generation fail safely.** Hosted catalog generation stops with a clear error
  when `VERCEL_BLOB_PUBLIC_BASE_URL` is missing; it must never emit a catalog that points at files
  excluded by `.vercelignore`.
- [x] **Correct the renderer-porting contract.** The displacement-reveal formula, coordinate
  space, reveal uniforms, audio inputs, and naming crosswalk synchronized with the actual shaders.
- [x] **Add CPU/GPU conformance checks.** Shared constants and numerical fixtures catch palette,
  field, endpoint, and progression drift instead of only checking that shader source contains a
  function name.
- [x] **Support a one-file bring-your-own-scene catalog.** A contributor can provide
  one `.spz`, `.ply`, or other supported splat URL without also creating collider, panorama,
  prompt, and source-page files. Keep the full production catalog as an optional example.
- [x] **Add visible fatal-error recovery.** React render and lifecycle failures show a
  readable recovery panel with reload guidance instead of leaving a blank canvas.
- [x] **Resolve development dependency advisories.** Vite, Vitest, PostCSS, and NanoID resolve to
  Vitest, PostCSS, and transitive packages, then verify both production-only and full audits.
- [x] **Harden local development writes.** Development binds to localhost by default. LAN mode
  and scene-setting writes explicit opt-ins, validate JSON requests, and reject oversized bodies.

## Open-source release hygiene

- [x] Add CI for clean install, typecheck, lint, tests, build, local documentation links, and
  dependency audit.
- [x] Add package repository/license metadata, `SECURITY.md`, `CODE_OF_CONDUCT.md`, changelog, and
  release instructions.
- [x] Remove stale XR, Quest, hackathon, and version-specific copy from the active desktop/mobile v1 docs.
- [ ] Split deferred XR and other optional tooling out of the initial web bundle after profiling.
- [ ] Run the complete desktop and mobile browser matrix and record the result in
  [Release Readiness](./release-readiness.md).

## Post-blocker engineering backlog

- [ ] Make the Audio Reactivity demo configure the mode without immediately requesting microphone
  permission. Capture must start only from a specific Microphone or System Audio action.
- [ ] Stop the unused video track immediately after system-audio capture succeeds; Morph Lab only
  analyzes the captured audio track.
- [ ] Give the authored startup reveal a reduced-motion path and avoid driving React state on a
  fixed 40 ms interval when a frame-local timeline can provide the same result.
- [ ] Keep delayed demo tooltips out of the accessibility tree while hidden and ensure scrolling
  containers cannot clip the visible description.
- [ ] Extract the renderer-neutral field and envelope contract from the large Spark/Dyno modifier
  into a smaller reusable module after the current conformance fixtures establish behavior.
- [ ] Replace registry family classification based on effect-name substrings with explicit metadata.
- [ ] Add dry-run, confirmation, pinned CLI, and explicit credential requirements to maintainer
  asset-upload scripts before documenting them as a public contributor workflow.
- [ ] Extend visible recovery beyond React render/lifecycle failures to important asynchronous
  renderer initialization failures where the owning subsystem does not already expose an error.

## Existing release constraints

- Keep v1 public UI focused on desktop and mobile web. XR code may remain, but visible XR entry
  points and public setup guidance stay deferred.
- Use [Fractal Effects and Reveals](./fractal-effects.md) when modifying displacement effects,
  Fractal Reveals, or Morph Effects.
- Review the Scene to Scene Morph prewarm before release. Replace the progress-under-fade workaround
  with a proper preload/ready signal if it produces any visible flash.
