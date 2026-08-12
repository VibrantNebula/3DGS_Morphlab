import {
  type InputHTMLAttributes,
  type ReactElement,
  type ReactNode,
  cloneElement,
  useId,
} from "react";
import {
  SYSTEM_AUDIO_CAPTURE_GUIDANCE,
  readAudioSignalLabel,
  readAudioSignalWarning,
} from "../../audio/audioCaptureUi";
import { AUDIO_REACTIVE_EFFECT_OPTIONS } from "../../audio/audioReactiveCopy";
import type {
  AudioFrequencyBand,
  AudioReactiveEffectMode,
  AudioReactivityState,
} from "../../audio/audioReactiveTypes";
import { useAudioReactiveSnapshot } from "../../audio/useAudioReactivity";
import {
  LOCAL_EFFECT_RADIUS_MAX_METERS,
  LOCAL_EFFECT_RADIUS_MIN_METERS,
} from "../../config/effectScale";
import { SelectorStepperButtons } from "./SelectorStepperButtons";
import { ToggleStatusLabel } from "./ToggleStatusLabel";

const BAND_OPTIONS: readonly { readonly label: string; readonly value: AudioFrequencyBand }[] = [
  { label: "Bass", value: "bass" },
  { label: "Mid", value: "mid" },
  { label: "Treble", value: "treble" },
  { label: "Full Spectrum", value: "full" },
];

