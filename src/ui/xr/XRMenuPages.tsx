import { Text } from "@react-three/drei";
import { useState } from "react";
import { QUEST_TARGET_FPS } from "../../performance/performanceDefaults";
import { usePerformanceSnapshot } from "../../performance/performanceSnapshotStore";
import type { PerformanceDiagnosticsState } from "../../performance/performanceTypes";
import { SCENE_ANCHOR_FIELDS, clampAnchorFieldValue } from "../../sceneAnchor/sceneAnchorFields";
import type { SceneAnchorState } from "../../sceneAnchor/sceneAnchorTypes";
import { readSceneAssetMode, selectSceneAssetUrl } from "../../services/sceneAssetSelection";
import { loadSceneSettingsDeck, saveSceneSettings } from "../../services/sceneSettingsService";
import type { SceneDefinition } from "../../types/scene";
import { XRButton } from "./XRButton";
import { XRSlider } from "./XRSlider";
import type { XRMenuState } from "./useXRMenu";
import { XR_UI_RENDER_ORDER, XR_UI_TEXT_MATERIAL_PROPS } from "./xrUiRendering";

export function MainMenuPage({
  currentScene,
  menu,
  nextScene,
  onAnchor,
  onAudio,
  onEffects,
  onExitVr,
  onImportScene,
  onMorph,
  onPerformance,
  previousScene,
  statusLabel,
}: {
  readonly currentScene: SceneDefinition | null;
  readonly menu: XRMenuState;
  readonly nextScene: SceneDefinition | null;
  readonly onAnchor: () => void;
  readonly onAudio: () => void;
  readonly onEffects: () => void;
  readonly onExitVr: () => void;
  readonly onImportScene: () => void;
  readonly onMorph: () => void;
  readonly onPerformance: () => void;
  readonly previousScene: SceneDefinition | null;
  readonly statusLabel: string;
}) {
  return (
    <>
      <Text
        anchorX="left"
        anchorY="top"
        color="#d7dfe6"
        fontSize={0.024}
        lineHeight={1.1}
        {...XR_UI_TEXT_MATERIAL_PROPS}
        maxWidth={0.72}
        position={[-0.38, 0.17, 0.02]}
        renderOrder={XR_UI_RENDER_ORDER + 3}
      >
        {compactStatus(statusLabel)}
      </Text>
      <MetricField
        label="Current"
        position={[-0.38, 0.05, 0.03]}
        value={currentScene?.label ?? "None"}
      />
      <MetricField
        label="Prev"
        position={[-0.38, -0.03, 0.03]}
        value={previousScene?.label ?? "None"}
      />
      <MetricField
        label="Next"
        position={[-0.38, -0.11, 0.03]}
        value={nextScene?.label ?? "None"}
      />
      <XRButton
        fontSize={0.024}
        height={0.08}
        label="Previous"
        onActivate={menu.loadPreviousScene}
        position={[-0.28, -0.22, 0.025]}
        width={0.25}
      />
      <XRButton
        fontSize={0.024}
        height={0.08}
        label="Hide"
        onActivate={menu.close}
        position={[0, -0.22, 0.025]}
        width={0.22}
      />
      <XRButton
        fontSize={0.024}
        height={0.08}
        label="Next"
        onActivate={menu.loadNextScene}
        position={[0.28, -0.22, 0.025]}
        width={0.25}
      />
      <XRButton
        fontSize={0.018}
        height={0.075}
        label="Rendering & Perf"
        onActivate={onPerformance}
        position={[-0.24, -0.325, 0.025]}
        width={0.31}
      />
      <XRButton
        fontSize={0.018}
        height={0.075}
        label="Scene Alignment"
        onActivate={onAnchor}
        position={[0.13, -0.325, 0.025]}
        width={0.31}
      />
      <XRButton
        fontSize={0.019}
        height={0.075}
        label="Audio"
        onActivate={onAudio}
        position={[-0.24, -0.495, 0.025]}
        width={0.28}
      />
      <XRButton
        fontSize={0.019}
        height={0.075}
        label="Displacement Effects"
        onActivate={onEffects}
        position={[-0.24, -0.415, 0.025]}
        width={0.28}
      />
      <XRButton
        fontSize={0.019}
        height={0.075}
        label="Morph"
        onActivate={onMorph}
        position={[0.08, -0.415, 0.025]}
        width={0.18}
      />
      <XRButton
        fontSize={0.019}
        height={0.075}
        label="Exit VR"
        onActivate={onExitVr}
        position={[0.31, -0.495, 0.025]}
        width={0.18}
      />
      <XRButton
        fontSize={0.019}
        height={0.075}
        label="Import"
        onActivate={onImportScene}
        position={[0.31, -0.415, 0.025]}
        width={0.18}
      />
    </>
  );
}

