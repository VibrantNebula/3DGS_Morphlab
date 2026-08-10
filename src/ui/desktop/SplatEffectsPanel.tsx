import { type ReactNode, useRef } from "react";
import {
  LOCAL_EFFECT_RADIUS_MAX_METERS,
  LOCAL_EFFECT_RADIUS_MIN_METERS,
  SCENE_EFFECT_RADIUS_MAX_METERS,
  SCENE_EFFECT_RADIUS_MIN_METERS,
} from "../../config/effectScale";
import type {
  SplatEffectAxis,
  SplatEffectMode,
  SplatEffectPlaybackMode,
  SplatEffectsState,
} from "../../splatEffects/splatEffectTypes";
import { useSplatEffectSettings } from "../../splatEffects/useSplatEffects";
import { SelectorStepperButtons } from "./SelectorStepperButtons";
import { ToggleStatusLabel } from "./ToggleStatusLabel";

const SPLAT_EFFECT_MODE_OPTIONS: readonly { readonly value: SplatEffectMode }[] = [
  { value: "twist" },
  { value: "volumetricKaleidoscope" },
  { value: "screenKaleidoscope" },
  { value: "fractalBreathing" },
  { value: "squareKaleidoscopicIfs" },
  { value: "hexKaleidoscopicIfs" },
  { value: "fractalTruchetMaze" },
  { value: "periodicDomainWarpedTessellation" },
  { value: "polarLogRadialTunnel" },
  { value: "flowerOfLifeLattice" },
  { value: "sierpinskiMirrorMandala" },
  { value: "apollonianCirclePackingTessellation" },
  { value: "kochSnowflakeHexTiling" },
  { value: "recursiveSquareTempleTessellation" },
  { value: "apollonianFlowerOfLife" },
  { value: "breathingOvalNet" },
  { value: "radialBloomTunnel" },
  { value: "flowingRibbonLattice" },
  { value: "ornamentalCarpetWarp" },
  { value: "geometricGlyphCathedral" },
  { value: "radialRibbonCarpetHybrid" },
  { value: "girihDecagon" },
  { value: "girihPentagon" },
  { value: "girihRhombus" },
  { value: "girihBowTie" },
  { value: "girihElongatedHexagon" },
  { value: "girihTileSet" },
  { value: "wallpaperP4m" },
  { value: "wallpaperP6m" },
  { value: "wallpaperPmm" },
  { value: "wallpaperCmm" },
  { value: "wallpaperP4g" },
  { value: "wallpaperP3m1" },
  { value: "wallpaperMosqueHybrid" },
  { value: "arabicStarEight" },
  { value: "arabicStarTen" },
  { value: "arabicStarTwelve" },
  { value: "arabicStarSixteen" },
  { value: "arabicRosetteCeiling" },
  { value: "mandelbulbBloom" },
  { value: "mengerTunnel" },
  { value: "juliaOrbitWeb" },
  { value: "kleinBottleFlow" },
  { value: "hypercubeLattice" },
  { value: "strangeAttractorFog" },
  { value: "voronoiNebula" },
  { value: "ridgedNoiseTemple" },
  { value: "curlStorm" },
  { value: "quaternionRose" },
  { value: "perlinMarbleVeins" },
  { value: "cellularPulseField" },
  { value: "interferenceMoire" },
  { value: "cantorDustVeil" },
  { value: "dragonCurveLattice" },
  { value: "lissajousKnotField" },
  { value: "reactionDiffusionSkin" },
  { value: "worleyCrackleShells" },
  { value: "simplexAurora" },
  { value: "logarithmicShellCascade" },
  { value: "kaleidoNoiseCathedral" },
  { value: "orbitTrapMandala" },
];

const SPLAT_EFFECT_PLAYBACK_OPTIONS: readonly { readonly value: SplatEffectPlaybackMode }[] = [
  { value: "cosineLoop" },
  { value: "boomerang" },
  { value: "seamlessLoop" },
  { value: "loop" },
  { value: "once" },
];

