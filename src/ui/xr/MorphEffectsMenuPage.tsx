import { Text } from "@react-three/drei";
import type { TimelinePlaybackMode } from "../../animation/timeline";
import {
  SCENE_EFFECT_RADIUS_MAX_METERS,
  SCENE_EFFECT_RADIUS_MIN_METERS,
} from "../../config/effectScale";
import type { MorphEffectsState } from "../../morphEffects/morphEffectTypes";
import { useMorphEffectSettings } from "../../morphEffects/useMorphEffects";
import type { SceneDefinition } from "../../types/scene";
import { readFractalRevealToggleLabel, readMorphToggleLabel } from "../productTerminology";
import { XRButton } from "./XRButton";
import { XRSlider } from "./XRSlider";
import { XR_UI_RENDER_ORDER, XR_UI_TEXT_MATERIAL_PROPS } from "./xrUiRendering";

export function MorphEffectsMenuPage({
  currentScene,
  morphEffects,
  onBack,
  onImportScene,
  scenes,
}: {
  readonly currentScene: SceneDefinition | null;
  readonly morphEffects: MorphEffectsState;
  readonly onBack: () => void;
  readonly onImportScene: () => void;
  readonly scenes: readonly SceneDefinition[];
}) {
  const settings = useMorphEffectSettings(morphEffects);
  const targetScene = scenes.find((scene) => scene.id === settings.targetSceneId) ?? null;
  const targetRealityIsSelected = Boolean(targetScene);

  function selectAdjacentTarget(direction: 1 | -1) {
    const selectableScenes = scenes.filter(
      (scene) => settings.sourceMode === "black" || scene.id !== currentScene?.id,
    );
    if (selectableScenes.length === 0) {
      return;
    }

    const currentIndex = selectableScenes.findIndex((scene) => scene.id === settings.targetSceneId);
    const safeIndex = currentIndex >= 0 ? currentIndex : 0;
    const nextIndex = (safeIndex + direction + selectableScenes.length) % selectableScenes.length;
    const nextScene = selectableScenes[nextIndex];
    if (nextScene) {
      morphEffects.setValue("targetSceneId", nextScene.id);
    }
  }

  return (
    <>
      <MetricField
        label="Target"
        position={[-0.38, 0.16, 0.03]}
        value={targetScene?.label ?? "Choose target"}
      />
      <MetricField
        label="Scene Blend"
        position={[-0.38, 0.08, 0.03]}
        value={`${(settings.progress * 100).toFixed(0)}%`}
      />
      {!targetRealityIsSelected ? (
        <Text
          anchorX="left"
          anchorY="middle"
          color="#ff6f75"
          fontSize={0.017}
          {...XR_UI_TEXT_MATERIAL_PROPS}
          maxWidth={0.5}
          position={[-0.38, 0.02, 0.03]}
          renderOrder={XR_UI_RENDER_ORDER + 3}
        >
          Target Reality Not Selected
        </Text>
      ) : null}
      <XRButton
        fontSize={0.017}
        height={0.06}
        label={readMorphToggleLabel(settings.enabled)}
        onActivate={() => morphEffects.setValue("enabled", !settings.enabled)}
        position={[-0.27, -0.01, 0.025]}
        selected={settings.enabled}
        width={0.22}
      />
      <XRButton
        fontSize={0.013}
        height={0.06}
        label={readFractalRevealToggleLabel(settings.sourceMode === "black")}
        onActivate={() =>
          morphEffects.setValue("sourceMode", settings.sourceMode === "black" ? "scene" : "black")
        }
        position={[-0.27, -0.095, 0.025]}
        selected={settings.sourceMode === "black"}
        width={0.22}
      />
      <XRButton
        fontSize={0.017}
        height={0.06}
        label={settings.playbackMode === "play" ? "Pause" : "Play"}
        onActivate={settings.playbackMode === "play" ? morphEffects.pause : morphEffects.play}
        position={[-0.02, -0.01, 0.025]}
        selected={settings.playbackMode === "play"}
        disabled={!targetRealityIsSelected}
        width={0.18}
      />
      <XRButton
        fontSize={0.016}
        height={0.06}
        label="Reset"
        onActivate={morphEffects.reset}
        position={[0.2, -0.01, 0.025]}
        width={0.17}
      />
      <XRButton
        fontSize={0.016}
        height={0.06}
        label="Import Scene"
        onActivate={onImportScene}
        position={[0.2, -0.095, 0.025]}
        width={0.24}
      />
      <XRButton
        fontSize={0.021}
        height={0.06}
        label="← Target"
        onActivate={() => selectAdjacentTarget(-1)}
        position={[-0.27, -0.16, 0.025]}
        width={0.24}
      />
      <XRButton
        fontSize={0.021}
        height={0.06}
        label="Target →"
        onActivate={() => selectAdjacentTarget(1)}
        position={[0, -0.16, 0.025]}
        width={0.24}
      />
      <XRButton
        fontSize={0.015}
        height={0.055}
        label={`Playback ${readPlaybackModeLabel(settings.playbackCurve)}`}
        onActivate={() =>
          morphEffects.setValue("playbackCurve", readNextPlaybackMode(settings.playbackCurve))
        }
        position={[0.27, -0.16, 0.025]}
        selected={settings.playbackCurve !== "once"}
        width={0.25}
      />
      <XRSlider
        label="Transition Progress"
        max={1}
        min={0}
        onChange={morphEffects.seekProgress}
        position={[0, -0.245, 0.03]}
        step={0.01}
        value={settings.progress}
        width={0.72}
      />
      <XRSlider
        label="Radius"
        max={SCENE_EFFECT_RADIUS_MAX_METERS}
        min={SCENE_EFFECT_RADIUS_MIN_METERS}
        onChange={(value) => morphEffects.setValue("radiusMeters", value)}
        position={[0, -0.315, 0.03]}
        step={0.05}
        value={settings.radiusMeters}
        width={0.72}
      />
      <XRSlider
        label="Softness"
        max={4}
        min={0.01}
        onChange={(value) => morphEffects.setValue("softnessMeters", value)}
        position={[0, -0.385, 0.03]}
        step={0.01}
        value={settings.softnessMeters}
        width={0.72}
      />
      <XRSlider
        label="Paused Motion"
        max={3}
        min={0}
        onChange={(value) => morphEffects.setValue("idleAnimationAmount", value)}
        position={[0, -0.455, 0.03]}
        step={0.05}
        value={settings.idleAnimationAmount}
        width={0.72}
      />
      <XRButton
        fontSize={0.014}
        height={0.055}
        label={settings.assetMode === "forceLR" ? "Force LR Enabled" : "Force LR Disabled"}
        onActivate={() =>
          morphEffects.setValue(
            "assetMode",
            settings.assetMode === "forceLR" ? "performance" : "forceLR",
          )
        }
        position={[-0.24, -0.535, 0.025]}
        selected={settings.assetMode === "forceLR"}
        width={0.27}
      />
      <XRButton
        fontSize={0.014}
        height={0.055}
        label={settings.debugField ? "Debug Enabled" : "Debug Disabled"}
        onActivate={() => morphEffects.setValue("debugField", !settings.debugField)}
        position={[0.08, -0.535, 0.025]}
        selected={settings.debugField}
        width={0.23}
      />
      <XRButton
        fontSize={0.013}
        height={0.055}
        label={settings.reverseFractalDirection ? "Reverse On" : "Reverse Off"}
        onActivate={() =>
          morphEffects.setValue("reverseFractalDirection", !settings.reverseFractalDirection)
        }
        position={[0.08, -0.6, 0.025]}
        selected={settings.reverseFractalDirection}
        width={0.23}
      />
      <XRButton
        fontSize={0.019}
        height={0.06}
        label="Back"
        onActivate={onBack}
        position={[0.32, -0.6, 0.025]}
        width={0.16}
      />
    </>
  );
}

