# Architecture

## Repository Structure

- `public/config`: runtime scene catalogs that can change without rebuilding TypeScript.
- `src/app`: application bootstrap and shell composition.
- `src/config`: env parsing and runtime defaults.
- `src/rendering`: Three.js and Spark setup only.
- `src/services`: business logic, data loading, XR capability checks, runtime orchestration.
- `src/types`: stable typed interfaces and tuples.
- `src/ui`: DOM rendering and interaction binding.
- `tests`: unit tests for non-rendering logic.

## Architectural Boundaries

- UI renders state and dispatches user intent.
- Services own async workflows, validation, and failure handling.
- Rendering modules create graphics primitives and expose narrow typed handles.
- Config modules read env values once and return normalized data.
- Types define contracts shared across boundaries.

## Naming Conventions

- Components and classes use `PascalCase`.
- Functions and values use `camelCase`.
- Domain concepts are spelled out: `SceneCatalogService`, not `CatalogSvc`.
- File names reflect the main export.

## State Management

Morph Lab uses an explicit runtime state object inside `MorphLabRuntime` and a
subscription API for UI updates. This keeps state localized and inspectable
without introducing a framework dependency before the domain warrants it.

## API and Data Layer

The first data contract is the scene catalog JSON. It is fetched from a
configurable URL, validated, normalized into typed scene definitions, and only
then consumed by the runtime. Future persistence APIs for alignment profiles and
transition presets should follow the same service + typed contract approach.

## Reusable Components

- `createRenderContext` centralizes graphics setup.
- `SceneCatalogService` handles validation and fetch errors.
- `MorphLabRuntime` owns scene lifecycle and future transition hooks.
- `createControlPanel` binds state to the shell UI without leaking render logic.

## Testing Strategy

- Unit-test pure parsing and configuration logic first.
- Add service tests when alignment persistence and presets land.
- Add browser-level XR smoke checks when local automation becomes practical.
- Prefer deterministic fixtures and explicit malformed inputs for edge coverage.

## Environment and Config

- `.env.example` documents all supported variables.
- `VITE_SCENE_CATALOG_URL` decouples code from deployment layouts.
- `VITE_ALLOWED_HOSTS` supports secure tunnel hosts during Quest testing.
- `VITE_DEV_SERVER_PORT` avoids hardcoded port assumptions in team setups.
