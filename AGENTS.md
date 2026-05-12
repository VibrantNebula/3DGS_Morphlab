# AGENTS.md

## Architecture Principles

- Keep domain boundaries explicit: UI, services, rendering, config, and types stay separate.
- Prefer narrow modules and composable services over large orchestration files.
- Treat runtime configuration and scene catalogs as validated external inputs.

## File Structure Rules

- Keep files under roughly 300 lines where practical.
- Add new scene/runtime behavior under `src/services` or `src/rendering`, not inside UI files.
- Shared contracts belong in `src/types`.

## Coding Standards

- Use descriptive identifiers and self-documenting control flow.
- Prefer composition over inheritance.
- Centralize constants and environment handling.
- Surface failures through explicit errors or state updates.

## Typing Standards

- TypeScript strict mode remains enabled.
- Avoid `any` unless justified at a third-party integration edge.
- Use readonly contracts for data flowing across subsystem boundaries.

## Testing Expectations

- Add or update tests for parsers, state transitions, and new service behavior.
- Cover malformed config and unsupported-input edge cases.
- Verify typecheck, tests, and build before merging.

## Git Workflow Expectations

- Keep commits focused and meaningful.
- Do not mix refactors with user-facing features without a clear reason.
- Preserve a clean contributor history with docs updated alongside behavior.

## Documentation Expectations

- Maintain `README.md`, setup notes, architecture notes, scripts docs, and env docs.
- Explain new config keys and contributor workflows when added.
