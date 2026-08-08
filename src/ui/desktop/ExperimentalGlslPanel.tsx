import type { ReactNode } from "react";
import {
  SCENE_EFFECT_RADIUS_DEFAULT_METERS,
  SCENE_EFFECT_RADIUS_MAX_METERS,
  SCENE_EFFECT_RADIUS_MIN_METERS,
} from "../../config/effectScale";
import type { SplatEffectsState } from "../../splatEffects/splatEffectTypes";

export function ExperimentalGlslPanel({
  splatEffects,
}: {
  readonly splatEffects: SplatEffectsState;
}) {
  const isFractalFireActive = splatEffects.settings.mode === "fractalFireRing";
  const isMatrixRainActive = splatEffects.settings.mode === "matrixRain";
  const isPassiveCurlActive = splatEffects.settings.mode === "passiveCurlNoise";
  const fractal = splatEffects.settings.fractalBreathing;
  const matrixRain = splatEffects.settings.matrixRain;
  const disableExperimentalGlsl = () => {
    splatEffects.setMode("off");
    splatEffects.pause();
  };
  const toggleFractalFireRing = () => {
    if (isFractalFireActive) {
      disableExperimentalGlsl();
      return;
    }

    splatEffects.setMode("fractalFireRing");
    splatEffects.setFractalBreathingValue("colorIntensity", 1);
    splatEffects.setFractalBreathingValue("displacementMeters", 0.85);
    splatEffects.setFractalBreathingValue("frequency", 4.25);
    splatEffects.setFractalBreathingValue("radiusMeters", SCENE_EFFECT_RADIUS_DEFAULT_METERS);
    splatEffects.restart();
  };
  const togglePassiveCurlNoise = () => {
    if (isPassiveCurlActive) {
      splatEffects.setMode("off");
      splatEffects.pause();
      return;
    }

    splatEffects.setMode("passiveCurlNoise");
    splatEffects.setFractalBreathingValue("colorIntensity", 0.65);
    splatEffects.setFractalBreathingValue("displacementMeters", 0.55);
    splatEffects.setFractalBreathingValue("frequency", 2.6);
    splatEffects.setFractalBreathingValue("radiusMeters", SCENE_EFFECT_RADIUS_DEFAULT_METERS);
    splatEffects.restart();
  };
  const toggleMatrixRain = () => {
    if (isMatrixRainActive) {
      disableExperimentalGlsl();
      return;
    }

    splatEffects.setMode("matrixRain");
    splatEffects.setFractalBreathingValue("colorIntensity", 1);
    splatEffects.setFractalBreathingValue("displacementMeters", 1.2);
    splatEffects.setFractalBreathingValue("frequency", 5.5);
    splatEffects.setFractalBreathingValue("radiusMeters", SCENE_EFFECT_RADIUS_DEFAULT_METERS);
    splatEffects.restart();
  };

  return (
    <div className="perf-panel__settings" aria-label="Experimental GLSL settings">
      <p className="perf-panel__note">
        Prototype GLSL fields applied directly to splat centers and colors. These are volumetric
        effects, not screen overlays.
      </p>
      <button aria-pressed={isFractalFireActive} type="button" onClick={toggleFractalFireRing}>
        {isFractalFireActive ? "Disable Fractal Fire Ring" : "Enable Fractal Fire Ring"}
      </button>
      <button aria-pressed={isPassiveCurlActive} type="button" onClick={togglePassiveCurlNoise}>
        {isPassiveCurlActive ? "Disable Passive Curl Noise" : "Enable Passive Curl Noise"}
      </button>
      <button aria-pressed={isMatrixRainActive} type="button" onClick={toggleMatrixRain}>
        {isMatrixRainActive ? "Disable Matrix Rain" : "Enable Matrix Rain"}
      </button>
      <ControlRow
        label={
          isMatrixRainActive
            ? `Coverage Radius ${fractal.radiusMeters.toFixed(2)}m`
            : `Radius ${fractal.radiusMeters.toFixed(2)}m`
        }
      >
        <input
          max={SCENE_EFFECT_RADIUS_MAX_METERS}
          min={SCENE_EFFECT_RADIUS_MIN_METERS}
          onChange={(event) =>
            splatEffects.setFractalBreathingValue("radiusMeters", event.currentTarget.valueAsNumber)
          }
          step="1"
          type="range"
          value={fractal.radiusMeters}
        />
      </ControlRow>
      <ControlRow
        label={
          isMatrixRainActive
            ? `Rain Fall ${fractal.displacementMeters.toFixed(2)}m`
            : `Displacement ${fractal.displacementMeters.toFixed(2)}m`
        }
      >
        <input
          max="4.5"
          min="0"
          onChange={(event) =>
            splatEffects.setFractalBreathingValue(
              "displacementMeters",
              event.currentTarget.valueAsNumber,
            )
          }
          step="0.01"
          type="range"
          value={fractal.displacementMeters}
        />
      </ControlRow>
      <ControlRow
        label={
          isMatrixRainActive
            ? `Glyph Density ${fractal.frequency.toFixed(2)}`
            : `Frequency ${fractal.frequency.toFixed(2)}`
        }
      >
        <input
          max="16"
          min="-1"
          onChange={(event) =>
            splatEffects.setFractalBreathingValue("frequency", event.currentTarget.valueAsNumber)
          }
          step="0.05"
          type="range"
          value={fractal.frequency}
        />
      </ControlRow>
      <ControlRow
        label={
          isMatrixRainActive
            ? `Code Brightness ${fractal.colorIntensity.toFixed(2)}`
            : `Color ${fractal.colorIntensity.toFixed(2)}`
        }
      >
        <input
          max="1"
          min="0"
          onChange={(event) =>
            splatEffects.setFractalBreathingValue(
              "colorIntensity",
              event.currentTarget.valueAsNumber,
            )
          }
          step="0.01"
          type="range"
          value={fractal.colorIntensity}
        />
      </ControlRow>
      {isMatrixRainActive ? (
        <>
          <ControlRow label={`Scene Ghost Alpha ${matrixRain.dormantAlpha.toFixed(3)}`}>
            <input
              max="0.4"
              min="0"
              onChange={(event) =>
                splatEffects.setMatrixRainValue("dormantAlpha", event.currentTarget.valueAsNumber)
              }
              step="0.005"
              type="range"
              value={matrixRain.dormantAlpha}
            />
          </ControlRow>
          <ControlRow label={`Rain Reveal Boost ${matrixRain.revealBoost.toFixed(2)}x`}>
            <input
              max="6"
              min="0.1"
              onChange={(event) =>
                splatEffects.setMatrixRainValue("revealBoost", event.currentTarget.valueAsNumber)
              }
              step="0.05"
              type="range"
              value={matrixRain.revealBoost}
            />
          </ControlRow>
          <ControlRow label={`Ground Crawl ${matrixRain.crawlStrength.toFixed(2)}`}>
            <input
              max="1"
              min="0"
              onChange={(event) =>
                splatEffects.setMatrixRainValue("crawlStrength", event.currentTarget.valueAsNumber)
              }
              step="0.01"
              type="range"
              value={matrixRain.crawlStrength}
            />
          </ControlRow>
          <ControlRow label={`Sky Snow Suppression ${matrixRain.snowSuppression.toFixed(2)}`}>
            <input
              max="1"
              min="0"
              onChange={(event) =>
                splatEffects.setMatrixRainValue(
                  "snowSuppression",
                  event.currentTarget.valueAsNumber,
                )
              }
              step="0.01"
              type="range"
              value={matrixRain.snowSuppression}
            />
          </ControlRow>
          <ControlRow label={`Rain Lit Alpha ${matrixRain.activeAlpha.toFixed(2)}`}>
            <input
              max="1"
              min="0"
              onChange={(event) =>
                splatEffects.setMatrixRainValue("activeAlpha", event.currentTarget.valueAsNumber)
              }
              step="0.01"
              type="range"
              value={matrixRain.activeAlpha}
            />
          </ControlRow>
          <ControlRow label={`Ghost Splat Scale ${matrixRain.dormantScale.toFixed(2)}x`}>
            <input
              max="1"
              min="0.01"
              onChange={(event) =>
                splatEffects.setMatrixRainValue("dormantScale", event.currentTarget.valueAsNumber)
              }
              step="0.01"
              type="range"
              value={matrixRain.dormantScale}
            />
          </ControlRow>
          <ControlRow label={`Rain Lit Splat Scale ${matrixRain.activeScale.toFixed(2)}x`}>
            <input
              max="1.5"
              min="0.01"
              onChange={(event) =>
                splatEffects.setMatrixRainValue("activeScale", event.currentTarget.valueAsNumber)
              }
              step="0.01"
              type="range"
              value={matrixRain.activeScale}
            />
          </ControlRow>
        </>
      ) : null}
      <ControlRow label={`Center X ${fractal.centerX.toFixed(2)}`}>
        <input
          max="10"
          min="-10"
          onChange={(event) =>
            splatEffects.setFractalBreathingValue("centerX", event.currentTarget.valueAsNumber)
          }
          step="0.05"
          type="range"
          value={fractal.centerX}
        />
      </ControlRow>
      <ControlRow label={`Center Y ${fractal.centerY.toFixed(2)}`}>
        <input
          max="10"
          min="-10"
          onChange={(event) =>
            splatEffects.setFractalBreathingValue("centerY", event.currentTarget.valueAsNumber)
          }
          step="0.05"
          type="range"
          value={fractal.centerY}
        />
      </ControlRow>
      <ControlRow label={`Center Z ${fractal.centerZ.toFixed(2)}`}>
        <input
          max="10"
          min="-10"
          onChange={(event) =>
            splatEffects.setFractalBreathingValue("centerZ", event.currentTarget.valueAsNumber)
          }
          step="0.05"
          type="range"
          value={fractal.centerZ}
        />
      </ControlRow>
      <label className="perf-panel__toggle">
        <input
          checked={fractal.debugField}
          onChange={(event) =>
            splatEffects.setFractalBreathingValue("debugField", event.currentTarget.checked)
          }
          type="checkbox"
        />
        {fractal.debugField ? "Debug Field Enabled" : "Debug Field Disabled"}
      </label>
    </div>
  );
}

function ControlRow({
  children,
  label,
}: {
  readonly children: ReactNode;
  readonly label: string;
}) {
  return (
    <div className="perf-panel__control">
      <span>{label}</span>
      {children}
    </div>
  );
}
