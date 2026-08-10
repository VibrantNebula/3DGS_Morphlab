import type { ReactNode } from "react";
import type { TimelinePlaybackMode } from "../../animation/timeline";
import {
  SCENE_EFFECT_RADIUS_MAX_METERS,
  SCENE_EFFECT_RADIUS_MIN_METERS,
} from "../../config/effectScale";
import { EXPERIMENTAL_FRACTAL_DISPLACEMENT_REVEAL } from "../../experimental/fractalDisplacementReveal";
import type {
  MorphEffectsState,
  MorphMaskMode,
  MorphShaderStyle,
} from "../../morphEffects/morphEffectTypes";
import { useMorphEffectSettings } from "../../morphEffects/useMorphEffects";
import type { SceneDefinition } from "../../types/scene";
import {
  PRODUCT_TERMS,
  readFractalRevealToggleLabel,
  readMorphToggleLabel,
} from "../productTerminology";
import { SelectorStepperButtons } from "./SelectorStepperButtons";
import { ToggleStatusLabel } from "./ToggleStatusLabel";

const EXPERIMENTAL_MORPH_MODE_OPTIONS: readonly { readonly value: MorphMaskMode }[] = [
  { value: "serpentLattice" },
  { value: "braidedRibbonTunnel" },
  { value: "radialRibbonBloom" },
  { value: "ribbonPortalBloom" },
  { value: "domainRibbonCurl" },
  { value: "ribbonRosetteField" },
  { value: "latticeVortexCurtain" },
  { value: "girihTiles" },
  { value: "breathingGirihLattice" },
  { value: "girihBloomTunnel" },
  { value: "girihWaveCascade" },
  { value: "spiralGirihCurtain" },
  { value: "chrysanthemumTunnel" },
  { value: "domainTunnelWeave" },
  { value: "echoingRosetteTunnel" },
  { value: "foldedSilkGrid" },
  { value: "doubleHelixLattice" },
  { value: "breathingKleinGrid" },
  { value: "auroraRibbonVeil" },
  { value: "cellularRibbonBloom" },
  { value: "kleinRibbonBloom" },
  { value: "harmonicKleinBloom" },
  { value: "squareIfs" },
  { value: "hexIfs" },
  { value: "truchetMaze" },
  { value: "domainWarp" },
  { value: "flowerOfLife" },
  { value: "breathingGrid" },
  { value: "fractalVortex" },
  { value: "crystalMosaic" },
  { value: "recursiveEye" },
  { value: "fractalCircuit" },
  { value: "recursiveLightning" },
  { value: "recursiveRosette" },
  { value: "domainMelt" },
  { value: "sacredSpiral" },
  { value: "stainedGlassWeb" },
  { value: "dendriteBloom" },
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
  { value: "arabicStarEight" },
  { value: "arabicStarTen" },
  { value: "arabicStarTwelve" },
  { value: "arabicStarSixteen" },
  { value: "arabicRosetteCeiling" },
];

const MORPH_PLAYBACK_OPTIONS: readonly { readonly value: TimelinePlaybackMode }[] = [
  { value: "once" },
  { value: "cosineLoop" },
  { value: "boomerang" },
  { value: "seamlessLoop" },
  { value: "loop" },
];

const MORPH_SHADER_STYLE_OPTIONS: readonly { readonly value: MorphShaderStyle }[] = [
  { value: "clean" },
  { value: "fire" },
  { value: "plasma" },
];

type MorphPanelMode = "fractalReveal" | "standard";

