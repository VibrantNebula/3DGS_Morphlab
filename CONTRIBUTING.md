# Contributing

## Development Flow

1. Create a focused branch.
2. Keep changes scoped and typed.
3. Run `npm run typecheck`, `npm run test`, and `npm run build`.
4. Update docs when behavior, setup, or configuration changes.

## Coding Standards

- Prefer clear modules over large mixed-responsibility files.
- Keep UI free of business logic.
- Keep services free of rendering markup.
- Avoid `any` unless a documented third-party boundary makes it unavoidable.
- Fail explicitly on invalid config and unsupported runtime conditions.

## Commit Guidance

Use concise commit messages such as:

- `feat: scaffold morph lab xr viewer foundation`
- `docs: add quest tunnel and scene catalog guidance`
- `test: cover scene catalog validation`
