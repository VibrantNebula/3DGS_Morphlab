# Contributing

- Branch per focused change.
- Start from a clean checkpoint; commit and tag every validated behavior batch.
- Keep files ≲300 LOC when practical.
- UI no business logic; services no JSX; rendering owns Three/Spark side effects.
- Strict TS; avoid `any`.
- Config failures explicit.
- Preserve renderer ownership: one base scene normally, source + target only during morph.
- Keep frame callbacks allocation-free; do not route high-frequency animation state through the app root.
- Do not change local RAD or hosted SPZ asset policy without validating both profiles.
- Do not add scene binaries without checking licensing, repository size, and host limits.
- Update docs for controls/config/setup changes.
- For fractal work, read `docs/fractal-effects.md` and
  `docs/porting-fractal-effects-to-3dgs.md`. Keep mode ids in `src/fractal/effectRegistry.ts`,
  parameter bounds in `src/fractal/referenceMath.ts`, and add CPU/GPU conformance coverage.
- Validate before checkpoint: `typecheck`, `lint`, `test`, `build`.
- Commit format: concise imperative, e.g. `fix: flatten scene anchor orientation`.