export function MorphEffectsPanel({
  currentScene,
  mode = "standard",
  morphEffects,
  onImportScene,
  scenes,
}: {
  readonly currentScene: SceneDefinition | null;
  readonly mode?: MorphPanelMode;
  readonly morphEffects: MorphEffectsState;
  readonly onImportScene: () => void;
  readonly scenes: readonly SceneDefinition[];
}) {
  const settings = useMorphEffectSettings(morphEffects);
  const isFractalReveal = mode === "fractalReveal";
  const selectableScenes = scenes.filter(
    (scene) => isFractalReveal || settings.sourceMode === "black" || scene.id !== currentScene?.id,
  );
  const targetRealityIsSelected = Boolean(settings.targetSceneId);
  const toggleEnabled = (enabled: boolean) => {
    if (enabled) {
      morphEffects.setValue("maskMode", isFractalReveal ? settings.maskMode : "radial");
      morphEffects.setValue("sourceMode", isFractalReveal ? "black" : "scene");
    }
    morphEffects.setValue("enabled", enabled);
  };

  return (
    <div className="perf-panel__settings" aria-label="Morph effect settings">
      <ToggleStatusLabel enabled={settings.enabled}>
        <input
          checked={settings.enabled}
          onChange={(event) => toggleEnabled(event.currentTarget.checked)}
          type="checkbox"
        />
        {settings.enabled
          ? isFractalReveal
            ? readFractalRevealToggleLabel(true)
            : readMorphToggleLabel(true)
          : isFractalReveal
            ? readFractalRevealToggleLabel(false)
            : readMorphToggleLabel(false)}
      </ToggleStatusLabel>
      {isFractalReveal ? (
        <p className="perf-panel__note">
          {PRODUCT_TERMS.fractalReveals} animate from black to a target reality with cinematic
          zero-to-one progress and fractal masks.
        </p>
      ) : null}
      <label className="desktop-hud__select-label" htmlFor="morph-target-scene">
        Target Reality
      </label>
      <select
        className="desktop-hud__select"
        id="morph-target-scene"
        onChange={(event) => morphEffects.setValue("targetSceneId", event.currentTarget.value)}
        value={settings.targetSceneId ?? ""}
      >
        <option value="">Choose target...</option>
        {selectableScenes.map((scene) => (
          <option key={scene.id} value={scene.id}>
            {scene.label}
          </option>
        ))}
      </select>
      <SelectorStepperButtons
        ariaLabel="Cycle target realities"
        onChange={(value) => morphEffects.setValue("targetSceneId", value)}
        options={selectableScenes.map((scene) => ({ value: scene.id }))}
        value={settings.targetSceneId ?? ""}
      />
      <button type="button" onClick={onImportScene}>
        Import Scene
      </button>
      {isFractalReveal ? (
        <>
          <label className="desktop-hud__select-label" htmlFor="experimental-morph-mode">
            Reveal Pattern
          </label>
          <select
            className="desktop-hud__select"
            id="experimental-morph-mode"
            onChange={(event) =>
              morphEffects.setValue("maskMode", readMorphMaskMode(event.currentTarget.value))
            }
            value={settings.maskMode}
          >
            <optgroup label="Featured Fractal Reveals">
              <option value="serpentLattice">Ribbon Lattice Reveal</option>
              <option value="girihTiles">Girih Tiles Reveal</option>
              <option value="chrysanthemumTunnel">Radial Bloom Tunnel Reveal</option>
            </optgroup>
            <optgroup label="Favorite Field Variants">
              <option value="braidedRibbonTunnel">Braided Ribbon Tunnel Reveal</option>
              <option value="radialRibbonBloom">Radial Ribbon Bloom Reveal</option>
              <option value="ribbonPortalBloom">Ribbon Portal Bloom Reveal</option>
              <option value="domainRibbonCurl">Domain Ribbon Curl Reveal</option>
              <option value="ribbonRosetteField">Ribbon Rosette Field Reveal</option>
              <option value="latticeVortexCurtain">Lattice Vortex Curtain Reveal</option>
              <option value="breathingGirihLattice">Breathing Girih Lattice Reveal</option>
              <option value="girihBloomTunnel">Girih Bloom Tunnel Reveal</option>
              <option value="girihWaveCascade">Girih Wave Cascade Reveal</option>
              <option value="spiralGirihCurtain">Spiral Girih Curtain Reveal</option>
              <option value="domainTunnelWeave">Domain Tunnel Weave Reveal</option>
              <option value="echoingRosetteTunnel">Echoing Rosette Tunnel Reveal</option>
              <option value="foldedSilkGrid">Folded Silk Grid Reveal</option>
              <option value="doubleHelixLattice">Double Helix Lattice Reveal</option>
              <option value="breathingKleinGrid">Breathing Klein Grid Reveal</option>
              <option value="auroraRibbonVeil">Aurora Ribbon Veil Reveal</option>
              <option value="cellularRibbonBloom">Cellular Ribbon Bloom Reveal</option>
              <option value="kleinRibbonBloom">Klein Ribbon Bloom Reveal</option>
              <option value="harmonicKleinBloom">Harmonic Klein Bloom Reveal</option>
            </optgroup>
            <optgroup label="IFS & Tessellation Fractal Reveals">
              <option value="squareIfs">Square IFS Reveal</option>
              <option value="hexIfs">Hex IFS Reveal</option>
              <option value="truchetMaze">Truchet Maze Reveal</option>
              <option value="domainWarp">Domain Warp Reveal</option>
            </optgroup>
            <optgroup label="Recursive Geometry Fractal Reveals">
              <option value="flowerOfLife">Flower of Life Reveal</option>
              <option value="breathingGrid">Breathing Grid Reveal</option>
              <option value="fractalVortex">Fractal Vortex Reveal</option>
              <option value="crystalMosaic">Crystal Mosaic Reveal</option>
              <option value="recursiveEye">Recursive Oval Reveal</option>
              <option value="fractalCircuit">Fractal Circuit Reveal</option>
              <option value="recursiveLightning">Recursive Lightning Reveal</option>
              <option value="recursiveRosette">Recursive Rosette Reveal</option>
              <option value="domainMelt">Domain Melt Reveal</option>
              <option value="sacredSpiral">Sacred Spiral Reveal</option>
              <option value="stainedGlassWeb">Stained Glass Web Reveal</option>
              <option value="dendriteBloom">Dendrite Bloom Reveal</option>
            </optgroup>
            <optgroup label="Deep Noise Fractal Reveals">
              <option value="mandelbulbBloom">Mandelbulb Bloom Reveal</option>
              <option value="mengerTunnel">Menger Tunnel Reveal</option>
              <option value="juliaOrbitWeb">Julia Orbit Web Reveal</option>
              <option value="kleinBottleFlow">Klein Bottle Flow Reveal</option>
              <option value="hypercubeLattice">Hypercube Lattice Reveal</option>
              <option value="strangeAttractorFog">Strange Attractor Reveal</option>
              <option value="voronoiNebula">Voronoi Nebula Reveal</option>
              <option value="ridgedNoiseTemple">Ridged Noise Temple Reveal</option>
              <option value="curlStorm">Curl Storm Reveal</option>
              <option value="quaternionRose">Quaternion Rose Reveal</option>
              <option value="perlinMarbleVeins">Perlin Marble Veins Reveal</option>
              <option value="cellularPulseField">Cellular Pulse Field Reveal</option>
              <option value="interferenceMoire">Interference Moire Reveal</option>
              <option value="cantorDustVeil">Cantor Dust Veil Reveal</option>
              <option value="dragonCurveLattice">Dragon Curve Lattice Reveal</option>
              <option value="lissajousKnotField">Lissajous Knot Field Reveal</option>
              <option value="reactionDiffusionSkin">Reaction Diffusion Skin Reveal</option>
              <option value="worleyCrackleShells">Worley Crackle Shells Reveal</option>
              <option value="simplexAurora">Simplex Aurora Reveal</option>
              <option value="logarithmicShellCascade">Logarithmic Shell Cascade Reveal</option>
              <option value="kaleidoNoiseCathedral">Kaleido Noise Cathedral Reveal</option>
              <option value="orbitTrapMandala">Orbit Trap Mandala Reveal</option>
            </optgroup>
            <optgroup label="Additional Patterns">
              <option value="lyapunovGarden">Lyapunov Garden Reveal</option>
              <option value="recursiveTorusKnots">Recursive Torus Knots Reveal</option>
              <option value="phyllotaxisVortex">Phyllotaxis Vortex Reveal</option>
              <option value="moebiusBloomLattice">Moebius Bloom Lattice Reveal</option>
            </optgroup>
            <optgroup label="Star Geometry Fractal Reveals">
              <option value="arabicStarEight">Arabic 8 Point Star Reveal</option>
              <option value="arabicStarTen">Arabic 10 Point Star Reveal</option>
              <option value="arabicStarTwelve">Arabic 12 Point Star Reveal</option>
              <option value="arabicStarSixteen">Arabic 16 Point Star Reveal</option>
              <option value="arabicRosetteCeiling">Arabic Rosette Ceiling Reveal</option>
            </optgroup>
          </select>
          <SelectorStepperButtons
            ariaLabel="Cycle experimental morph effects"
            onChange={(value) => morphEffects.setValue("maskMode", value)}
            options={EXPERIMENTAL_MORPH_MODE_OPTIONS}
            value={settings.maskMode}
          />
          <label className="desktop-hud__select-label" htmlFor="experimental-morph-playback">
            Reveal Playback Type
          </label>
          <select
            className="desktop-hud__select"
            id="experimental-morph-playback"
            onChange={(event) =>
              morphEffects.setValue("playbackCurve", readPlaybackMode(event.currentTarget.value))
            }
            value={settings.playbackCurve}
          >
            <option value="once">Linear</option>
            <option value="cosineLoop">Cosine Loop</option>
            <option value="boomerang">Boomerang</option>
            <option value="seamlessLoop">Seamless Loop</option>
            <option value="loop">Loop</option>
          </select>
          <SelectorStepperButtons
            ariaLabel="Cycle experimental playback modes"
            onChange={(value) => morphEffects.setValue("playbackCurve", value)}
            options={MORPH_PLAYBACK_OPTIONS}
            value={settings.playbackCurve}
          />
        </>
      ) : (
        <>
          <label className="desktop-hud__select-label" htmlFor="morph-shader-style">
            Radial Shader
          </label>
          <select
            className="desktop-hud__select"
            id="morph-shader-style"
            onChange={(event) =>
              morphEffects.setValue("shaderStyle", readMorphShaderStyle(event.currentTarget.value))
            }
            value={settings.shaderStyle}
          >
            <option value="clean">Clean Fade</option>
            <option value="fire">Fire Edge</option>
            <option value="plasma">Plasma Edge</option>
          </select>
          <SelectorStepperButtons
            ariaLabel="Cycle radial shader styles"
            onChange={(value) => morphEffects.setValue("shaderStyle", value)}
            options={MORPH_SHADER_STYLE_OPTIONS}
            value={settings.shaderStyle}
          />
        </>
      )}
      <div className="splat-effect-transport">
        <button
          disabled={!targetRealityIsSelected}
          type="button"
          onClick={
            settings.playbackMode === "play"
              ? morphEffects.pause
              : () => {
                  if (!isFractalReveal) {
                    morphEffects.setValue("maskMode", "radial");
                    morphEffects.setValue("sourceMode", "scene");
                  } else {
                    morphEffects.setValue("sourceMode", "black");
                  }
                  morphEffects.play();
                }
          }
        >
          {settings.playbackMode === "play" ? "Pause" : "Play"}
        </button>
        <button type="button" onClick={morphEffects.reset}>
          Reset
        </button>
      </div>
      {!targetRealityIsSelected ? (
        <p className="perf-panel__warning">Target Reality Not Selected</p>
      ) : null}
      <ControlRow
        label={`${
          isFractalReveal ? "Reveal" : "Transition"
        } Progress ${(settings.progress * 100).toFixed(0)}%`}
      >
        <input
          max="1"
          min="0"
          onChange={(event) => morphEffects.seekProgress(event.currentTarget.valueAsNumber)}
          step="0.01"
          type="range"
          value={settings.progress}
        />
      </ControlRow>
      <ControlRow label={`Duration ${settings.durationSeconds.toFixed(1)}s`}>
        <input
          max="60"
          min="0.25"
          onChange={(event) =>
            morphEffects.setValue("durationSeconds", event.currentTarget.valueAsNumber)
          }
          step="0.25"
          type="range"
          value={settings.durationSeconds}
        />
      </ControlRow>
      <ToggleStatusLabel enabled={settings.assetMode === "forceLR"}>
        <input
          checked={settings.assetMode === "forceLR"}
          onChange={(event) =>
            morphEffects.setValue(
              "assetMode",
              event.currentTarget.checked ? "forceLR" : "performance",
            )
          }
          type="checkbox"
        />
        {settings.assetMode === "forceLR" ? "Force LR Enabled" : "Force LR Disabled"}
      </ToggleStatusLabel>
      <ToggleStatusLabel enabled={settings.invert}>
        <input
          checked={settings.invert}
          onChange={(event) => morphEffects.setValue("invert", event.currentTarget.checked)}
          type="checkbox"
        />
        {settings.invert ? "Invert Reveal Enabled" : "Invert Reveal Disabled"}
      </ToggleStatusLabel>
      <ToggleStatusLabel enabled={settings.debugField}>
        <input
          checked={settings.debugField}
          onChange={(event) => morphEffects.setValue("debugField", event.currentTarget.checked)}
          type="checkbox"
        />
        {settings.debugField ? "Debug Field Enabled" : "Debug Field Disabled"}
      </ToggleStatusLabel>
      {isFractalReveal ? (
        <>
          <ToggleStatusLabel enabled={settings.reverseFractalDirection}>
            <input
              checked={settings.reverseFractalDirection}
              onChange={(event) =>
                morphEffects.setValue("reverseFractalDirection", event.currentTarget.checked)
              }
              type="checkbox"
            />
            {settings.reverseFractalDirection
              ? "Reverse Fractal Direction Enabled"
              : "Reverse Fractal Direction Disabled"}
          </ToggleStatusLabel>
          {EXPERIMENTAL_FRACTAL_DISPLACEMENT_REVEAL.enabled ? (
            <>
              <ToggleStatusLabel enabled={settings.experimentalFractalDisplacementEnabled}>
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
              </ToggleStatusLabel>
              {settings.experimentalFractalDisplacementEnabled ? (
                <ControlRow
                  label={`Experimental Displacement ${settings.experimentalFractalDisplacementMeters.toFixed(2)}m`}
                >
                  <input
                    max={EXPERIMENTAL_FRACTAL_DISPLACEMENT_REVEAL.maxDisplacementMeters}
                    min="0"
                    onChange={(event) =>
                      morphEffects.setValue(
                        "experimentalFractalDisplacementMeters",
                        event.currentTarget.valueAsNumber,
                      )
                    }
                    step="0.05"
                    type="range"
                    value={settings.experimentalFractalDisplacementMeters}
                  />
                </ControlRow>
              ) : null}
            </>
          ) : null}
        </>
      ) : null}
      <VectorNumberFields
        labels={["Center X", "Center Y", "Center Z"]}
        onChange={(field, value) => morphEffects.setValue(field, value)}
        values={settings}
      />
      <ControlRow label={`Radius ${settings.radiusMeters.toFixed(2)}m`}>
        <input
          max={SCENE_EFFECT_RADIUS_MAX_METERS}
          min={SCENE_EFFECT_RADIUS_MIN_METERS}
          onChange={(event) =>
            morphEffects.setValue("radiusMeters", event.currentTarget.valueAsNumber)
          }
          step="0.05"
          type="range"
          value={settings.radiusMeters}
        />
      </ControlRow>
      <ControlRow label={`Softness ${settings.softnessMeters.toFixed(2)}m`}>
        <input
          max="4"
          min="0.01"
          onChange={(event) =>
            morphEffects.setValue("softnessMeters", event.currentTarget.valueAsNumber)
          }
          step="0.01"
          type="range"
          value={settings.softnessMeters}
        />
      </ControlRow>
      {isFractalReveal ? (
        <ControlRow label={`Paused Fractal Motion ${settings.idleAnimationAmount.toFixed(2)}x`}>
          <input
            max="3"
            min="0"
            onChange={(event) =>
              morphEffects.setValue("idleAnimationAmount", event.currentTarget.valueAsNumber)
            }
            step="0.05"
            type="range"
            value={settings.idleAnimationAmount}
          />
        </ControlRow>
      ) : null}
    </div>
  );
}

