import type { MorphEffectSettings, MorphEffectsState } from "../morphEffects/morphEffectTypes";
import { restartFractalReveal } from "../morphEffects/restartFractalReveal";
import { useMorphEffectSettings } from "../morphEffects/useMorphEffects";
import type { SplatEffectsState } from "../splatEffects/splatEffectTypes";
import { useSplatEffectSettings } from "../splatEffects/useSplatEffects";
import {
  DEMO_DISPLACEMENT_EFFECTS,
  DEMO_MORPH_EFFECTS,
  DISPLACEMENT_REVEAL_PATTERNS,
  cycleDeckValue,
  readDemoEffectCategory,
  readDemoEffectLabel,
  readDisplacementRevealPatternLabel,
} from "./demoEffectDecks";
import type { DemoPreset } from "./demoPresets";

export function DemoPresetPanel({
  activePresetId,
  busy,
  morphEffects,
  onOpenChange,
  onApplyPreset,
  open,
  presets,
  splatEffects,
}: {
  readonly activePresetId: string | null;
  readonly busy: boolean;
  readonly morphEffects: MorphEffectsState;
  readonly onOpenChange: (open: boolean) => void;
  readonly onApplyPreset: (preset: DemoPreset) => void;
  readonly open: boolean;
  readonly presets: readonly DemoPreset[];
  readonly splatEffects: SplatEffectsState;
}) {
  const activePreset = presets.find((preset) => preset.id === activePresetId) ?? null;

  return (
    <aside className={`demo-presets demo-presets--${open ? "open" : "closed"}`}>
      <button
        aria-expanded={open}
        aria-label={open ? "Hide demo presets" : "Show demo presets"}
        className="demo-presets__toggle"
        onClick={() => onOpenChange(!open)}
        title={open ? "Hide demo presets" : "Show demo presets"}
        type="button"
      >
        Demo
      </button>
      {open ? (
        <div aria-busy={busy} className="demo-presets__panel">
          <h2>Demos</h2>
          <div className="demo-presets__actions">
            {presets.map((preset) => (
              <button
                className={
                  preset.id === activePresetId ? "demo-presets__action-button--active" : undefined
                }
                key={preset.id}
                type="button"
                onClick={() => onApplyPreset(preset)}
              >
                {preset.label}
              </button>
            ))}
          </div>
          {activePreset ? (
            <DemoQuickControls
              activePreset={activePreset}
              morphEffects={morphEffects}
              splatEffects={splatEffects}
            />
          ) : (
            <p>Select a demo to reveal quick effect controls.</p>
          )}
          <p>Demo controls expose the active recipe for quick comparison.</p>
        </div>
      ) : null}
    </aside>
  );
}

function DemoQuickControls({
  activePreset,
  morphEffects,
  splatEffects,
}: {
  readonly activePreset: DemoPreset;
  readonly morphEffects: MorphEffectsState;
  readonly splatEffects: SplatEffectsState;
}) {
  if (activePreset.focusPanel === "displacement") {
    return <DisplacementDemoControls splatEffects={splatEffects} />;
  }
  if (activePreset.focusPanel === "displacementReveal") {
    return <DisplacementRevealDemoControls splatEffects={splatEffects} />;
  }

  return <MorphDemoControls activePreset={activePreset} morphEffects={morphEffects} />;
}

function DisplacementRevealDemoControls({
  splatEffects,
}: {
  readonly splatEffects: SplatEffectsState;
}) {
  const settings = useSplatEffectSettings(splatEffects);
  const reveal = settings.displacementReveal;
  const cycle = (direction: -1 | 1) => {
    splatEffects.setDisplacementRevealValue(
      "pattern",
      cycleDeckValue(DISPLACEMENT_REVEAL_PATTERNS, reveal.pattern, direction),
    );
    splatEffects.setMode("displacementReveal");
    splatEffects.setTimelineValue("playbackMode", "once");
    splatEffects.restart();
  };
  return (
    <section className="demo-presets__quick" aria-label="Displacement Reveal quick controls">
      <div>
        <span className="demo-presets__eyebrow">Displacement Reveals</span>
        <strong>{readDisplacementRevealPatternLabel(reveal.pattern)}</strong>
      </div>
      <div className="demo-presets__cycler">
        <button aria-label="Previous displacement reveal" onClick={() => cycle(-1)} type="button">
          ←
        </button>
        <button aria-label="Next displacement reveal" onClick={() => cycle(1)} type="button">
          →
        </button>
      </div>
      <DemoSlider
        label={`Reveal ${(settings.timeline.progress * 100).toFixed(0)}%`}
        max={1}
        min={0}
        onChange={splatEffects.seekProgress}
        step={0.01}
        value={settings.timeline.progress}
      />
      <DemoSlider
        label={`Displace ${reveal.displacementMeters.toFixed(2)}m`}
        max={4.5}
        min={0}
        onChange={(value) => splatEffects.setDisplacementRevealValue("displacementMeters", value)}
        step={0.05}
        value={reveal.displacementMeters}
      />
      <div className="demo-presets__cycler">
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
    </section>
  );
}