function readNextPlaybackMode(mode: TimelinePlaybackMode): TimelinePlaybackMode {
  switch (mode) {
    case "once":
      return "cosineLoop";
    case "cosineLoop":
      return "boomerang";
    case "boomerang":
      return "seamlessLoop";
    case "seamlessLoop":
      return "loop";
    case "loop":
      return "once";
  }
}

function readPlaybackModeLabel(mode: TimelinePlaybackMode): string {
  switch (mode) {
    case "once":
      return "Linear";
    case "cosineLoop":
      return "Cosine";
    case "boomerang":
      return "Boomerang";
    case "seamlessLoop":
      return "Seamless";
    case "loop":
      return "Loop";
  }
}

function MetricField({
  label,
  position,
  value,
}: {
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
        fontSize={0.021}
        {...XR_UI_TEXT_MATERIAL_PROPS}
        maxWidth={0.16}
        renderOrder={XR_UI_RENDER_ORDER + 3}
      >
        {label}
      </Text>
      <Text
        anchorX="left"
        anchorY="middle"
        color="#f3f5f7"
        fontSize={0.023}
        {...XR_UI_TEXT_MATERIAL_PROPS}
        maxWidth={0.52}
        position={[0.18, 0, 0]}
        renderOrder={XR_UI_RENDER_ORDER + 3}
      >
        {value}
      </Text>
    </group>
  );
}
