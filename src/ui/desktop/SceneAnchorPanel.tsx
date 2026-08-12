import { useState } from "react";
import {
  SCENE_ANCHOR_FIELDS,
  type SceneAnchorFieldDefinition,
  clampAnchorFieldValue,
} from "../../sceneAnchor/sceneAnchorFields";
import type { SceneAnchorOffset, SceneAnchorState } from "../../sceneAnchor/sceneAnchorTypes";
import { loadSceneSettingsDeck, saveSceneSettings } from "../../services/sceneSettingsService";
import type { SceneDefinition } from "../../types/scene";

export interface SceneAnchorPanelProps {
  readonly currentScene: SceneDefinition | null;
  readonly onOpen?: ((details: HTMLDetailsElement) => void) | undefined;
  readonly sceneAnchor: SceneAnchorState;
  readonly scenes: readonly SceneDefinition[];
}

export function SceneAnchorPanel({
  currentScene,
  onOpen,
  sceneAnchor,
  scenes,
}: SceneAnchorPanelProps) {
  const anchorPoint = sceneAnchor.anchorPoint;
  const [settingsStatus, setSettingsStatus] = useState<string | null>(null);

  async function handleSaveSettings() {
    if (!currentScene) {
      setSettingsStatus("No active scene to save.");
      return;
    }

    try {
      await saveSceneSettings(currentScene, {
        anchorPoint,
        offset: sceneAnchor.offset,
        viewAnchor: sceneAnchor.viewAnchor,
      });
      setSettingsStatus(`Saved ${currentScene.id}/scene.json.`);
    } catch (error) {
      setSettingsStatus(readErrorMessage(error, "Could not save scene settings."));
    }
  }

  async function handleLoadSettings() {
    if (scenes.length === 0) {
      setSettingsStatus("No configured scenes to load.");
      return;
    }

    try {
      const result = await loadSceneSettingsDeck(scenes);
      sceneAnchor.applySceneSettings(result.settingsBySceneId);
      setSettingsStatus(
        `Loaded ${result.loadedCount} alignment .JSON file(s); ${result.missingCount} missing.`,
      );
    } catch (error) {
      setSettingsStatus(readErrorMessage(error, "Could not load scene settings."));
    }
  }

  return (
    <details
      className="desktop-hud__details"
      onToggle={(event) => {
        if (event.currentTarget.open) onOpen?.(event.currentTarget);
      }}
    >
      <summary>Scene Alignment</summary>
      <div className="anchor-panel">
        <div className="anchor-panel__actions">
          <button type="button" onClick={sceneAnchor.requestSetAlignmentFromView}>
            Set Current View as Anchor Point
          </button>
          <button type="button" onClick={sceneAnchor.requestResetViewToAnchor}>
            Reset Viewport / HMD to Anchor Point
          </button>
          <button type="button" onClick={sceneAnchor.resetAnchor}>
            Reset Anchor to Scene Default
          </button>
          <button type="button" onClick={handleSaveSettings}>
            Save Scene Alignment to .JSON
          </button>
          <button type="button" onClick={handleLoadSettings}>
            Load Alignment from .JSON
          </button>
          <button
            type="button"
            onClick={() => sceneAnchor.setDebugEnabled(!sceneAnchor.debugEnabled)}
          >
            {sceneAnchor.debugEnabled ? "Scene Debug On" : "Scene Debug Off"}
          </button>
        </div>
        <div className="anchor-panel__grid">
          {SCENE_ANCHOR_FIELDS.map((item) => (
            <AnchorSlider
              definition={item}
              key={item.field}
              offset={sceneAnchor.offset}
              onChange={sceneAnchor.setAnchorValue}
            />
          ))}
          <label className="anchor-panel__field">
            <span>
              VR → MR Opacity <strong>{sceneAnchor.mrOpacityPreview.toFixed(2)}</strong>
            </span>
            <input
              max={1}
              min={0}
              onChange={(event) =>
                sceneAnchor.setMrOpacityPreview(event.currentTarget.valueAsNumber)
              }
              step={0.01}
              type="range"
              value={sceneAnchor.mrOpacityPreview}
            />
            <input
              disabled
              max={1}
              min={0}
              step={0.01}
              type="number"
              value={sceneAnchor.mrOpacityPreview}
            />
          </label>
        </div>
        <p className="anchor-panel__note">
          {anchorPoint
            ? `Saved Anchor Point: ${anchorPoint.position
                .map((value) => value.toFixed(2))
                .join(", ")} at yaw ${anchorPoint.yawDegrees.toFixed(1)} deg. `
            : "No Anchor Point saved yet. "}
          Alignment controls move, rotate, and scale the current reality. Set Current View as Anchor
          Point saves the current head or camera position and yaw. Reset Viewport / HMD returns to
          that point; Reset Anchor to Scene Default clears alignment and returns the camera to scene
          origin.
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

interface AnchorSliderProps {
  readonly definition: SceneAnchorFieldDefinition;
  readonly offset: SceneAnchorOffset;
  readonly onChange: (field: keyof SceneAnchorOffset, value: number) => void;
}

function AnchorSlider({ definition, offset, onChange }: AnchorSliderProps) {
  const value = offset[definition.field];

  function updateValue(rawValue: number) {
    onChange(definition.field, clampAnchorFieldValue(rawValue, definition));
  }

  return (
    <label className="anchor-panel__field">
      <span>
        {definition.label} <strong>{formatAnchorValue(value)}</strong>
      </span>
      <input
        max={definition.max}
        min={definition.min}
        onChange={(event) => updateValue(event.currentTarget.valueAsNumber)}
        step={definition.step}
        type="range"
        value={value}
      />
      <input
        max={definition.max}
        min={definition.min}
        onChange={(event) => updateValue(event.currentTarget.valueAsNumber)}
        step={definition.step}
        type="number"
        value={value}
      />
    </label>
  );
}

function formatAnchorValue(value: number): string {
  return value.toFixed(2);
}