function MorphDemoControls({
  activePreset,
  morphEffects,
}: {
  readonly activePreset: DemoPreset;
  readonly morphEffects: MorphEffectsState;
}) {
  const settings = useMorphEffectSettings(morphEffects);
  const cycleMorphEffect = (direction: -1 | 1) => {
    applyMorphDemoCycle({
      direction,
      mode: activePreset.mode,
      morphEffects,
      settings,
    });
  };

  return (
    <section className="demo-presets__quick" aria-label="Morph demo quick controls">
      <div>
        <span className="demo-presets__eyebrow">{readDemoEffectCategory(settings.maskMode)}</span>
        <strong>{readDemoEffectLabel(settings.maskMode)}</strong>
      </div>
      <div className="demo-presets__cycler">
        <button
          aria-label="Previous morph effect"
          type="button"
          onClick={() => cycleMorphEffect(-1)}
        >
          ←
        </button>
        <button aria-label="Next morph effect" type="button" onClick={() => cycleMorphEffect(1)}>
          →
        </button>
      </div>
      <DemoSlider
        label={`Blend ${(settings.progress * 100).toFixed(0)}%`}
        max={1}
        min={0}
        onChange={morphEffects.seekProgress}
        step={0.01}
        value={settings.progress}
      />
      <DemoSlider
        label={`Motion ${settings.idleAnimationAmount.toFixed(2)}x`}
        max={3}
        min={0}
        onChange={(value) => morphEffects.setValue("idleAnimationAmount", value)}
        step={0.01}
        value={settings.idleAnimationAmount}
      />
    </section>
  );
}

export function applyMorphDemoCycle({
  direction,
  mode,
  morphEffects,
  settings,
}: {
  readonly direction: -1 | 1;
  readonly mode: DemoPreset["mode"];
  readonly morphEffects: MorphEffectsState;
  readonly settings: Pick<MorphEffectSettings, "idleAnimationAmount" | "maskMode" | "progress">;
}) {
  const nextMode = cycleDeckValue(DEMO_MORPH_EFFECTS, settings.maskMode, direction);
  if (mode === "morphReveal") {
    restartFractalReveal(morphEffects, nextMode);
    return;
  }

  morphEffects.setValue("maskMode", nextMode);
  morphEffects.setValue("enabled", true);
  morphEffects.setValue("playbackMode", "manual");
  if (settings.progress <= 0.001 || settings.progress >= 0.999) {
    morphEffects.seekProgress(0.5);
  }
  if (settings.idleAnimationAmount <= 0) {
    morphEffects.setValue("idleAnimationAmount", 1);
  }
}

function DisplacementDemoControls({
  splatEffects,
}: {
  readonly splatEffects: SplatEffectsState;
}) {
  const settings = useSplatEffectSettings(splatEffects);
  const fractal = settings.fractalBreathing;
  const selectedMode =
    settings.mode === "off" ? (DEMO_DISPLACEMENT_EFFECTS[0] ?? "girihDecagon") : settings.mode;
  const cycleDisplacementEffect = (direction: -1 | 1) => {
    splatEffects.setMode(cycleDeckValue(DEMO_DISPLACEMENT_EFFECTS, selectedMode, direction));
  };

  return (
    <section className="demo-presets__quick" aria-label="Displacement demo quick controls">
      <div>
        <span className="demo-presets__eyebrow">{readDemoEffectCategory(selectedMode)}</span>
        <strong>{readDemoEffectLabel(selectedMode)}</strong>
      </div>
      <div className="demo-presets__cycler">
        <button
          aria-label="Previous displacement effect"
          type="button"
          onClick={() => cycleDisplacementEffect(-1)}
        >
          ←
        </button>
        <button
          aria-label="Next displacement effect"
          type="button"
          onClick={() => cycleDisplacementEffect(1)}
        >
          →
        </button>
      </div>
      <DemoSlider
        label={`Displace ${fractal.displacementMeters.toFixed(2)}m`}
        max={4.5}
        min={0}
        onChange={(value) => splatEffects.setFractalBreathingValue("displacementMeters", value)}
        step={0.01}
        value={fractal.displacementMeters}
      />
      <DemoSlider
        label={`Radius ${fractal.radiusMeters.toFixed(0)}m`}
        max={1000}
        min={1}
        onChange={(value) => splatEffects.setFractalBreathingValue("radiusMeters", value)}
        step={1}
        value={fractal.radiusMeters}
      />
    </section>
  );
}

function DemoSlider({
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
    <label className="demo-presets__slider">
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