export function SplatEffectsPanel({
  splatEffects,
}: {
  readonly splatEffects: SplatEffectsState;
}) {
  const settings = useSplatEffectSettings(splatEffects);
  const timeline = settings.timeline;
  const fractal = settings.fractalBreathing;
  const gearyTiles = settings.gearyTilesReveal;
  const ribbon = settings.ribbonLattice;
  const twist = settings.twist;
  const volumetric = settings.volumetricKaleidoscope;
  const screen = settings.screenKaleidoscope;
  const lastActiveModeRef = useRef<SplatEffectMode>("girihDecagon");
  const displacementEnabled = settings.mode !== "off";

  if (settings.mode !== "off") {
    lastActiveModeRef.current = settings.mode;
  }

  const selectedEffectMode = settings.mode === "off" ? lastActiveModeRef.current : settings.mode;
  const setDisplacementEnabled = (enabled: boolean) => {
    splatEffects.setMode(enabled ? lastActiveModeRef.current : "off");
  };
  const selectEffectMode = (mode: SplatEffectMode) => {
    if (mode === "off") {
      splatEffects.setMode("off");
      return;
    }
    lastActiveModeRef.current = mode;
    splatEffects.setMode(mode);
  };

  return (
    <div className="perf-panel__settings" aria-label="Splat effect settings">
      <ToggleStatusLabel enabled={displacementEnabled}>
        <input
          checked={displacementEnabled}
          onChange={(event) => setDisplacementEnabled(event.currentTarget.checked)}
          type="checkbox"
        />
        {displacementEnabled ? "Displacement Enabled" : "Displacement Disabled"}
      </ToggleStatusLabel>

      <label className="desktop-hud__select-label" htmlFor="splat-effect-mode">
        Effect Mode
      </label>
      <select
        aria-label="Effect Mode"
        className="desktop-hud__select"
        id="splat-effect-mode"
        onChange={(event) => selectEffectMode(readSplatEffectMode(event.currentTarget.value))}
        value={selectedEffectMode}
      >
        <EffectModeOptions />
      </select>
      <SelectorStepperButtons
        ariaLabel="Cycle displacement effect modes"
        onChange={selectEffectMode}
        options={SPLAT_EFFECT_MODE_OPTIONS}
        value={selectedEffectMode}
      />

      {!displacementEnabled ? (
        <p className="perf-panel__note">
          Choose a displacement recipe, then enable it to animate splat-space effects.
        </p>
      ) : null}

      {displacementEnabled ? (
        <details className="perf-panel__subdetails" open>
          <summary>Timeline</summary>
          <div className="perf-panel__subsettings">
            <div className="splat-effect-transport">
              <button
                type="button"
                onClick={timeline.isPlaying ? splatEffects.pause : splatEffects.play}
              >
                {timeline.isPlaying ? "Pause" : "Play"}
              </button>
              <button type="button" onClick={splatEffects.restart}>
                Restart
              </button>
            </div>
            <ControlRow label={`Progress ${(timeline.progress * 100).toFixed(0)}%`}>
              <input
                max="1"
                min="0"
                onChange={(event) => splatEffects.seekProgress(event.currentTarget.valueAsNumber)}
                step="0.01"
                type="range"
                value={timeline.progress}
              />
            </ControlRow>
            <ControlRow label={`Duration ${timeline.durationSeconds.toFixed(1)}s`}>
              <input
                max="60"
                min="0.25"
                onChange={(event) =>
                  splatEffects.setTimelineValue(
                    "durationSeconds",
                    event.currentTarget.valueAsNumber,
                  )
                }
                step="0.25"
                type="range"
                value={timeline.durationSeconds}
              />
            </ControlRow>
            <label className="perf-panel__control">
              <span>Playback</span>
              <select
                onChange={(event) =>
                  splatEffects.setTimelineValue(
                    "playbackMode",
                    readPlaybackMode(event.currentTarget.value),
                  )
                }
                value={timeline.playbackMode}
              >
                <option value="cosineLoop">Cosine Loop (WIP)</option>
                <option value="boomerang">Boomerang (WIP)</option>
                <option value="seamlessLoop">Seamless Loop (WIP)</option>
                <option value="loop">Loop (WIP)</option>
                <option value="once">Once (WIP)</option>
              </select>
              <SelectorStepperButtons
                ariaLabel="Cycle displacement playback modes"
                onChange={(value) => splatEffects.setTimelineValue("playbackMode", value)}
                options={SPLAT_EFFECT_PLAYBACK_OPTIONS}
                value={timeline.playbackMode}
              />
            </label>
          </div>
        </details>
      ) : null}

      {displacementEnabled && isFractalTessellationMode(settings.mode) ? (
        <details className="perf-panel__subdetails" open>
          <summary>{readFractalTessellationLabel(settings.mode)}</summary>
          <div className="perf-panel__subsettings">
            <p className="perf-panel__note">
              True splat-space displacement and color. Uses the shared timeline; no screen overlay.
            </p>
            <ControlRow label={`Radius ${fractal.radiusMeters.toFixed(2)}m`}>
              <input
                max={SCENE_EFFECT_RADIUS_MAX_METERS}
                min={SCENE_EFFECT_RADIUS_MIN_METERS}
                onChange={(event) =>
                  splatEffects.setFractalBreathingValue(
                    "radiusMeters",
                    event.currentTarget.valueAsNumber,
                  )
                }
                step="0.05"
                type="range"
                value={fractal.radiusMeters}
              />
            </ControlRow>
            <ControlRow label={`Displacement ${fractal.displacementMeters.toFixed(2)}m`}>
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
            <ControlRow label={`Frequency ${fractal.frequency.toFixed(2)}`}>
              <input
                max="16"
                min="-1"
                onChange={(event) =>
                  splatEffects.setFractalBreathingValue(
                    "frequency",
                    event.currentTarget.valueAsNumber,
                  )
                }
                step="0.05"
                type="range"
                value={fractal.frequency}
              />
            </ControlRow>
            <ControlRow label={`Color ${fractal.colorIntensity.toFixed(2)}`}>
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
            <VectorNumberFields
              labels={["Center X", "Center Y", "Center Z"]}
              onChange={(field, value) => splatEffects.setFractalBreathingValue(field, value)}
              values={fractal}
            />
            <ToggleStatusLabel enabled={fractal.debugField}>
              <input
                checked={fractal.debugField}
                onChange={(event) =>
                  splatEffects.setFractalBreathingValue("debugField", event.currentTarget.checked)
                }
                type="checkbox"
              />
              {fractal.debugField ? "Debug Field Enabled" : "Debug Field Disabled"}
            </ToggleStatusLabel>
          </div>
        </details>
      ) : null}

      {displacementEnabled && settings.mode === "flowingRibbonLattice" ? (
        <details className="perf-panel__subdetails" open>
          <summary>Ribbon Lattice Family</summary>
          <div className="perf-panel__subsettings">
            <ControlRow label={`Symmetry ${ribbon.symmetry}`}>
              <input
                max="12"
                min="3"
                onChange={(event) =>
                  splatEffects.setRibbonLatticeValue("symmetry", event.currentTarget.valueAsNumber)
                }
                step="1"
                type="range"
                value={ribbon.symmetry}
              />
            </ControlRow>
            <ControlRow label={`Cell Density ${ribbon.cellDensity.toFixed(2)}`}>
              <input
                max="8"
                min="0.8"
                onChange={(event) =>
                  splatEffects.setRibbonLatticeValue(
                    "cellDensity",
                    event.currentTarget.valueAsNumber,
                  )
                }
                step="0.05"
                type="range"
                value={ribbon.cellDensity}
              />
            </ControlRow>
            <ControlRow label={`Ribbon Width ${ribbon.ribbonWidth.toFixed(3)}`}>
              <input
                max="0.2"
                min="0.015"
                onChange={(event) =>
                  splatEffects.setRibbonLatticeValue(
                    "ribbonWidth",
                    event.currentTarget.valueAsNumber,
                  )
                }
                step="0.005"
                type="range"
                value={ribbon.ribbonWidth}
              />
            </ControlRow>
            <ControlRow label={`Fold Strength ${ribbon.foldStrength.toFixed(2)}`}>
              <input
                max="1.5"
                min="0"
                onChange={(event) =>
                  splatEffects.setRibbonLatticeValue(
                    "foldStrength",
                    event.currentTarget.valueAsNumber,
                  )
                }
                step="0.05"
                type="range"
                value={ribbon.foldStrength}
              />
            </ControlRow>
            <ControlRow label={`Twist ${ribbon.twist.toFixed(2)}`}>
              <input
                max="1.5"
                min="-1.5"
                onChange={(event) =>
                  splatEffects.setRibbonLatticeValue("twist", event.currentTarget.valueAsNumber)
                }
                step="0.05"
                type="range"
                value={ribbon.twist}
              />
            </ControlRow>
            <ControlRow label={`Color Phase ${ribbon.colorPhase.toFixed(2)}`}>
              <input
                max="2"
                min="-2"
                onChange={(event) =>
                  splatEffects.setRibbonLatticeValue(
                    "colorPhase",
                    event.currentTarget.valueAsNumber,
                  )
                }
                step="0.05"
                type="range"
                value={ribbon.colorPhase}
              />
            </ControlRow>
          </div>
        </details>
      ) : null}

      {displacementEnabled && settings.mode === "fractalTruchetMaze" ? (
        <details className="perf-panel__subdetails" open>
          <summary>Geary Tiles Reveal Family</summary>
          <div className="perf-panel__subsettings">
            <ControlRow label={`Cell Density ${gearyTiles.cellDensity.toFixed(2)}`}>
              <input
                max="8"
                min="0.8"
                onChange={(event) =>
                  splatEffects.setGearyTilesRevealValue(
                    "cellDensity",
                    event.currentTarget.valueAsNumber,
                  )
                }
                step="0.05"
                type="range"
                value={gearyTiles.cellDensity}
              />
            </ControlRow>
            <ControlRow label={`Line Width ${gearyTiles.lineWidth.toFixed(3)}`}>
              <input
                max="0.2"
                min="0.015"
                onChange={(event) =>
                  splatEffects.setGearyTilesRevealValue(
                    "lineWidth",
                    event.currentTarget.valueAsNumber,
                  )
                }
                step="0.005"
                type="range"
                value={gearyTiles.lineWidth}
              />
            </ControlRow>
            <ControlRow label={`Reveal ${gearyTiles.revealSharpness.toFixed(2)}`}>
              <input
                max="1"
                min="0.05"
                onChange={(event) =>
                  splatEffects.setGearyTilesRevealValue(
                    "revealSharpness",
                    event.currentTarget.valueAsNumber,
                  )
                }
                step="0.05"
                type="range"
                value={gearyTiles.revealSharpness}
              />
            </ControlRow>
            <ControlRow label={`Twist ${gearyTiles.twist.toFixed(2)}`}>
              <input
                max="1.5"
                min="-1.5"
                onChange={(event) =>
                  splatEffects.setGearyTilesRevealValue("twist", event.currentTarget.valueAsNumber)
                }
                step="0.05"
                type="range"
                value={gearyTiles.twist}
              />
            </ControlRow>
            <ControlRow label={`Color Phase ${gearyTiles.colorPhase.toFixed(2)}`}>
              <input
                max="2"
                min="-2"
                onChange={(event) =>
                  splatEffects.setGearyTilesRevealValue(
                    "colorPhase",
                    event.currentTarget.valueAsNumber,
                  )
                }
                step="0.05"
                type="range"
                value={gearyTiles.colorPhase}
              />
            </ControlRow>
          </div>
        </details>
      ) : null}

      {displacementEnabled && settings.mode === "twist" ? (
        <details className="perf-panel__subdetails" open>
          <summary>Volumetric Twist (Prototype)</summary>
          <div className="perf-panel__subsettings">
            <AxisSelect
              includeXyz
              label="Axis"
              onChange={(axis) => splatEffects.setTwistValue("axis", axis)}
              value={twist.axis}
            />
            <ControlRow label={`Ramp Start ${twist.strengthStart.toFixed(3)}`}>
              <input
                max="0.12"
                min="-0.12"
                onChange={(event) =>
                  splatEffects.setTwistValue("strengthStart", event.currentTarget.valueAsNumber)
                }
                step="0.001"
                type="range"
                value={twist.strengthStart}
              />
            </ControlRow>
            <ControlRow label={`Ramp End ${twist.strengthEnd.toFixed(3)}`}>
              <input
                max="0.12"
                min="-0.12"
                onChange={(event) =>
                  splatEffects.setTwistValue("strengthEnd", event.currentTarget.valueAsNumber)
                }
                step="0.001"
                type="range"
                value={twist.strengthEnd}
              />
            </ControlRow>
            <ControlRow label={`Effect Scale ${twist.effectScale.toFixed(2)}x`}>
              <input
                max="4"
                min="0.05"
                onChange={(event) =>
                  splatEffects.setTwistValue("effectScale", event.currentTarget.valueAsNumber)
                }
                step="0.05"
                type="range"
                value={twist.effectScale}
              />
            </ControlRow>
            <ControlRow label={`Emitters ${twist.emitterCount}`}>
              <input
                max="6"
                min="1"
                onChange={(event) =>
                  splatEffects.setTwistValue("emitterCount", event.currentTarget.valueAsNumber)
                }
                step="1"
                type="range"
                value={twist.emitterCount}
              />
            </ControlRow>
            <ControlRow label={`Emitter Radius ${twist.emitterRadius.toFixed(2)}m`}>
              <input
                max={LOCAL_EFFECT_RADIUS_MAX_METERS}
                min="0"
                onChange={(event) =>
                  splatEffects.setTwistValue("emitterRadius", event.currentTarget.valueAsNumber)
                }
                step="0.05"
                type="range"
                value={twist.emitterRadius}
              />
            </ControlRow>
            <ControlRow label={`Influence Radius ${twist.influenceRadius.toFixed(2)}m`}>
              <input
                max={LOCAL_EFFECT_RADIUS_MAX_METERS}
                min={LOCAL_EFFECT_RADIUS_MIN_METERS}
                onChange={(event) =>
                  splatEffects.setTwistValue("influenceRadius", event.currentTarget.valueAsNumber)
                }
                step="0.05"
                type="range"
                value={twist.influenceRadius}
              />
            </ControlRow>
            <ControlRow label={`Falloff ${twist.falloff.toFixed(2)}`}>
              <input
                max="8"
                min="0.25"
                onChange={(event) =>
                  splatEffects.setTwistValue("falloff", event.currentTarget.valueAsNumber)
                }
                step="0.25"
                type="range"
                value={twist.falloff}
              />
            </ControlRow>
            <VectorNumberFields
              labels={["Center X", "Center Y", "Center Z"]}
              onChange={(field, value) => splatEffects.setTwistValue(field, value)}
              values={twist}
            />
            <ToggleStatusLabel enabled={twist.debugField}>
              <input
                checked={twist.debugField}
                onChange={(event) =>
                  splatEffects.setTwistValue("debugField", event.currentTarget.checked)
                }
                type="checkbox"
              />
              {twist.debugField ? "Debug Field Enabled" : "Debug Field Disabled"}
            </ToggleStatusLabel>
            <ToggleStatusLabel enabled={twist.debugTint}>
              <input
                checked={twist.debugTint}
                onChange={(event) =>
                  splatEffects.setTwistValue("debugTint", event.currentTarget.checked)
                }
                type="checkbox"
              />
              {twist.debugTint ? "Debug Tint Enabled" : "Debug Tint Disabled"}
            </ToggleStatusLabel>
          </div>
        </details>
      ) : null}

      {displacementEnabled && settings.mode === "volumetricKaleidoscope" ? (
        <details className="perf-panel__subdetails" open>
          <summary>3DGS-Aware Kaleidoscope (Prototype)</summary>
          <div className="perf-panel__subsettings">
            <p className="perf-panel__note">
              Duplicates the active splat volume into real 3D sectors. Expect extra draw and memory
              cost.
            </p>
            <AxisSelect
              includeXyz
              label="Axis"
              onChange={(axis) => splatEffects.setVolumetricKaleidoscopeValue("axis", axis)}
              preferYFirst
              value={volumetric.axis}
            />
            <ToggleStatusLabel enabled={volumetric.mirrorAlternateInstances}>
              <input
                checked={volumetric.mirrorAlternateInstances}
                onChange={(event) =>
                  splatEffects.setVolumetricKaleidoscopeValue(
                    "mirrorAlternateInstances",
                    event.currentTarget.checked,
                  )
                }
                type="checkbox"
              />
              {volumetric.mirrorAlternateInstances
                ? "Mirror Alternate Sectors Enabled"
                : "Mirror Alternate Sectors Disabled"}
            </ToggleStatusLabel>
            <ControlRow label={`Instances ${volumetric.instanceCount}`}>
              <input
                max="6"
                min="1"
                onChange={(event) =>
                  splatEffects.setVolumetricKaleidoscopeValue(
                    "instanceCount",
                    event.currentTarget.valueAsNumber,
                  )
                }
                step="1"
                type="range"
                value={volumetric.instanceCount}
              />
            </ControlRow>
            <ControlRow label={`Phase ${volumetric.phaseDegrees.toFixed(0)} deg`}>
              <input
                max="180"
                min="-180"
                onChange={(event) =>
                  splatEffects.setVolumetricKaleidoscopeValue(
                    "phaseDegrees",
                    event.currentTarget.valueAsNumber,
                  )
                }
                step="1"
                type="range"
                value={volumetric.phaseDegrees}
              />
            </ControlRow>
            <VectorNumberFields
              labels={["Pivot X", "Pivot Y", "Pivot Z"]}
              onChange={(field, value) => splatEffects.setVolumetricKaleidoscopeValue(field, value)}
              values={volumetric}
            />
            <ToggleStatusLabel enabled={volumetric.debugField}>
              <input
                checked={volumetric.debugField}
                onChange={(event) =>
                  splatEffects.setVolumetricKaleidoscopeValue(
                    "debugField",
                    event.currentTarget.checked,
                  )
                }
                type="checkbox"
              />
              {volumetric.debugField ? "Debug Field Enabled" : "Debug Field Disabled"}
            </ToggleStatusLabel>
          </div>
        </details>
      ) : null}

      {displacementEnabled && settings.mode === "screenKaleidoscope" ? (
        <details className="perf-panel__subdetails" open>
          <summary>2D Kaleidoscope Placeholder</summary>
          <div className="perf-panel__subsettings">
            <p className="perf-panel__note">
              Reserved for a future stereo-safe postprocess pass. It is intentionally not active
              yet.
            </p>
            <Metric label="Sides" value={screen.sides.toString()} />
            <Metric
              label="Center"
              value={`${screen.centerX.toFixed(2)}, ${screen.centerY.toFixed(2)}`}
            />
            <Metric label="Angle" value={`${screen.angleDegrees.toFixed(0)} deg`} />
          </div>
        </details>
      ) : null}

      <button type="button" onClick={splatEffects.resetEffects}>
        Reset Splat Effects
      </button>
    </div>
  );
}

