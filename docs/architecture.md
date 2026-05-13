# Architecture

## Repository Structure

- `public/config`: runtime scene catalogs that can change without rebuilding TypeScript.
- `src/app`: application bootstrap and shell composition.
- `src/config`: env parsing and runtime defaults.
- `src/rendering`: Spark scene integration and XR locomotion/origin behavior.
- `src/services`: business logic, data loading, and reusable control math.
- `src/types`: stable typed interfaces and tuples.
- `src/ui/xr`: reusable spatial menu components and menu state hook.
- `tests`: unit tests for non-rendering logic.

## Architectural Boundaries

- Spatial UI renders state and dispatches user intent through R3F/XR pointer events.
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

Morph Lab uses React hooks for the active UI/session layer. `useXRMenu` owns
spatial menu open/close state and selected-scene intent, while scene catalog
loading remains isolated behind a service-backed hook.

## API and Data Layer

The first data contract is the scene catalog JSON. It is fetched from a
configurable URL, validated, normalized into typed scene definitions, and only
then consumed by the React scene shell. Future persistence APIs for alignment profiles and
transition presets should follow the same service + typed contract approach.

## Reusable Components

- `SceneCatalogService` handles validation and fetch errors.
- `SparkScene` isolates Spark renderer and splat mesh lifecycle.
- `XRLocomotionRig` owns XR origin movement, snap turn, and scaling controls.
- `XRPanel`, `XRButton`, `XRSelect`, and `XRMenu` form the reusable spatial UI layer.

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
