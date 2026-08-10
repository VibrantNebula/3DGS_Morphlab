import {
  DISPLACEMENT_REVEAL_PATTERNS,
  readDisplacementRevealPatternLabel,
} from "../../demo/demoEffectDecks";
import type {
  DisplacementRevealPattern,
  SplatEffectsState,
} from "../../splatEffects/splatEffectTypes";
import { useSplatEffectSettings } from "../../splatEffects/useSplatEffects";
import { PRODUCT_TERMS } from "../productTerminology";
import { SelectorStepperButtons } from "./SelectorStepperButtons";
import { ToggleStatusLabel } from "./ToggleStatusLabel";

const PATTERN_OPTIONS = DISPLACEMENT_REVEAL_PATTERNS.map((value) => ({ value }));

export function DisplacementRevealsPanel({
  splatEffects,
}: {
  readonly splatEffects: SplatEffectsState;
}) {
  const settings = useSplatEffectSettings(splatEffects);
  const reveal = settings.displacementReveal;
  const enabled = settings.mode === "displacementReveal";

  const enable = (nextEnabled: boolean) => {
    if (!nextEnabled) {
      splatEffects.pause();
      splatEffects.setMode("off");
      return;
    }
    splatEffects.setMode("displacementReveal");
    splatEffects.setTimelineValue("playbackMode", "once");
    splatEffects.restart();
  };
  const selectPattern = (pattern: DisplacementRevealPattern) => {
    splatEffects.setDisplacementRevealValue("pattern", pattern);
    splatEffects.setMode("displacementReveal");
    splatEffects.setTimelineValue("playbackMode", "once");
    splatEffects.restart();
  };

  return (
    <div className="perf-panel__settings" aria-label="Displacement Reveal settings">
      <ToggleStatusLabel enabled={enabled}>
        <input
          checked={enabled}
          onChange={(event) => enable(event.currentTarget.checked)}
          type="checkbox"
        />
        {PRODUCT_TERMS.displacementReveal} {enabled ? "Enabled" : "Disabled"}
      </ToggleStatusLabel>
      <p className="perf-panel__note">
        Reveal the scene through a moving splat-space front. Geometry settles into its original
        position as visibility reaches 100%.
      </p>
      <label className="desktop-hud__select-label" htmlFor="displacement-reveal-pattern">
        Reveal Family
      </label>
      <select
        className="desktop-hud__select"
        id="displacement-reveal-pattern"
        onChange={(event) => selectPattern(event.currentTarget.value as DisplacementRevealPattern)}
        value={reveal.pattern}
      >
        {DISPLACEMENT_REVEAL_PATTERNS.map((pattern) => (
          <option key={pattern} value={pattern}>
            {readDisplacementRevealPatternLabel(pattern)}
          </option>
        ))}
      </select>
      <SelectorStepperButtons
        ariaLabel="Cycle displacement reveal families"
        onChange={selectPattern}
        options={PATTERN_OPTIONS}
        value={reveal.pattern}
      />
      <div className="splat-effect-transport">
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
      <RevealSlider
        label={`Reveal ${(settings.timeline.progress * 100).toFixed(0)}%`}
        max={1}
        min={0}
        onChange={splatEffects.seekProgress}
        step={0.01}
        value={settings.timeline.progress}
      />
      <RevealSlider
        label={`Duration ${settings.timeline.durationSeconds.toFixed(1)}s`}
        max={20}
        min={1}
        onChange={(value) => splatEffects.setTimelineValue("durationSeconds", value)}
        step={0.25}
        value={settings.timeline.durationSeconds}
      />
      <RevealSlider
        label={`Displacement ${reveal.displacementMeters.toFixed(2)}m`}
        max={4.5}
        min={0}
        onChange={(value) => splatEffects.setDisplacementRevealValue("displacementMeters", value)}
        step={0.05}
        value={reveal.displacementMeters}
      />
      <RevealSlider
        label={`Front width ${reveal.frontWidth.toFixed(2)}`}
        max={0.3}
        min={0.03}
        onChange={(value) => splatEffects.setDisplacementRevealValue("frontWidth", value)}
        step={0.01}
        value={reveal.frontWidth}
      />
      <RevealSlider
        label={`Field scale ${reveal.fieldScale.toFixed(1)}`}
        max={8}
        min={0.5}
        onChange={(value) => splatEffects.setDisplacementRevealValue("fieldScale", value)}
        step={0.1}
        value={reveal.fieldScale}
      />
    </div>
  );
}

function RevealSlider({
  label,
  max,
  min,
  onChange,
  step,
  value,
}: {
  readonly label: string;
  readonly max: number;
  readonly min: number;
  readonly onChange: (value: number) => void;
  readonly step: number;
  readonly value: number;
}) {
  return (
    <label className="perf-panel__control">
      <span>{label}</span>
      <input
        max={max}
        min={min}
        onChange={(event) => onChange(event.currentTarget.valueAsNumber)}
        step={step}
        type="range"
        value={value}
      />
    </label>
  );
}