function AxisSelect({
  includeXyz = false,
  label,
  onChange,
  preferYFirst = false,
  value,
}: {
  readonly includeXyz?: boolean;
  readonly label: string;
  readonly onChange: (axis: SplatEffectAxis) => void;
  readonly preferYFirst?: boolean;
  readonly value: SplatEffectAxis;
}) {
  const axes = preferYFirst ? (["y", "x", "z"] as const) : (["x", "y", "z"] as const);
  return (
    <label className="perf-panel__control">
      <span>{label}</span>
      <select
        onChange={(event) => onChange(readSplatEffectAxis(event.currentTarget.value))}
        value={value}
      >
        {axes.map((axis) => (
          <option key={axis} value={axis}>
            {axis.toUpperCase()}
          </option>
        ))}
        {includeXyz ? <option value="xyz">XYZ</option> : null}
      </select>
    </label>
  );
}

function VectorNumberFields({
  labels,
  onChange,
  values,
}: {
  readonly labels: readonly [string, string, string];
  readonly onChange: (field: "centerX" | "centerY" | "centerZ", value: number) => void;
  readonly values: {
    readonly centerX: number;
    readonly centerY: number;
    readonly centerZ: number;
  };
}) {
  return (
    <div className="perf-panel__vector">
      {(["centerX", "centerY", "centerZ"] as const).map((field, index) => (
        <label key={field}>
          <span>{labels[index]}</span>
          <input
            max="10"
            min="-10"
            onChange={(event) => onChange(field, event.currentTarget.valueAsNumber)}
            step="0.05"
            type="number"
            value={values[field]}
          />
        </label>
      ))}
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

function ControlRow({ children, label }: { readonly children: ReactNode; readonly label: string }) {
  return (
    <div className="perf-panel__control">
      <span>{label}</span>
      {children}
    </div>
  );
}

function EffectModeOptions() {
  return (
    <>
      <optgroup label="Core Spatial Effects">
        <option value="twist">Volumetric Twist (Prototype)</option>
        <option value="volumetricKaleidoscope">3DGS-Aware Kaleidoscope (Prototype)</option>
        <option value="screenKaleidoscope">2D Kaleidoscope Placeholder (Prototype)</option>
      </optgroup>
      <optgroup label="Fractal Tessellations">
        <option value="fractalBreathing">Fractal Breathing (Prototype)</option>
        <option value="squareKaleidoscopicIfs">Square Tiled Kaleidoscopic IFS (Prototype)</option>
        <option value="hexKaleidoscopicIfs">Hex Tiled Kaleidoscopic IFS (Prototype)</option>
        <option value="fractalTruchetMaze">Geary Tiles Reveal / Truchet Maze (Prototype)</option>
        <option value="periodicDomainWarpedTessellation">
          Periodic Domain Warped Tessellation (Prototype)
        </option>
        <option value="polarLogRadialTunnel">Polar / Log Radial Tunnel (Prototype)</option>
      </optgroup>
      <optgroup label="Recursive Geometry">
        <option value="flowerOfLifeLattice">Recursive Flower of Life Lattice (Prototype)</option>
        <option value="sierpinskiMirrorMandala">Sierpinski Mirror Mandala (Prototype)</option>
        <option value="apollonianCirclePackingTessellation">
          Apollonian Circle Packing Tessellation (Prototype)
        </option>
        <option value="kochSnowflakeHexTiling">Koch Snowflake Hex Tiling (Prototype)</option>
        <option value="recursiveSquareTempleTessellation">
          Recursive Square Temple Tessellation (Prototype)
        </option>
        <option value="apollonianFlowerOfLife">Apollonian Flower of Life (Prototype)</option>
      </optgroup>
      <optgroup label="Ornamental Motion Fields">
        <option value="breathingOvalNet">Breathing Oval Net (Prototype)</option>
        <option value="radialBloomTunnel">Radial Bloom Tunnel (Prototype)</option>
        <option value="flowingRibbonLattice">Flowing Ribbon Lattice (Prototype)</option>
        <option value="ornamentalCarpetWarp">Ornamental Carpet Warp (Prototype)</option>
        <option value="geometricGlyphCathedral">Geometric Glyph Cathedral (Prototype)</option>
        <option value="radialRibbonCarpetHybrid">Radial Ribbon Carpet Hybrid (Prototype)</option>
      </optgroup>
      <optgroup label="Girih Tiles">
        <option value="girihDecagon">Girih Decagon (Prototype)</option>
        <option value="girihPentagon">Girih Pentagon (Prototype)</option>
        <option value="girihRhombus">Girih Rhombus (Prototype)</option>
        <option value="girihBowTie">Girih Bow Tie (Prototype)</option>
        <option value="girihElongatedHexagon">Girih Elongated Hexagon (Prototype)</option>
        <option value="girihTileSet">Girih Tile Set (Prototype)</option>
      </optgroup>
      <optgroup label="Wallpaper Symmetry">
        <option value="wallpaperP4m">Wallpaper p4m (Prototype)</option>
        <option value="wallpaperP6m">Wallpaper p6m (Prototype)</option>
        <option value="wallpaperPmm">Wallpaper pmm (Prototype)</option>
        <option value="wallpaperCmm">Wallpaper cmm (Prototype)</option>
        <option value="wallpaperP4g">Wallpaper p4g (Prototype)</option>
        <option value="wallpaperP3m1">Wallpaper p3m1 (Prototype)</option>
        <option value="wallpaperMosqueHybrid">Wallpaper Mosque Hybrid (Prototype)</option>
      </optgroup>
      <optgroup label="Star Geometry">
        <option value="arabicStarEight">Arabic 8 Point Star (Prototype)</option>
        <option value="arabicStarTen">Arabic 10 Point Star (Prototype)</option>
        <option value="arabicStarTwelve">Arabic 12 Point Star (Prototype)</option>
        <option value="arabicStarSixteen">Arabic 16 Point Star (Prototype)</option>
        <option value="arabicRosetteCeiling">Arabic Rosette Ceiling (Prototype)</option>
      </optgroup>
      <optgroup label="Deep Fractal & Noise">
        <option value="mandelbulbBloom">Mandelbulb Bloom (Prototype)</option>
        <option value="mengerTunnel">Menger Tunnel (Prototype)</option>
        <option value="juliaOrbitWeb">Julia Orbit Web (Prototype)</option>
        <option value="kleinBottleFlow">Klein Bottle Flow (Prototype)</option>
        <option value="hypercubeLattice">Hypercube Lattice (Prototype)</option>
        <option value="strangeAttractorFog">Strange Attractor Field (Prototype)</option>
        <option value="voronoiNebula">Voronoi Nebula (Prototype)</option>
        <option value="ridgedNoiseTemple">Ridged Noise Temple (Prototype)</option>
        <option value="curlStorm">Curl Storm (Prototype)</option>
        <option value="quaternionRose">Quaternion Rose (Prototype)</option>
        <option value="perlinMarbleVeins">Perlin Marble Veins (Prototype)</option>
        <option value="cellularPulseField">Cellular Pulse Field (Prototype)</option>
        <option value="interferenceMoire">Interference Moire (Prototype)</option>
        <option value="cantorDustVeil">Cantor Dust Veil (Prototype)</option>
        <option value="dragonCurveLattice">Dragon Curve Lattice (Prototype)</option>
        <option value="lissajousKnotField">Lissajous Knot Field (Prototype)</option>
        <option value="reactionDiffusionSkin">Reaction Diffusion Skin (Prototype)</option>
        <option value="worleyCrackleShells">Worley Crackle Shells (Prototype)</option>
        <option value="simplexAurora">Simplex Aurora (Prototype)</option>
        <option value="logarithmicShellCascade">Logarithmic Shell Cascade (Prototype)</option>
        <option value="kaleidoNoiseCathedral">Kaleido Noise Cathedral (Prototype)</option>
        <option value="orbitTrapMandala">Orbit Trap Mandala (Prototype)</option>
      </optgroup>
      <optgroup label="Delete? / Curation Hold">
        <option value="lyapunovGarden">Lyapunov Garden (Delete?)</option>
        <option value="recursiveTorusKnots">Recursive Torus Knots (Delete?)</option>
        <option value="phyllotaxisVortex">Phyllotaxis Vortex (Delete?)</option>
      </optgroup>
    </>
  );
}

function readSplatEffectAxis(value: string): SplatEffectAxis {
  return value === "x" || value === "z" || value === "xyz" ? value : "y";
}

function readSplatEffectMode(value: string): SplatEffectMode {
  if (
    value === "fractalBreathing" ||
    value === "squareKaleidoscopicIfs" ||
    value === "hexKaleidoscopicIfs" ||
    value === "fractalTruchetMaze" ||
    value === "periodicDomainWarpedTessellation" ||
    value === "polarLogRadialTunnel" ||
    value === "flowerOfLifeLattice" ||
    value === "sierpinskiMirrorMandala" ||
    value === "apollonianCirclePackingTessellation" ||
    value === "kochSnowflakeHexTiling" ||
    value === "recursiveSquareTempleTessellation" ||
    value === "apollonianFlowerOfLife" ||
    value === "breathingOvalNet" ||
    value === "radialBloomTunnel" ||
    value === "flowingRibbonLattice" ||
    value === "ornamentalCarpetWarp" ||
    value === "geometricGlyphCathedral" ||
    value === "radialRibbonCarpetHybrid" ||
    value === "girihDecagon" ||
    value === "girihPentagon" ||
    value === "girihRhombus" ||
    value === "girihBowTie" ||
    value === "girihElongatedHexagon" ||
    value === "girihTileSet" ||
    value === "wallpaperP4m" ||
    value === "wallpaperP6m" ||
    value === "wallpaperPmm" ||
    value === "wallpaperCmm" ||
    value === "wallpaperP4g" ||
    value === "wallpaperP3m1" ||
    value === "wallpaperMosqueHybrid" ||
    value === "arabicStarEight" ||
    value === "arabicStarTen" ||
    value === "arabicStarTwelve" ||
    value === "arabicStarSixteen" ||
    value === "arabicRosetteCeiling" ||
    value === "mandelbulbBloom" ||
    value === "mengerTunnel" ||
    value === "juliaOrbitWeb" ||
    value === "kleinBottleFlow" ||
    value === "hypercubeLattice" ||
    value === "strangeAttractorFog" ||
    value === "lyapunovGarden" ||
    value === "voronoiNebula" ||
    value === "ridgedNoiseTemple" ||
    value === "curlStorm" ||
    value === "quaternionRose" ||
    value === "recursiveTorusKnots" ||
    value === "perlinMarbleVeins" ||
    value === "cellularPulseField" ||
    value === "interferenceMoire" ||
    value === "phyllotaxisVortex" ||
    value === "cantorDustVeil" ||
    value === "dragonCurveLattice" ||
    value === "lissajousKnotField" ||
    value === "reactionDiffusionSkin" ||
    value === "worleyCrackleShells" ||
    value === "simplexAurora" ||
    value === "logarithmicShellCascade" ||
    value === "kaleidoNoiseCathedral" ||
    value === "orbitTrapMandala" ||
    value === "twist" ||
    value === "screenKaleidoscope" ||
    value === "volumetricKaleidoscope"
  ) {
    return value;
  }
  return "off";
}

function isFractalTessellationMode(mode: SplatEffectMode): boolean {
  return (
    mode === "fractalBreathing" ||
    mode === "squareKaleidoscopicIfs" ||
    mode === "hexKaleidoscopicIfs" ||
    mode === "fractalTruchetMaze" ||
    mode === "periodicDomainWarpedTessellation" ||
    mode === "polarLogRadialTunnel" ||
    mode === "flowerOfLifeLattice" ||
    mode === "sierpinskiMirrorMandala" ||
    mode === "apollonianCirclePackingTessellation" ||
    mode === "kochSnowflakeHexTiling" ||
    mode === "recursiveSquareTempleTessellation" ||
    mode === "apollonianFlowerOfLife" ||
    mode === "breathingOvalNet" ||
    mode === "radialBloomTunnel" ||
    mode === "flowingRibbonLattice" ||
    mode === "ornamentalCarpetWarp" ||
    mode === "geometricGlyphCathedral" ||
    mode === "radialRibbonCarpetHybrid" ||
    mode === "girihDecagon" ||
    mode === "girihPentagon" ||
    mode === "girihRhombus" ||
    mode === "girihBowTie" ||
    mode === "girihElongatedHexagon" ||
    mode === "girihTileSet" ||
    mode === "wallpaperP4m" ||
    mode === "wallpaperP6m" ||
    mode === "wallpaperPmm" ||
    mode === "wallpaperCmm" ||
    mode === "wallpaperP4g" ||
    mode === "wallpaperP3m1" ||
    mode === "wallpaperMosqueHybrid" ||
    mode === "arabicStarEight" ||
    mode === "arabicStarTen" ||
    mode === "arabicStarTwelve" ||
    mode === "arabicStarSixteen" ||
    mode === "arabicRosetteCeiling" ||
    isDeepFractalNoiseMode(mode)
  );
}

function isDeepFractalNoiseMode(mode: SplatEffectMode): boolean {
  return (
    mode === "mandelbulbBloom" ||
    mode === "mengerTunnel" ||
    mode === "juliaOrbitWeb" ||
    mode === "kleinBottleFlow" ||
    mode === "hypercubeLattice" ||
    mode === "strangeAttractorFog" ||
    mode === "lyapunovGarden" ||
    mode === "voronoiNebula" ||
    mode === "ridgedNoiseTemple" ||
    mode === "curlStorm" ||
    mode === "quaternionRose" ||
    mode === "recursiveTorusKnots" ||
    mode === "perlinMarbleVeins" ||
    mode === "cellularPulseField" ||
    mode === "interferenceMoire" ||
    mode === "phyllotaxisVortex" ||
    mode === "cantorDustVeil" ||
    mode === "dragonCurveLattice" ||
    mode === "lissajousKnotField" ||
    mode === "reactionDiffusionSkin" ||
    mode === "worleyCrackleShells" ||
    mode === "simplexAurora" ||
    mode === "logarithmicShellCascade" ||
    mode === "kaleidoNoiseCathedral" ||
    mode === "orbitTrapMandala"
  );
}

function readFractalTessellationLabel(mode: SplatEffectMode): string {
  switch (mode) {
    case "squareKaleidoscopicIfs":
      return "Square tiled kaleidoscopic IFS (Prototype)";
    case "hexKaleidoscopicIfs":
      return "Hex tiled kaleidoscopic IFS (Prototype)";
    case "fractalTruchetMaze":
      return "Geary Tiles Reveal / Truchet Maze (Prototype)";
    case "periodicDomainWarpedTessellation":
      return "Periodic domain warped tessellation (Prototype)";
    case "polarLogRadialTunnel":
      return "Polar/log radial infinite tessellation tunnel (Prototype)";
    case "fractalBreathing":
      return "Fractal Breathing (Prototype)";
    case "flowerOfLifeLattice":
      return "Recursive Flower of Life Lattice (Prototype)";
    case "sierpinskiMirrorMandala":
      return "Sierpinski Mirror Mandala (Prototype)";
    case "apollonianCirclePackingTessellation":
      return "Apollonian Circle Packing Tessellation (Prototype)";
    case "kochSnowflakeHexTiling":
      return "Koch Snowflake Hex Tiling (Prototype)";
    case "recursiveSquareTempleTessellation":
      return "Recursive Square Temple Tessellation (Prototype)";
    case "apollonianFlowerOfLife":
      return "Apollonian Flower of Life (Prototype)";
    case "breathingOvalNet":
      return "Breathing Oval Net (Prototype)";
    case "radialBloomTunnel":
      return "Radial Bloom Tunnel (Prototype)";
    case "flowingRibbonLattice":
      return "Flowing Ribbon Lattice (Prototype)";
    case "ornamentalCarpetWarp":
      return "Ornamental Carpet Warp (Prototype)";
    case "geometricGlyphCathedral":
      return "Geometric Glyph Cathedral (Prototype)";
    case "radialRibbonCarpetHybrid":
      return "Radial Ribbon Carpet Hybrid (Prototype)";
    case "girihDecagon":
      return "Girih Decagon (Prototype)";
    case "girihPentagon":
      return "Girih Pentagon (Prototype)";
    case "girihRhombus":
      return "Girih Rhombus (Prototype)";
    case "girihBowTie":
      return "Girih Bow Tie (Prototype)";
    case "girihElongatedHexagon":
      return "Girih Elongated Hexagon (Prototype)";
    case "girihTileSet":
      return "Girih Tile Set (Prototype)";
    case "wallpaperP4m":
      return "Wallpaper p4m (Prototype)";
    case "wallpaperP6m":
      return "Wallpaper p6m (Prototype)";
    case "wallpaperPmm":
      return "Wallpaper pmm (Prototype)";
    case "wallpaperCmm":
      return "Wallpaper cmm (Prototype)";
    case "wallpaperP4g":
      return "Wallpaper p4g (Prototype)";
    case "wallpaperP3m1":
      return "Wallpaper p3m1 (Prototype)";
    case "wallpaperMosqueHybrid":
      return "Wallpaper Mosque Hybrid (Prototype)";
    case "arabicStarEight":
      return "Arabic 8 Point Star (Prototype)";
    case "arabicStarTen":
      return "Arabic 10 Point Star (Prototype)";
    case "arabicStarTwelve":
      return "Arabic 12 Point Star (Prototype)";
    case "arabicStarSixteen":
      return "Arabic 16 Point Star (Prototype)";
    case "arabicRosetteCeiling":
      return "Arabic Rosette Ceiling (Prototype)";
    case "mandelbulbBloom":
      return "Mandelbulb Bloom (Prototype)";
    case "mengerTunnel":
      return "Menger Tunnel (Prototype)";
    case "juliaOrbitWeb":
      return "Julia Orbit Web (Prototype)";
    case "kleinBottleFlow":
      return "Klein Bottle Flow (Prototype)";
    case "hypercubeLattice":
      return "Hypercube Lattice (Prototype)";
    case "strangeAttractorFog":
      return "Strange Attractor Field (Prototype)";
    case "lyapunovGarden":
      return "Lyapunov Garden (Delete?)";
    case "voronoiNebula":
      return "Voronoi Nebula (Prototype)";
    case "ridgedNoiseTemple":
      return "Ridged Noise Temple (Prototype)";
    case "curlStorm":
      return "Curl Storm (Prototype)";
    case "quaternionRose":
      return "Quaternion Rose (Prototype)";
    case "recursiveTorusKnots":
      return "Recursive Torus Knots (Delete?)";
    case "perlinMarbleVeins":
      return "Perlin Marble Veins (Prototype)";
    case "cellularPulseField":
      return "Cellular Pulse Field (Prototype)";
    case "interferenceMoire":
      return "Interference Moire (Prototype)";
    case "phyllotaxisVortex":
      return "Phyllotaxis Vortex (Delete?)";
    case "cantorDustVeil":
      return "Cantor Dust Veil (Prototype)";
    case "dragonCurveLattice":
      return "Dragon Curve Lattice (Prototype)";
    case "lissajousKnotField":
      return "Lissajous Knot Field (Prototype)";
    case "reactionDiffusionSkin":
      return "Reaction Diffusion Skin (Prototype)";
    case "worleyCrackleShells":
      return "Worley Crackle Shells (Prototype)";
    case "simplexAurora":
      return "Simplex Aurora (Prototype)";
    case "logarithmicShellCascade":
      return "Logarithmic Shell Cascade (Prototype)";
    case "kaleidoNoiseCathedral":
      return "Kaleido Noise Cathedral (Prototype)";
    case "orbitTrapMandala":
      return "Orbit Trap Mandala (Prototype)";
    case "off":
    case "screenKaleidoscope":
    case "twist":
    case "volumetricKaleidoscope":
      return "Fractal tessellation controls";
  }
}

function readPlaybackMode(value: string): SplatEffectPlaybackMode {
  if (value === "loop" || value === "once" || value === "seamlessLoop" || value === "cosineLoop") {
    return value;
  }
  return "boomerang";
}