export function PerformanceMenuPage({
  currentScene,
  onBack,
  performance,
}: {
  readonly currentScene: SceneDefinition | null;
  readonly onBack: () => void;
  readonly performance: PerformanceDiagnosticsState;
}) {
  const snapshot = usePerformanceSnapshot(performance.snapshotStore);
  const settings = performance.settings;
  const fpsColor = snapshot.fps >= QUEST_TARGET_FPS ? "#8cffb1" : "#ff6f75";
  const lodIsActive = Boolean(
    settings.lodEnabled && currentScene?.lod && !settings.forceLowResolution,
  );
  const lodColor = lodIsActive ? "#8cffb1" : "#ff6f75";
  const foveationColor =
    snapshot.xrFoveationActive === null
      ? "#f3f5f7"
      : snapshot.xrFoveationActive
        ? "#8cffb1"
        : "#ff6f75";
  const activeAssetName = currentScene
    ? readFileName(selectSceneAssetUrl(currentScene, settings))
    : "None";
  const leftMetrics = [
    ["FPS", `${Math.round(snapshot.fps)} / ${snapshot.fps30sAverage.toFixed(1)} avg`, fpsColor],
    ["Frame", `${snapshot.frameTimeMs.toFixed(1)} ms`],
    ["Controls", `${snapshot.controlsUpdateMs.toFixed(2)} ms`],
    ["Render", `${snapshot.renderBoundaryMs.toFixed(1)} ms`],
    ["Draw", `${formatCount(snapshot.drawCalls)} calls`],
    ["Prims", formatCount(snapshot.gpuPrimitives)],
    ["Points", formatCount(snapshot.points)],
  ] as const;
  const rightMetrics = [
    ["Asset", activeAssetName],
    ["Splats", `${formatCount(snapshot.mountedSplatAssets)} mounted`],
    ["Textures", formatCount(snapshot.textures)],
    ["Geoms", formatCount(snapshot.geometries)],
    ["Pixel", snapshot.pixelRatio.toFixed(2)],
    ["Mode", currentScene ? readSceneAssetMode(currentScene, settings) : "None"],
    ["Canvas", `${snapshot.canvasWidth} x ${snapshot.canvasHeight}`],
    ["LoD", lodIsActive ? "active" : "off", lodColor],
    [
      "Foveation",
      snapshot.xrFoveationActive === null
        ? "unknown"
        : `${snapshot.xrFoveationActive ? "on" : "off"} ${
            snapshot.xrFoveation === null ? "" : snapshot.xrFoveation.toFixed(2)
          }`,
      foveationColor,
    ],
    [
      "Load",
      snapshot.lastSceneLoadMs === null ? "unknown" : `${Math.round(snapshot.lastSceneLoadMs)} ms`,
    ],
  ] as const;

  return (
    <>
      {leftMetrics.map(([label, value, color], index) => (
        <MetricField
          compact
          key={label}
          label={label}
          position={[-0.39, 0.14 - index * 0.05, 0.03]}
          value={value}
          {...(color ? { color } : {})}
        />
      ))}
      {rightMetrics.map(([label, value, color], index) => (
        <MetricField
          compact
          key={label}
          label={label}
          position={[0.04, 0.14 - index * 0.05, 0.03]}
          value={value}
          {...(color ? { color } : {})}
        />
      ))}
      <XRButton
        fontSize={0.017}
        height={0.075}
        label={settings.forceHighResolution ? "Force HR Enabled" : "Force HR Disabled"}
        onActivate={() => performance.setForceHighResolution(!settings.forceHighResolution)}
        position={[-0.33, -0.31, 0.025]}
        selected={settings.forceHighResolution}
        width={0.18}
      />
      <XRButton
        fontSize={0.017}
        height={0.075}
        label={settings.lodEnabled ? "LoD Requested" : "LoD Not Requested"}
        onActivate={() => performance.setLodEnabled(!settings.lodEnabled)}
        position={[-0.13, -0.31, 0.025]}
        selected={settings.lodEnabled}
        width={0.14}
      />
      <XRButton
        fontSize={0.017}
        height={0.075}
        label={settings.forceLowResolution ? "Force LR Enabled" : "Force LR Disabled"}
        onActivate={() => performance.setForceLowResolution(!settings.forceLowResolution)}
        position={[0.05, -0.31, 0.025]}
        selected={settings.forceLowResolution}
        width={0.18}
      />
      <XRButton
        fontSize={0.015}
        height={0.075}
        label={settings.xrFoveationEnabled ? "Foveation Enabled" : "Foveation Disabled"}
        onActivate={() => performance.setXrFoveationEnabled(!settings.xrFoveationEnabled)}
        position={[0.25, -0.31, 0.025]}
        selected={settings.xrFoveationEnabled}
        width={0.18}
      />
      <XRButton
        fontSize={0.018}
        height={0.075}
        label="Back"
        onActivate={onBack}
        position={[0.43, -0.31, 0.025]}
        width={0.12}
      />
    </>
  );
}

