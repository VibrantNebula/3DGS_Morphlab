import { Text } from "@react-three/drei";
import type { AudioReactiveEffectMode, AudioReactivityState } from "../../audio/audioReactiveTypes";
import { useAudioReactiveSnapshot } from "../../audio/useAudioReactivity";
import {
  LOCAL_EFFECT_RADIUS_MAX_METERS,
  LOCAL_EFFECT_RADIUS_MIN_METERS,
} from "../../config/effectScale";
import { XRButton } from "./XRButton";
import { XRSlider } from "./XRSlider";
import { XR_UI_RENDER_ORDER, XR_UI_TEXT_MATERIAL_PROPS } from "./xrUiRendering";

const EFFECT_MODES: readonly AudioReactiveEffectMode[] = [
  "cymaticsRipple",
  "displacementPulse",
  "splatMelt",
  "frequencyGate",
];

export function AudioReactivityMenuPage({
  audio,
  onBack,
}: {
  readonly audio: AudioReactivityState;
  readonly onBack: () => void;
}) {
  const settings = audio.settings;
  const snapshot = useAudioReactiveSnapshot(audio);

  return (
    <>
      <Text
        anchorX="left"
        anchorY="middle"
        color={settings.enabled ? "#8cffb1" : "#ff6f75"}
        fontSize={0.02}
        {...XR_UI_TEXT_MATERIAL_PROPS}
        position={[-0.38, 0.15, 0.03]}
        renderOrder={XR_UI_RENDER_ORDER + 3}
      >
        {`${settings.enabled ? "Enabled" : "Disabled"} | ${audio.captureSource} | Bass ${Math.round(snapshot.bass * 100)}%`}
      </Text>
      <XRButton
        fontSize={0.014}
        height={0.06}
        label="Microphone"
        onActivate={() => void audio.startMicrophone()}
        position={[-0.25, 0.08, 0.025]}
        selected={audio.captureSource === "microphone"}
        width={0.22}
      />
      <XRButton
        fontSize={0.014}
        height={0.06}
        label="System Audio"
        onActivate={() => void audio.startSystemAudio()}
        position={[0, 0.08, 0.025]}
        selected={audio.captureSource === "system"}
        width={0.22}
      />
      <XRButton
        fontSize={0.014}
        height={0.06}
        label="Stop"
        onActivate={audio.stop}
        position={[0.25, 0.08, 0.025]}
        width={0.18}
      />
      <XRButton
        disabled={audio.status !== "active"}
        fontSize={0.014}
        height={0.06}
        label={settings.enabled ? "Disable Effect" : "Enable Effect"}
        onActivate={() => audio.setEnabled(!settings.enabled)}
        position={[-0.22, 0.005, 0.025]}
        selected={settings.enabled}
        width={0.3}
      />
      <XRButton
        fontSize={0.014}
        height={0.06}
        label="Previous Fx"
        onActivate={() => selectAdjacentEffect(audio, -1)}
        position={[0.03, 0.005, 0.025]}
        width={0.19}
      />
      <XRButton
        fontSize={0.014}
        height={0.06}
        label="Next Fx"
        onActivate={() => selectAdjacentEffect(audio, 1)}
        position={[0.25, 0.005, 0.025]}
        width={0.18}
      />
      <Text
        anchorX="left"
        anchorY="middle"
        color="#f3f5f7"
        fontSize={0.02}
        {...XR_UI_TEXT_MATERIAL_PROPS}
        position={[-0.36, -0.065, 0.03]}
        renderOrder={XR_UI_RENDER_ORDER + 3}
      >
        {effectLabel(settings.effectMode)}
      </Text>
      <XRSlider
        label="Radius"
        max={LOCAL_EFFECT_RADIUS_MAX_METERS}
        min={LOCAL_EFFECT_RADIUS_MIN_METERS}
        onChange={(value) => audio.setSetting("radiusMeters", value)}
        position={[0, -0.13, 0.03]}
        step={0.1}
        value={settings.radiusMeters}
        width={0.72}
      />
      <XRSlider
        label="Strength"
        max={8}
        min={0}
        onChange={(value) => audio.setSetting("displacementMeters", value)}
        position={[0, -0.2, 0.03]}
        step={0.05}
        value={settings.displacementMeters}
        width={0.72}
      />
      <XRSlider
        label="Frequency"
        max={16}
        min={0.1}
        onChange={(value) => audio.setSetting("rippleFrequency", value)}
        position={[0, -0.27, 0.03]}
        step={0.1}
        value={settings.rippleFrequency}
        width={0.72}
      />
      <XRSlider
        label="Input Gain"
        max={4}
        min={0.1}
        onChange={(value) => audio.setSetting("inputGain", value)}
        position={[0, -0.34, 0.03]}
        step={0.05}
        value={settings.inputGain}
        width={0.72}
      />
      {audio.errorMessage ? (
        <Text
          anchorX="left"
          anchorY="top"
          color="#ff858a"
          fontSize={0.014}
          {...XR_UI_TEXT_MATERIAL_PROPS}
          maxWidth={0.7}
          position={[-0.36, -0.4, 0.03]}
          renderOrder={XR_UI_RENDER_ORDER + 3}
        >
          {audio.errorMessage}
        </Text>
      ) : null}
      <XRButton
        fontSize={0.016}
        height={0.06}
        label="Back"
        onActivate={onBack}
        position={[0, -0.52, 0.025]}
        width={0.24}
      />
    </>
  );
}

function selectAdjacentEffect(audio: AudioReactivityState, direction: -1 | 1): void {
  const index = EFFECT_MODES.indexOf(audio.settings.effectMode);
  const nextIndex = (Math.max(index, 0) + direction + EFFECT_MODES.length) % EFFECT_MODES.length;
  const nextMode = EFFECT_MODES[nextIndex];
  if (nextMode) audio.setSetting("effectMode", nextMode);
}

function effectLabel(mode: AudioReactiveEffectMode): string {
  switch (mode) {
    case "cymaticsRipple":
      return "Cymatics Ripple";
    case "displacementPulse":
      return "Displacement Pulse";
    case "frequencyGate":
      return "Frequency Gate";
    case "splatMelt":
      return "Splat Melt";
  }
}
