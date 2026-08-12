import { readAudioSignalLabel, readAudioSignalWarning } from "../../audio/audioCaptureUi";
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
import {
  DEMO_DISPLACEMENT_EFFECTS,
  DEMO_MORPH_EFFECTS,
  DISPLACEMENT_REVEAL_PATTERNS,
  cycleDeckValue,
  readDisplacementRevealPatternLabel,
} from "../../demo/demoEffectDecks";
import { EXPERIMENTAL_FRACTAL_DISPLACEMENT_REVEAL } from "../../experimental/fractalDisplacementReveal";
import type { MorphEffectsState } from "../../morphEffects/morphEffectTypes";
import { restartFractalReveal } from "../../morphEffects/restartFractalReveal";
import { useMorphEffectSettings } from "../../morphEffects/useMorphEffects";
import type {
  DisplacementRevealPattern,
  SplatEffectsState,
} from "../../splatEffects/splatEffectTypes";
import { useSplatEffectSettings } from "../../splatEffects/useSplatEffects";
import type { SceneDefinition } from "../../types/scene";
import { PRODUCT_TERMS, readFractalRevealToggleLabel } from "../productTerminology";
import { EffectTitle, MobileSlider } from "./MobileHudControls";

const AUDIO_BAND_OPTIONS: readonly {
  readonly label: string;
  readonly value: AudioFrequencyBand;
}[] = [
  { label: "Bass", value: "bass" },
  { label: "Mid", value: "mid" },
  { label: "Treble", value: "treble" },
  { label: "Full Spectrum", value: "full" },
];

