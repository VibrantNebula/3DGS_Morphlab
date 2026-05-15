import { useState } from "react";
import type { SceneAnchorOffset, SceneAnchorState } from "../../sceneAnchor/sceneAnchorTypes";
import { loadSceneSettings, saveSceneSettings } from "../../services/sceneSettingsService";
import type { SceneDefinition } from "../../types/scene";

const ANCHOR_FIELDS: readonly {
  readonly field: keyof SceneAnchorOffset;
  readonly label: string;
  readonly max: number;
  readonly min: number;
  readonly step: number;
}[] = [
  { field: "xMeters", label: "X", max: 20, min: -20, step: 0.01 },
  { field: "yMeters", label: "Y", max: 20, min: -20, step: 0.01 },
  { field: "zMeters", label: "Z", max: 20, min: -20, step: 0.01 },
  { field: "yawDegrees", label: "Yaw", max: 180, min: -180, step: 0.1 },
  { field: "pitchDegrees", label: "Pitch", max: 180, min: -180, step: 0.1 },
  { field: "rollDegrees", label: "Roll", max: 180, min: -180, step: 0.1 },
];

export interface SceneAnchorPanelProps {
  readonly currentScene: SceneDefinition | null;
  readonly sceneAnchor: SceneAnchorState;
}

export function SceneAnchorPanel({ currentScene, sceneAnchor }: SceneAnchorPanelProps) {
  const viewAnchor = sceneAnchor.viewAnchor;
  const [settingsStatus, setSettingsStatus] = useState<string | null>(null);

  async function handleSaveSettings() {
    if (!currentScene) {
      setSettingsStatus("No active scene to save.");
      return;
    }

    try {
      await saveSceneSettings(currentScene, {
        offset: sceneAnchor.offset,
        viewAnchor,
      });
      setSettingsStatus(`Saved ${currentScene.id}/scene.json.`);
    } catch (error) {
      setSettingsStatus(readErrorMessage(error, "Could not save scene settings."));
    }
  }

  async function handleLoadSettings() {
    if (!currentScene) {
      setSettingsStatus("No active scene to load.");
      return;
    }

    try {
      const settings = await loadSceneSettings(currentScene);
      sceneAnchor.updateAnchor(settings.offset);
      sceneAnchor.setViewAnchor(settings.viewAnchor);
      setSettingsStatus(`Loaded ${currentScene.id}/scene.json.`);
    } catch (error) {
      setSettingsStatus(readErrorMessage(error, "Could not load scene settings."));
    }
  }

  return (
    <details className="desktop-hud__details">
      <summary>Scene Anchor Offset</summary>
      <div className="anchor-panel">
        <div className="anchor-panel__actions">
          <button type="button" onClick={sceneAnchor.requestSetHomeAnchor}>
            Set Scene Anchorpoint
          </button>
          <button type="button" onClick={sceneAnchor.requestResetViewToAnchor}>
            Reset viewpoint / HMD
          </button>
          <button type="button" onClick={sceneAnchor.resetAnchor}>
            Reset anchor
          </button>
          <button type="button" onClick={handleSaveSettings}>
            Change settings
          </button>
          <button type="button" onClick={handleLoadSettings}>
            Load saved settings
          </button>
        </div>
        <div className="anchor-panel__grid">
          {ANCHOR_FIELDS.map((item) => (
            <AnchorNumberInput
              key={item.field}
              field={item.field}
              label={item.label}
              max={item.max}
              min={item.min}
              offset={sceneAnchor.offset}
              onChange={sceneAnchor.setAnchorValue}
              step={item.step}
            />
          ))}
        </div>
        <p className="anchor-panel__note">
          {viewAnchor
            ? `Saved Scene Anchorpoint: ${viewAnchor.position
                .map((value) => value.toFixed(2))
                .join(", ")} at yaw ${viewAnchor.yawDegrees.toFixed(1)} deg. `
            : "No Scene Anchorpoint saved yet. "}
          Each reality keeps its own manual offset and saved viewpoint. Set Scene Anchorpoint saves
          the current head or camera position and yaw for that reality. Reset viewpoint / HMD
          returns to it without preserving HMD pitch or roll.
        </p>
        {settingsStatus ? <p className="anchor-panel__note">{settingsStatus}</p> : null}
      </div>
    </details>
  );
}

function readErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof Error) {
    return error.message;
  }
  return fallback;
}

interface AnchorNumberInputProps {
  readonly field: keyof SceneAnchorOffset;
  readonly label: string;
  readonly max: number;
  readonly min: number;
  readonly offset: SceneAnchorOffset;
  readonly onChange: (field: keyof SceneAnchorOffset, value: number) => void;
  readonly step: number;
}

function AnchorNumberInput({
  field,
  label,
  max,
  min,
  offset,
  onChange,
  step,
}: AnchorNumberInputProps) {
  return (
    <label className="anchor-panel__field">
      <span>{label}</span>
      <input
        max={max}
        min={min}
        onChange={(event) => onChange(field, event.currentTarget.valueAsNumber)}
        step={step}
        type="number"
        value={offset[field]}
      />
    </label>
  );
}
