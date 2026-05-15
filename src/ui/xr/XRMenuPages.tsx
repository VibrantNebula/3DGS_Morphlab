import { Text } from "@react-three/drei";
import { useState } from "react";
import { QUEST_TARGET_FPS } from "../../performance/performanceDefaults";
import type { PerformanceDiagnosticsState } from "../../performance/performanceTypes";
import { SCENE_ANCHOR_FIELDS, clampAnchorFieldValue } from "../../sceneAnchor/sceneAnchorFields";
import type { SceneAnchorState } from "../../sceneAnchor/sceneAnchorTypes";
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
  onExitVr,
  onPerformance,
  previousScene,
  statusLabel,
}: {
  readonly currentScene: SceneDefinition | null;
  readonly menu: XRMenuState;
  readonly nextScene: SceneDefinition | null;
  readonly onAnchor: () => void;
  readonly onExitVr: () => void;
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
        fontSize={0.02}
        height={0.075}
        label="Rendering & Perf"
        onActivate={onPerformance}
        position={[-0.23, -0.32, 0.025]}
        width={0.3}
      />
      <XRButton
        fontSize={0.02}
        height={0.075}
        label="Scene Alignment"
        onActivate={onAnchor}
        position={[0.1, -0.32, 0.025]}
        width={0.3}
      />
      <XRButton
        fontSize={0.02}
        height={0.075}
        label="Exit VR"
        onActivate={onExitVr}
        position={[0.35, -0.32, 0.025]}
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
  const snapshot = performance.snapshot;
  const settings = performance.settings;
  const fpsColor = snapshot.fps >= QUEST_TARGET_FPS ? "#8cffb1" : "#ff6f75";
  const activeAssetName = currentScene
    ? readFileName(
        settings.forceHighResolution
          ? currentScene.assets.highResolutionUrl
          : currentScene.assets.lowResolutionUrl,
      )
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
    ["Canvas", `${snapshot.canvasWidth} x ${snapshot.canvasHeight}`],
    ["HR", settings.forceHighResolution ? "forced" : "off"],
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
      {rightMetrics.map(([label, value], index) => (
        <MetricField
          compact
          key={label}
          label={label}
          position={[0.04, 0.14 - index * 0.05, 0.03]}
          value={value}
        />
      ))}
      <XRButton
        fontSize={0.017}
        height={0.075}
        label="Force HR"
        onActivate={() => performance.setForceHighResolution(!settings.forceHighResolution)}
        position={[-0.33, -0.31, 0.025]}
        selected={settings.forceHighResolution}
        width={0.18}
      />
      <XRButton
        fontSize={0.017}
        height={0.075}
        label="FPS"
        onActivate={() => performance.setShowFpsOverlay(!settings.showFpsOverlay)}
        position={[-0.11, -0.31, 0.025]}
        selected={settings.showFpsOverlay}
        width={0.16}
      />
      <XRButton
        fontSize={0.022}
        height={0.075}
        label="1.0x"
        onActivate={() => performance.setRendererPixelRatio(1)}
        position={[0.1, -0.31, 0.025]}
        selected={Math.abs(settings.rendererPixelRatio - 1) < 0.01}
        width={0.16}
      />
      <XRButton
        fontSize={0.022}
        height={0.075}
        label="Back"
        onActivate={onBack}
        position={[0.31, -0.31, 0.025]}
        width={0.18}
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
