# Contributing

- Branch per focused change.
- Keep files ≲300 LOC when practical.
- UI no business logic; services no JSX; rendering owns Three/Spark side effects.
- Strict TS; avoid `any`.
- Config failures explicit.
- Update docs for controls/config/setup changes.
- Validate before checkpoint: `typecheck`, `lint`, `test`, `build`.
- Commit format: concise imperative, e.g. `fix: flatten scene anchor orientation`.
