import type { AppEnvironment } from "../../config/env";
import type { SceneDefinition } from "../../types/scene";
import type { XRMenuState } from "../xr/useXRMenu";

export interface DesktopHudProps {
  readonly catalogError: string | null;
  readonly currentScene: SceneDefinition | null;
  readonly environment: AppEnvironment;
  readonly isCatalogLoading: boolean;
  readonly menu: XRMenuState;
  readonly nextScene: SceneDefinition | null;
  readonly onEnterVr: () => void;
  readonly previousScene: SceneDefinition | null;
  readonly scenes: readonly SceneDefinition[];
}

export function DesktopHud({
  catalogError,
  currentScene,
  environment,
  isCatalogLoading,
  menu,
  nextScene,
  onEnterVr,
  previousScene,
  scenes,
}: DesktopHudProps) {
  const statusLabel = catalogError
    ? catalogError
    : isCatalogLoading
      ? "Loading configured scenes..."
      : menu.diagnostics.message;

  return (
    <aside className="desktop-hud" aria-label="Morph Lab controls">
      <header className="desktop-hud__header">
        <h1>{`${environment.appName} v${environment.appVersion}`}</h1>
        <p>{statusLabel}</p>
      </header>

      <dl className="desktop-hud__facts">
        <Fact label="Current Reality Loaded" value={currentScene?.label ?? "None"} />
        <Fact label="Previous Reality" value={previousScene?.label ?? "None"} />
        <Fact label="Next Reality" value={nextScene?.label ?? "None"} />
        <Fact label="File Size" value={formatBytes(menu.diagnostics.fileSizeBytes)} />
        <Fact label="Splat Count" value={formatCount(menu.diagnostics.splatCount)} />
      </dl>

      <label className="desktop-hud__select-label" htmlFor="scene-select">
        Load a Reality
      </label>
      <select
        className="desktop-hud__select"
        id="scene-select"
        onChange={(event) => menu.selectScene(event.currentTarget.value)}
        value={menu.selectedSceneId ?? ""}
      >
        {scenes.map((scene) => (
          <option key={scene.id} value={scene.id}>
            {scene.label}
          </option>
        ))}
      </select>

      <div className="desktop-hud__actions">
        <button type="button" onClick={menu.loadPreviousScene}>
          Previous
        </button>
        <button type="button" onClick={menu.loadSelectedScene}>
          Load Selected
        </button>
        <button type="button" onClick={menu.loadNextScene}>
          Next
        </button>
      </div>

      <button className="desktop-hud__xr-button" type="button" onClick={onEnterVr}>
        Enter immersive VR
      </button>
    </aside>
  );
}

interface FactProps {
  readonly label: string;
  readonly value: string;
}

function Fact({ label, value }: FactProps) {
  return (
    <div className="desktop-hud__fact">
      <dt>{label}</dt>
      <dd>{value}</dd>
    </div>
  );
}

function formatBytes(value: number | null): string {
  if (value === null) {
    return "unknown";
  }
  return `${(value / 1024 / 1024).toFixed(1)} MB`;
}

function formatCount(value: number | null): string {
  return value === null ? "unknown" : value.toLocaleString();
}