function readMorphShaderStyle(value: string): MorphShaderStyle {
  if (value === "fire" || value === "plasma") {
    return value;
  }
  return "clean";
}

function readMorphMaskMode(value: string): MorphMaskMode {
  switch (value) {
    case "squareIfs":
    case "hexIfs":
    case "truchetMaze":
    case "domainWarp":
    case "flowerOfLife":
    case "chrysanthemumTunnel":
    case "serpentLattice":
    case "braidedRibbonTunnel":
    case "radialRibbonBloom":
    case "ribbonPortalBloom":
    case "domainRibbonCurl":
    case "ribbonRosetteField":
    case "latticeVortexCurtain":
    case "girihTiles":
    case "breathingGirihLattice":
    case "girihBloomTunnel":
    case "girihWaveCascade":
    case "spiralGirihCurtain":
    case "breathingGrid":
    case "domainTunnelWeave":
    case "echoingRosetteTunnel":
    case "foldedSilkGrid":
    case "doubleHelixLattice":
    case "moebiusBloomLattice":
    case "breathingKleinGrid":
    case "auroraRibbonVeil":
    case "cellularRibbonBloom":
    case "kleinRibbonBloom":
    case "harmonicKleinBloom":
    case "arabicStarEight":
    case "arabicStarTen":
    case "arabicStarTwelve":
    case "arabicStarSixteen":
    case "arabicRosetteCeiling":
    case "fractalVortex":
    case "crystalMosaic":
    case "recursiveEye":
    case "fractalCircuit":
    case "mandelbulbBloom":
    case "mengerTunnel":
    case "juliaOrbitWeb":
    case "kleinBottleFlow":
    case "hypercubeLattice":
    case "strangeAttractorFog":
    case "lyapunovGarden":
    case "voronoiNebula":
    case "ridgedNoiseTemple":
    case "curlStorm":
    case "quaternionRose":
    case "recursiveTorusKnots":
    case "perlinMarbleVeins":
    case "cellularPulseField":
    case "interferenceMoire":
    case "phyllotaxisVortex":
    case "cantorDustVeil":
    case "dragonCurveLattice":
    case "lissajousKnotField":
    case "reactionDiffusionSkin":
    case "worleyCrackleShells":
    case "simplexAurora":
    case "logarithmicShellCascade":
    case "kaleidoNoiseCathedral":
    case "orbitTrapMandala":
    case "recursiveLightning":
    case "recursiveRosette":
    case "domainMelt":
    case "sacredSpiral":
    case "stainedGlassWeb":
    case "dendriteBloom":
      return value;
    default:
      return "girihTiles";
  }
}

function readPlaybackMode(value: string): TimelinePlaybackMode {
  if (value === "loop" || value === "once" || value === "seamlessLoop" || value === "cosineLoop") {
    return value;
  }
  return "boomerang";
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
