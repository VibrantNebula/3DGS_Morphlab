import type { SplatEffectsState } from "../../splatEffects/splatEffectTypes";

export function ExperimentalGlslPanel({
  splatEffects,
}: {
  readonly splatEffects: SplatEffectsState;
}) {
  const isFractalFireActive = splatEffects.settings.mode === "fractalFireRing";
  const fractal = splatEffects.settings.fractalBreathing;

  return (
    <div className="perf-panel__settings" aria-label="Experimental GLSL settings">
      <p className="perf-panel__note">
        Prototype GLSL fields applied directly to splat centers and colors. These are volumetric
        effects, not screen overlays.
      </p>
      <button
        aria-pressed={isFractalFireActive}
        type="button"
        onClick={() => splatEffects.setMode("fractalFireRing")}
      >
        {isFractalFireActive ? "Fractal Fire Ring Active" : "Enable Fractal Fire Ring"}
      </button>
      <div className="perf-panel__metrics">
        <Metric label="Shared Controls" value="Displacement Effects" />
        <Metric label="Radius" value={`${fractal.radiusMeters.toFixed(2)}m`} />
        <Metric label="Displacement" value={`${fractal.displacementMeters.toFixed(2)}m`} />
        <Metric label="Frequency" value={fractal.frequency.toFixed(2)} />
        <Metric label="Color" value={fractal.colorIntensity.toFixed(2)} />
      </div>
    </div>
  );
}

function Metric({ label, value }: { readonly label: string; readonly value: string }) {
  return (
    <div className="perf-panel__metric">
      <dt>{label}</dt>
      <dd>{value}</dd>
    </div>
  );
}