export function AnchorMenuPage({
  currentScene,
  onBack,
  sceneAnchor,
  scenes,
}: {
  readonly currentScene: SceneDefinition | null;
  readonly onBack: () => void;
  readonly sceneAnchor: SceneAnchorState;
  readonly scenes: readonly SceneDefinition[];
}) {
  const [status, setStatus] = useState<string | null>(null);
  const offset = sceneAnchor.offset;

  async function handleSaveSettings() {
    if (!currentScene) {
      setStatus("No scene");
      return;
    }

    try {
      await saveSceneSettings(currentScene, {
        anchorPoint: sceneAnchor.anchorPoint,
        offset,
        viewAnchor: sceneAnchor.viewAnchor,
      });
      setStatus("Saved");
    } catch (error) {
      setStatus(readErrorLabel(error));
    }
  }

  async function handleLoadSettings() {
    if (scenes.length === 0) {
      setStatus("No scenes");
      return;
    }

    try {
      const result = await loadSceneSettingsDeck(scenes);
      sceneAnchor.applySceneSettings(result.settingsBySceneId);
      setStatus(`Loaded ${result.loadedCount}`);
    } catch (error) {
      setStatus(readErrorLabel(error));
    }
  }

  return (
    <>
      <MetricField label="Settings" position={[-0.38, 0.16, 0.03]} value={status ?? "unsaved"} />
      {SCENE_ANCHOR_FIELDS.map((definition, index) => (
        <XRSlider
          key={definition.field}
          label={definition.label}
          max={definition.max}
          min={definition.min}
          onChange={(value) =>
            sceneAnchor.setAnchorValue(definition.field, clampAnchorFieldValue(value, definition))
          }
          position={[0, 0.1 - index * 0.04, 0.03]}
          step={definition.step}
          value={offset[definition.field]}
          width={0.72}
        />
      ))}
      <XRSlider
        label="VR → MR Opacity"
        max={1}
        min={0}
        onChange={sceneAnchor.setMrOpacityPreview}
        position={[0, -0.18, 0.03]}
        step={0.01}
        value={sceneAnchor.mrOpacityPreview}
        width={0.72}
      />
      <XRButton
        fontSize={0.012}
        height={0.055}
        label="Set View as Anchor Point"
        onActivate={sceneAnchor.requestSetAlignmentFromView}
        position={[-0.25, -0.27, 0.025]}
        width={0.36}
      />
      <XRButton
        fontSize={0.012}
        height={0.055}
        label="Reset View to Anchor"
        onActivate={sceneAnchor.requestResetViewToAnchor}
        position={[0.13, -0.27, 0.025]}
        width={0.32}
      />
      <XRButton
        fontSize={0.012}
        height={0.055}
        label={sceneAnchor.debugEnabled ? "Scene Debug On" : "Scene Debug Off"}
        onActivate={() => sceneAnchor.setDebugEnabled(!sceneAnchor.debugEnabled)}
        position={[0, -0.34, 0.025]}
        selected={sceneAnchor.debugEnabled}
        width={0.36}
      />
      <XRButton
        fontSize={0.012}
        height={0.055}
        label="Save Alignment"
        onActivate={handleSaveSettings}
        position={[-0.25, -0.41, 0.025]}
        width={0.34}
      />
      <XRButton
        fontSize={0.012}
        height={0.055}
        label="Load .JSON"
        onActivate={handleLoadSettings}
        position={[0.12, -0.41, 0.025]}
        width={0.34}
      />
      <XRButton
        fontSize={0.019}
        height={0.055}
        label="Back"
        onActivate={onBack}
        position={[0.38, -0.41, 0.025]}
        width={0.15}
      />
    </>
  );
}

function MetricField({
  color = "#f3f5f7",
  compact = false,
  label,
  position,
  value,
}: {
  readonly color?: string;
  readonly compact?: boolean;
  readonly label: string;
  readonly position: [number, number, number];
  readonly value: string;
}) {
  return (
    <group position={position}>
      <Text
        anchorX="left"
        anchorY="middle"
        color="#90a1b2"
        fontSize={compact ? 0.016 : 0.021}
        {...XR_UI_TEXT_MATERIAL_PROPS}
        maxWidth={compact ? 0.1 : 0.16}
        renderOrder={XR_UI_RENDER_ORDER + 3}
      >
        {label}
      </Text>
      <Text
        anchorX="left"
        anchorY="middle"
        color={color}
        fontSize={compact ? 0.018 : 0.025}
        {...XR_UI_TEXT_MATERIAL_PROPS}
        maxWidth={compact ? 0.28 : 0.5}
        position={[compact ? 0.105 : 0.18, 0, 0]}
        renderOrder={XR_UI_RENDER_ORDER + 3}
      >
        {value}
      </Text>
    </group>
  );
}

function formatCount(value: number | null): string {
  return value === null ? "unknown" : value.toLocaleString();
}

function readFileName(sourceUrl: string): string {
  return sourceUrl.split("/").pop() ?? sourceUrl;
}

function compactStatus(value: string): string {
  return value.length > 58 ? `${value.slice(0, 55)}...` : value;
}

function fixed(value: number): string {
  return value.toFixed(2);
}

function readErrorLabel(error: unknown): string {
  if (error instanceof Error) {
    return error.message.slice(0, 24);
  }
  return "Error";
}