export function AudioTab({ audio }: { readonly audio: AudioReactivityState }) {
  const settings = audio.settings;
  const snapshot = useAudioReactiveSnapshot(audio);
  const signalWarning = readAudioSignalWarning(audio.captureSource, audio.signalStatus);
  return (
    <section className="mobile-hud__section">
      <label
        className={`mobile-hud__toggle mobile-hud__toggle--${settings.enabled ? "on" : "off"}`}
      >
        <input
          checked={settings.enabled}
          disabled={audio.status !== "active"}
          onChange={(event) => audio.setEnabled(event.currentTarget.checked)}
          type="checkbox"
        />
        Audio Reactivity {settings.enabled ? "Enabled" : "Disabled"}
      </label>
      <label
        className={`mobile-hud__toggle mobile-hud__toggle--${settings.debugField ? "on" : "off"}`}
      >
        <input
          checked={settings.debugField}
          onChange={(event) => audio.setSetting("debugField", event.currentTarget.checked)}
          type="checkbox"
        />
        Audio Field Debug {settings.debugField ? "On" : "Off"}
      </label>
      <div className="mobile-hud__button-row mobile-hud__button-row--two">
        <button onClick={() => void audio.startMicrophone()} type="button">
          Microphone
        </button>
        <button onClick={() => void audio.startSystemAudio()} type="button">
          System Audio
        </button>
      </div>
      <p className="mobile-hud__note">
        {audio.status === "active"
          ? `${audio.captureSource === "microphone" ? "Microphone" : "System audio"} connected · ${readAudioSignalLabel(audio.signalStatus)} · ${Math.round(snapshot.full * 100)}% energy · ${Math.round(snapshot.transient * 100)}% transient`
          : "Choose an audio source to drive the scene."}
      </p>
      {audio.errorMessage ? <p className="mobile-hud__warning">{audio.errorMessage}</p> : null}
      {signalWarning ? <p className="mobile-hud__warning">{signalWarning}</p> : null}
      <label>
        <span>Audio Effect</span>
        <select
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
      </label>
      <label>
        <span>Driving Band</span>
        <select
          onChange={(event) =>
            audio.setSetting("band", event.currentTarget.value as AudioFrequencyBand)
          }
          value={settings.band}
        >
          {AUDIO_BAND_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </label>
      <MobileSlider
        label={`Sensitivity ${settings.inputGain.toFixed(2)}x`}
        max={4}
        min={0.1}
        onChange={(value) => audio.setSetting("inputGain", value)}
        step={0.05}
        value={settings.inputGain}
      />
      {settings.effectMode === "frequencyGate" ? (
        <>
          <MobileSlider
            label={`Gate Threshold ${settings.gateThreshold.toFixed(2)}`}
            max={1}
            min={0}
            onChange={(value) => audio.setSetting("gateThreshold", value)}
            step={0.01}
            value={settings.gateThreshold}
          />
          <MobileSlider
            label={`Gate Softness ${settings.gateSoftness.toFixed(2)}`}
            max={0.3}
            min={0.005}
            onChange={(value) => audio.setSetting("gateSoftness", value)}
            step={0.005}
            value={settings.gateSoftness}
          />
        </>
      ) : settings.effectMode === "splatMelt" ? (
        <>
          <MobileSlider
            label={`Bass Trigger ${settings.meltThreshold.toFixed(2)}`}
            max={1}
            min={0}
            onChange={(value) => audio.setSetting("meltThreshold", value)}
            step={0.01}
            value={settings.meltThreshold}
          />
          <MobileSlider
            label={`Melt Distance ${settings.meltDistanceMeters.toFixed(2)}m`}
            max={8}
            min={0}
            onChange={(value) => audio.setSetting("meltDistanceMeters", value)}
            step={0.05}
            value={settings.meltDistanceMeters}
          />
        </>
      ) : (
        <MobileSlider
          label={`Displacement ${settings.displacementMeters.toFixed(2)}m`}
          max={8}
          min={0}
          onChange={(value) => audio.setSetting("displacementMeters", value)}
          step={0.01}
          value={settings.displacementMeters}
        />
      )}
      <MobileSlider
        label={`Radius ${settings.radiusMeters.toFixed(1)}m`}
        max={LOCAL_EFFECT_RADIUS_MAX_METERS}
        min={LOCAL_EFFECT_RADIUS_MIN_METERS}
        onChange={(value) => audio.setSetting("radiusMeters", value)}
        step={0.1}
        value={settings.radiusMeters}
      />
      <MobileSlider
        label={`Center X ${settings.centerX.toFixed(1)}m`}
        max={60}
        min={-60}
        onChange={(value) => audio.setSetting("centerX", value)}
        step={0.1}
        value={settings.centerX}
      />
      <MobileSlider
        label={`Center Y ${settings.centerY.toFixed(1)}m`}
        max={60}
        min={-60}
        onChange={(value) => audio.setSetting("centerY", value)}
        step={0.1}
        value={settings.centerY}
      />
      <MobileSlider
        label={`Center Z ${settings.centerZ.toFixed(1)}m`}
        max={60}
        min={-60}
        onChange={(value) => audio.setSetting("centerZ", value)}
        step={0.1}
        value={settings.centerZ}
      />
      <MobileSlider
        label={`Beat Punch ${settings.punch.toFixed(2)}x`}
        max={3}
        min={0}
        onChange={(value) => audio.setSetting("punch", value)}
        step={0.05}
        value={settings.punch}
      />
      <MobileSlider
        label={`${settings.effectMode === "splatMelt" ? "Texture Scale" : "Field Frequency"} ${settings.rippleFrequency.toFixed(2)}`}
        max={16}
        min={0.1}
        onChange={(value) => audio.setSetting("rippleFrequency", value)}
        step={0.1}
        value={settings.rippleFrequency}
      />
      {settings.effectMode !== "frequencyGate" ? (
        <MobileSlider
          label={`Motion ${settings.rippleSpeed.toFixed(2)}x`}
          max={6}
          min={0}
          onChange={(value) => audio.setSetting("rippleSpeed", value)}
          step={0.05}
          value={settings.rippleSpeed}
        />
      ) : null}
      <button
        className="mobile-hud__wide-button"
        disabled={audio.status === "idle"}
        onClick={audio.stop}
        type="button"
      >
        Stop Audio Capture
      </button>
    </section>
  );
}

export function EffectsTab({ splatEffects }: { readonly splatEffects: SplatEffectsState }) {
  const settings = useSplatEffectSettings(splatEffects);
  const enabled = settings.mode !== "off" && settings.mode !== "displacementReveal";
  const selected = enabled ? settings.mode : (DEMO_DISPLACEMENT_EFFECTS[0] ?? "girihDecagon");
  const selectMode = (direction: -1 | 1) => {
    splatEffects.setMode(cycleDeckValue(DEMO_DISPLACEMENT_EFFECTS, selected, direction));
  };

  return (
    <section className="mobile-hud__section">
      <label className={`mobile-hud__toggle mobile-hud__toggle--${enabled ? "on" : "off"}`}>
        <input
          checked={enabled}
          onChange={(event) => splatEffects.setMode(event.currentTarget.checked ? selected : "off")}
          type="checkbox"
        />
        Displacement {enabled ? "Enabled" : "Disabled"}
      </label>
      <EffectTitle mode={selected} />
      <div className="mobile-hud__button-row mobile-hud__button-row--two">
        <button onClick={() => selectMode(-1)} type="button" aria-label="Previous effect">
          ←
        </button>
        <button onClick={() => selectMode(1)} type="button" aria-label="Next effect">
          →
        </button>
      </div>
      <MobileSlider
        label={`Displacement ${settings.fractalBreathing.displacementMeters.toFixed(2)}m`}
        max={4.5}
        min={0}
        onChange={(value) => splatEffects.setFractalBreathingValue("displacementMeters", value)}
        step={0.01}
        value={settings.fractalBreathing.displacementMeters}
      />
      <MobileSlider
        label={`Speed ${settings.timeline.durationSeconds.toFixed(1)}s cycle`}
        max={30}
        min={1}
        onChange={(value) => splatEffects.setTimelineValue("durationSeconds", value)}
        step={0.5}
        value={settings.timeline.durationSeconds}
      />
      {selected === "flowingRibbonLattice" ? (
        <>
          <MobileSlider
            label={`Symmetry ${settings.ribbonLattice.symmetry}`}
            max={12}
            min={3}
            onChange={(value) => splatEffects.setRibbonLatticeValue("symmetry", value)}
            step={1}
            value={settings.ribbonLattice.symmetry}
          />
          <MobileSlider
            label={`Ribbon ${settings.ribbonLattice.ribbonWidth.toFixed(3)}`}
            max={0.2}
            min={0.015}
            onChange={(value) => splatEffects.setRibbonLatticeValue("ribbonWidth", value)}
            step={0.005}
            value={settings.ribbonLattice.ribbonWidth}
          />
          <MobileSlider
            label={`Twist ${settings.ribbonLattice.twist.toFixed(2)}`}
            max={1.5}
            min={-1.5}
            onChange={(value) => splatEffects.setRibbonLatticeValue("twist", value)}
            step={0.05}
            value={settings.ribbonLattice.twist}
          />
        </>
      ) : null}
      {selected === "fractalTruchetMaze" ? (
        <>
          <MobileSlider
            label={`Tiles ${settings.gearyTilesReveal.cellDensity.toFixed(2)}`}
            max={8}
            min={0.8}
            onChange={(value) => splatEffects.setGearyTilesRevealValue("cellDensity", value)}
            step={0.05}
            value={settings.gearyTilesReveal.cellDensity}
          />
          <MobileSlider
            label={`Reveal ${settings.gearyTilesReveal.revealSharpness.toFixed(2)}`}
            max={1}
            min={0.05}
            onChange={(value) => splatEffects.setGearyTilesRevealValue("revealSharpness", value)}
            step={0.05}
            value={settings.gearyTilesReveal.revealSharpness}
          />
          <MobileSlider
            label={`Twist ${settings.gearyTilesReveal.twist.toFixed(2)}`}
            max={1.5}
            min={-1.5}
            onChange={(value) => splatEffects.setGearyTilesRevealValue("twist", value)}
            step={0.05}
            value={settings.gearyTilesReveal.twist}
          />
        </>
      ) : null}
      <button
        className="mobile-hud__wide-button"
        onClick={settings.timeline.isPlaying ? splatEffects.pause : splatEffects.play}
        type="button"
      >
        {settings.timeline.isPlaying ? "Pause" : "Play"}
      </button>
    </section>
  );
}

export function DisplacementRevealsTab({
  splatEffects,
}: {
  readonly splatEffects: SplatEffectsState;
}) {
  const settings = useSplatEffectSettings(splatEffects);
  const reveal = settings.displacementReveal;
  const enabled = settings.mode === "displacementReveal";
  const selectPattern = (pattern: DisplacementRevealPattern) => {
    splatEffects.setDisplacementRevealValue("pattern", pattern);
    splatEffects.setMode("displacementReveal");
    splatEffects.setTimelineValue("playbackMode", "once");
    splatEffects.restart();
  };
  const cycle = (direction: -1 | 1) => {
    selectPattern(cycleDeckValue(DISPLACEMENT_REVEAL_PATTERNS, reveal.pattern, direction));
  };
  const toggle = (nextEnabled: boolean) => {
    if (!nextEnabled) {
      splatEffects.pause();
      splatEffects.setMode("off");
      return;
    }
    splatEffects.setMode("displacementReveal");
    splatEffects.setTimelineValue("playbackMode", "once");
    splatEffects.restart();
  };

  return (
    <section className="mobile-hud__section">
      <label className={`mobile-hud__toggle mobile-hud__toggle--${enabled ? "on" : "off"}`}>
        <input
          checked={enabled}
          onChange={(event) => toggle(event.currentTarget.checked)}
          type="checkbox"
        />
        {PRODUCT_TERMS.displacementReveal} {enabled ? "Enabled" : "Disabled"}
      </label>
      <div className="mobile-hud__effect-title">
        <span>Reveal Family</span>
        <strong>{readDisplacementRevealPatternLabel(reveal.pattern)}</strong>
      </div>
      <div className="mobile-hud__button-row mobile-hud__button-row--two">
        <button aria-label="Previous displacement reveal" onClick={() => cycle(-1)} type="button">
          ←
        </button>
        <button aria-label="Next displacement reveal" onClick={() => cycle(1)} type="button">
          →
        </button>
      </div>
      <MobileSlider
        label={`Reveal ${(settings.timeline.progress * 100).toFixed(0)}%`}
        max={1}
        min={0}
        onChange={splatEffects.seekProgress}
        step={0.01}
        value={settings.timeline.progress}
      />
      <MobileSlider
        label={`Duration ${settings.timeline.durationSeconds.toFixed(1)}s`}
        max={20}
        min={1}
        onChange={(value) => splatEffects.setTimelineValue("durationSeconds", value)}
        step={0.25}
        value={settings.timeline.durationSeconds}
      />
      <MobileSlider
        label={`Displacement ${reveal.displacementMeters.toFixed(2)}m`}
        max={4.5}
        min={0}
        onChange={(value) => splatEffects.setDisplacementRevealValue("displacementMeters", value)}
        step={0.05}
        value={reveal.displacementMeters}
      />
      <MobileSlider
        label={`Front width ${reveal.frontWidth.toFixed(2)}`}
        max={0.3}
        min={0.03}
        onChange={(value) => splatEffects.setDisplacementRevealValue("frontWidth", value)}
        step={0.01}
        value={reveal.frontWidth}
      />
      <div className="mobile-hud__button-row mobile-hud__button-row--two">
        <button
          onClick={settings.timeline.isPlaying ? splatEffects.pause : splatEffects.play}
          type="button"
        >
          {settings.timeline.isPlaying ? "Pause" : "Play"}
        </button>
        <button onClick={splatEffects.restart} type="button">
          Restart
        </button>
      </div>
      <p className="mobile-hud__note">
        Opacity follows the moving displacement front, then the scene settles at full visibility.
      </p>
    </section>
  );
}

export function MorphTab({
  currentScene,
  morphEffects,
  scenes,
}: {
  readonly currentScene: SceneDefinition | null;
  readonly morphEffects: MorphEffectsState;
  readonly scenes: readonly SceneDefinition[];
}) {
  const settings = useMorphEffectSettings(morphEffects);
  const cycle = (direction: -1 | 1) => {
    morphEffects.setValue(
      "maskMode",
      cycleDeckValue(DEMO_MORPH_EFFECTS, settings.maskMode, direction),
    );
  };
  return (
    <section className="mobile-hud__section">
      <label
        className={`mobile-hud__toggle mobile-hud__toggle--${settings.enabled ? "on" : "off"}`}
      >
        <input
          checked={settings.enabled}
          onChange={(event) => morphEffects.setValue("enabled", event.currentTarget.checked)}
          type="checkbox"
        />
        Morph {settings.enabled ? "Enabled" : "Disabled"}
      </label>
      <label>
        <span>Target reality</span>
        <select
          onChange={(event) =>
            morphEffects.setValue("targetSceneId", event.currentTarget.value || null)
          }
          value={settings.targetSceneId ?? ""}
        >
          <option value="">Select a target</option>
          {scenes
            .filter((scene) => scene.id !== currentScene?.id)
            .map((scene) => (
              <option key={scene.id} value={scene.id}>
                {scene.label}
              </option>
            ))}
        </select>
      </label>
      <EffectTitle mode={settings.maskMode} />
      <div className="mobile-hud__button-row mobile-hud__button-row--two">
        <button onClick={() => cycle(-1)} type="button" aria-label="Previous morph">
          ←
        </button>
        <button onClick={() => cycle(1)} type="button" aria-label="Next morph">
          →
        </button>
      </div>
      <MobileSlider
        label={`Blend ${(settings.progress * 100).toFixed(0)}%`}
        max={1}
        min={0}
        onChange={morphEffects.seekProgress}
        step={0.01}
        value={settings.progress}
      />
      <MobileSlider
        label={`Motion ${settings.idleAnimationAmount.toFixed(2)}x`}
        max={3}
        min={0}
        onChange={(value) => morphEffects.setValue("idleAnimationAmount", value)}
        step={0.05}
        value={settings.idleAnimationAmount}
      />
      <div className="mobile-hud__button-row mobile-hud__button-row--two">
        <button
          disabled={!settings.targetSceneId}
          onClick={settings.playbackMode === "play" ? morphEffects.pause : morphEffects.play}
          type="button"
        >
          {settings.playbackMode === "play" ? "Pause" : "Play"}
        </button>
        <button onClick={() => morphEffects.seekProgress(0)} type="button">
          Reset
        </button>
      </div>
    </section>
  );
}

export function FractalRevealsTab({
  morphEffects,
  scenes,
}: {
  readonly morphEffects: MorphEffectsState;
  readonly scenes: readonly SceneDefinition[];
}) {
  const settings = useMorphEffectSettings(morphEffects);
  const cycle = (direction: -1 | 1) => {
    restartFractalReveal(
      morphEffects,
      cycleDeckValue(DEMO_MORPH_EFFECTS, settings.maskMode, direction),
    );
  };
  const enable = (enabled: boolean) => {
    morphEffects.setValue("sourceMode", "black");
    morphEffects.setValue("enabled", enabled);
  };
  return (
    <section className="mobile-hud__section">
      <label
        className={`mobile-hud__toggle mobile-hud__toggle--${settings.enabled && settings.sourceMode === "black" ? "on" : "off"}`}
      >
        <input
          checked={settings.enabled && settings.sourceMode === "black"}
          onChange={(event) => enable(event.currentTarget.checked)}
          type="checkbox"
        />
        {readFractalRevealToggleLabel(settings.enabled && settings.sourceMode === "black")}
      </label>
      <label>
        <span>Target reality</span>
        <select
          onChange={(event) => {
            morphEffects.setValue("targetSceneId", event.currentTarget.value || null);
            morphEffects.setValue("sourceMode", "black");
          }}
          value={settings.targetSceneId ?? ""}
        >
          <option value="">Select a target</option>
          {scenes.map((scene) => (
            <option key={scene.id} value={scene.id}>
              {scene.label}
            </option>
          ))}
        </select>
      </label>
      <EffectTitle mode={settings.maskMode} />
      <div className="mobile-hud__button-row mobile-hud__button-row--two">
        <button onClick={() => cycle(-1)} type="button" aria-label="Previous reveal">
          ←
        </button>
        <button onClick={() => cycle(1)} type="button" aria-label="Next reveal">
          →
        </button>
      </div>
      <MobileSlider
        label={`Reveal ${(settings.progress * 100).toFixed(0)}%`}
        max={1}
        min={0}
        onChange={(value) => {
          morphEffects.setValue("sourceMode", "black");
          morphEffects.seekProgress(value);
        }}
        step={0.01}
        value={settings.progress}
      />
      <MobileSlider
        label={`Duration ${settings.durationSeconds.toFixed(1)}s`}
        max={30}
        min={0.25}
        onChange={(value) => morphEffects.setValue("durationSeconds", value)}
        step={0.25}
        value={settings.durationSeconds}
      />
      {EXPERIMENTAL_FRACTAL_DISPLACEMENT_REVEAL.enabled ? (
        <>
          <label
            className={`mobile-hud__toggle mobile-hud__toggle--${settings.experimentalFractalDisplacementEnabled ? "on" : "off"}`}
          >
            <input
              checked={settings.experimentalFractalDisplacementEnabled}
              onChange={(event) =>
                morphEffects.setValue(
                  "experimentalFractalDisplacementEnabled",
                  event.currentTarget.checked,
                )
              }
              type="checkbox"
            />
            Fractal Displacement{" "}
            {settings.experimentalFractalDisplacementEnabled ? "Enabled" : "Disabled"}
          </label>
          {settings.experimentalFractalDisplacementEnabled ? (
            <MobileSlider
              label={`Displacement ${settings.experimentalFractalDisplacementMeters.toFixed(2)}m`}
              max={EXPERIMENTAL_FRACTAL_DISPLACEMENT_REVEAL.maxDisplacementMeters}
              min={0}
              onChange={(value) =>
                morphEffects.setValue("experimentalFractalDisplacementMeters", value)
              }
              step={0.05}
              value={settings.experimentalFractalDisplacementMeters}
            />
          ) : null}
        </>
      ) : null}
      <div className="mobile-hud__button-row mobile-hud__button-row--two">
        <button
          disabled={!settings.targetSceneId}
          onClick={
            settings.playbackMode === "play"
              ? morphEffects.pause
              : () => {
                  morphEffects.setValue("sourceMode", "black");
                  morphEffects.play();
                }
          }
          type="button"
        >
          {settings.playbackMode === "play" ? "Pause" : "Play"}
        </button>
        <button onClick={() => morphEffects.seekProgress(0)} type="button">
          Reset
        </button>
      </div>
      <p className="mobile-hud__note">
        {PRODUCT_TERMS.fractalReveals} animate from black to the target using the selected fractal
        mask.
      </p>
    </section>
  );
}