export function AudioReactivityPanel({ audio }: { readonly audio: AudioReactivityState }) {
  const settings = audio.settings;
  const snapshot = useAudioReactiveSnapshot(audio);
  const signalWarning = readAudioSignalWarning(audio.captureSource, audio.signalStatus);

  return (
    <div className="perf-panel__settings" aria-label="Audio reactivity settings">
      <p className="perf-panel__note">
        Live Web Audio analysis drives splat centers and opacity in the existing GPU modifier.
        Palette tint is optional. {SYSTEM_AUDIO_CAPTURE_GUIDANCE}
      </p>
      <ToggleStatusLabel enabled={settings.enabled}>
        <input
          checked={settings.enabled}
          disabled={audio.status !== "active"}
          onChange={(event) => audio.setEnabled(event.currentTarget.checked)}
          type="checkbox"
        />
        {settings.enabled ? "Audio Reactivity Enabled" : "Audio Reactivity Disabled"}
      </ToggleStatusLabel>
      <ToggleStatusLabel enabled={settings.debugField}>
        <input
          checked={settings.debugField}
          onChange={(event) => audio.setSetting("debugField", event.currentTarget.checked)}
          type="checkbox"
        />
        {settings.debugField ? "Audio Field Debug On" : "Audio Field Debug Off"}
      </ToggleStatusLabel>
      <div className="desktop-hud__actions desktop-hud__actions--two">
        <button onClick={() => void audio.startMicrophone()} type="button">
          Use Microphone
        </button>
        <button onClick={() => void audio.startSystemAudio()} type="button">
          Capture System Audio
        </button>
      </div>
      <button disabled={audio.status === "idle"} onClick={audio.stop} type="button">
        Stop Audio Capture
      </button>
      <dl className="perf-panel__metrics">
        <Metric label="Status" value={audio.status} />
        <Metric label="Source" value={formatSource(audio.captureSource)} />
        <Metric label="Signal" value={readAudioSignalLabel(audio.signalStatus)} />
        <Metric label="Bass" value={formatLevel(snapshot.bass)} />
        <Metric label="Mid" value={formatLevel(snapshot.mid)} />
        <Metric label="Treble" value={formatLevel(snapshot.treble)} />
        <Metric label="Peak" value={formatLevel(snapshot.peak)} />
        <Metric label="Transient" value={formatLevel(snapshot.transient)} />
      </dl>
      {audio.errorMessage ? <p className="perf-panel__warning">{audio.errorMessage}</p> : null}
      {signalWarning ? <p className="perf-panel__warning">{signalWarning}</p> : null}

      <label className="desktop-hud__select-label" htmlFor="audio-effect-mode">
        Audio Effect
      </label>
      <select
        className="desktop-hud__select"
        id="audio-effect-mode"
        onChange={(event) =>
          audio.setSetting("effectMode", event.currentTarget.value as AudioReactiveEffectMode)
        }
        value={settings.effectMode}
      >
        {AUDIO_REACTIVE_EFFECT_OPTIONS.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      <SelectorStepperButtons
        ariaLabel="Cycle audio reactive effects"
        onChange={(value) => audio.setSetting("effectMode", value)}
        options={AUDIO_REACTIVE_EFFECT_OPTIONS}
        value={settings.effectMode}
      />
      <p className="perf-panel__note">
        {
          AUDIO_REACTIVE_EFFECT_OPTIONS.find((option) => option.value === settings.effectMode)
            ?.description
        }
      </p>

      <label className="desktop-hud__select-label" htmlFor="audio-frequency-band">
        Driving Band
      </label>
      <select
        className="desktop-hud__select"
        id="audio-frequency-band"
        onChange={(event) =>
          audio.setSetting("band", event.currentTarget.value as AudioFrequencyBand)
        }
        value={settings.band}
      >
        {BAND_OPTIONS.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      <SelectorStepperButtons
        ariaLabel="Cycle audio frequency bands"
        onChange={(value) => audio.setSetting("band", value)}
        options={BAND_OPTIONS}
        value={settings.band}
      />

      <RangeControl
        label="Sensitivity"
        max={4}
        min={0.1}
        onChange={(value) => audio.setSetting("inputGain", value)}
        step={0.05}
        value={settings.inputGain}
      />
      <RangeControl
        label="Radius"
        max={LOCAL_EFFECT_RADIUS_MAX_METERS}
        min={LOCAL_EFFECT_RADIUS_MIN_METERS}
        onChange={(value) => audio.setSetting("radiusMeters", value)}
        suffix="m"
        step={0.1}
        value={settings.radiusMeters}
      />
      <div className="perf-panel__metrics">
        <CenterControl
          label="Center X"
          onChange={(value) => audio.setSetting("centerX", value)}
          value={settings.centerX}
        />
        <CenterControl
          label="Center Y"
          onChange={(value) => audio.setSetting("centerY", value)}
          value={settings.centerY}
        />
        <CenterControl
          label="Center Z"
          onChange={(value) => audio.setSetting("centerZ", value)}
          value={settings.centerZ}
        />
      </div>
      {settings.effectMode === "frequencyGate" ? (
        <>
          <RangeControl
            label="Gate Threshold"
            max={1}
            min={0}
            onChange={(value) => audio.setSetting("gateThreshold", value)}
            step={0.01}
            value={settings.gateThreshold}
          />
          <RangeControl
            label="Gate Softness"
            max={0.3}
            min={0.005}
            onChange={(value) => audio.setSetting("gateSoftness", value)}
            step={0.005}
            value={settings.gateSoftness}
          />
        </>
      ) : settings.effectMode === "splatMelt" ? (
        <>
          <RangeControl
            label="Bass Trigger"
            max={1}
            min={0}
            onChange={(value) => audio.setSetting("meltThreshold", value)}
            step={0.01}
            value={settings.meltThreshold}
          />
          <RangeControl
            label="Melt Distance"
            max={8}
            min={0}
            onChange={(value) => audio.setSetting("meltDistanceMeters", value)}
            suffix="m"
            step={0.05}
            value={settings.meltDistanceMeters}
          />
        </>
      ) : (
        <RangeControl
          label="Displacement"
          max={8}
          min={0}
          onChange={(value) => audio.setSetting("displacementMeters", value)}
          suffix="m"
          step={0.01}
          value={settings.displacementMeters}
        />
      )}
      <RangeControl
        label={settings.effectMode === "splatMelt" ? "Texture Scale" : "Field Frequency"}
        max={16}
        min={0.1}
        onChange={(value) => audio.setSetting("rippleFrequency", value)}
        step={0.1}
        value={settings.rippleFrequency}
      />
      <RangeControl
        label="Motion Speed"
        max={6}
        min={0}
        onChange={(value) => audio.setSetting("rippleSpeed", value)}
        step={0.05}
        value={settings.rippleSpeed}
      />
      <RangeControl
        label="Beat Punch"
        max={3}
        min={0}
        onChange={(value) => audio.setSetting("punch", value)}
        step={0.05}
        value={settings.punch}
      />
      <RangeControl
        label="Color Tint"
        max={1}
        min={0}
        onChange={(value) => audio.setSetting("colorIntensity", value)}
        step={0.01}
        value={settings.colorIntensity}
      />
      <RangeControl
        label="Attack"
        max={1}
        min={0.01}
        onChange={(value) => audio.setSetting("attack", value)}
        step={0.01}
        value={settings.attack}
      />
      <RangeControl
        label="Release"
        max={1}
        min={0.01}
        onChange={(value) => audio.setSetting("release", value)}
        step={0.01}
        value={settings.release}
      />
      <RangeControl
        label="Spectrum Smoothing"
        max={0.95}
        min={0}
        onChange={(value) => audio.setSetting("smoothing", value)}
        step={0.01}
        value={settings.smoothing}
      />
    </div>
  );
}

function RangeControl({
  label,
  max,
  min,
  onChange,
  step,
  suffix = "",
  value,
}: {
  readonly label: string;
  readonly max: number;
  readonly min: number;
  readonly onChange: (value: number) => void;
  readonly step: number;
  readonly suffix?: string;
  readonly value: number;
}) {
  return (
    <ControlRow label={`${label} ${value.toFixed(2)}${suffix}`}>
      <input
        max={max}
        min={min}
        onChange={(event) => onChange(event.currentTarget.valueAsNumber)}
        step={step}
        type="range"
        value={value}
      />
    </ControlRow>
  );
}

function CenterControl({
  label,
  onChange,
  value,
}: { readonly label: string; readonly onChange: (value: number) => void; readonly value: number }) {
  return (
    <label>
      <span>{label}</span>
      <input
        max="60"
        min="-60"
        onChange={(event) => onChange(event.currentTarget.valueAsNumber)}
        step="0.05"
        type="number"
        value={value}
      />
    </label>
  );
}

function Metric({ label, value }: { readonly label: string; readonly value: string }) {
  return (
    <div>
      <dt>{label}</dt>
      <dd>{value}</dd>
    </div>
  );
}

function ControlRow({
  children,
  label,
}: {
  readonly children: ReactElement<InputHTMLAttributes<HTMLInputElement>>;
  readonly label: string;
}) {
  const generatedId = useId();
  const controlId = children.props.id ?? generatedId;
  return (
    <div className="perf-panel__control">
      <label htmlFor={controlId}>{label}</label>
      {cloneElement(children, { id: controlId })}
    </div>
  );
}

function formatSource(source: AudioReactivityState["captureSource"]): string {
  return source === "system" ? "System Audio" : source === "microphone" ? "Microphone" : "None";
}

function formatLevel(value: number): string {
  return `${Math.round(value * 100)}%`;
}
