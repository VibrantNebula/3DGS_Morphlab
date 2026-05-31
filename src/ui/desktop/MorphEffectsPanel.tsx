import type { ReactNode } from "react";
import type {
  MorphEffectsState,
  MorphMaskMode,
  MorphPlaybackCurve,
  MorphShaderStyle,
} from "../../morphEffects/morphEffectTypes";
import type { SceneDefinition } from "../../types/scene";

type MorphPanelMode = "experimental" | "standard";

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
  const settings = morphEffects.settings;
  const selectableScenes = scenes.filter((scene) => scene.id !== currentScene?.id);
  const isExperimental = mode === "experimental";

  return (
    <div className="perf-panel__settings" aria-label="Morph effect settings">
      <label className="perf-panel__toggle">
        <input
          checked={settings.enabled}
          onChange={(event) => morphEffects.setValue("enabled", event.currentTarget.checked)}
          type="checkbox"
        />
        Morph Enabled
      </label>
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
      <button type="button" onClick={onImportScene}>
        Import Scene
      </button>
      {isExperimental ? (
        <>
          <label className="desktop-hud__select-label" htmlFor="experimental-morph-mode">
            Experimental Morph Effect
          </label>
          <select
            className="desktop-hud__select"
            id="experimental-morph-mode"
            onChange={(event) =>
              morphEffects.setValue("maskMode", readMorphMaskMode(event.currentTarget.value))
            }
            value={settings.maskMode}
          >
            <option value="girihTiles">Girih Tiles Reveal (WIP)</option>
            <option value="squareIfs">Square IFS Reveal (WIP)</option>
            <option value="hexIfs">Hex IFS Reveal (WIP)</option>
            <option value="truchetMaze">Truchet Maze Reveal (WIP)</option>
            <option value="domainWarp">Domain Warp Reveal (WIP)</option>
            <option value="flowerOfLife">Flower of Life Reveal (WIP)</option>
            <option value="chrysanthemumTunnel">Chrysanthemum Tunnel Reveal (WIP)</option>
            <option value="serpentLattice">Serpent Lattice Reveal (WIP)</option>
            <option value="breathingGrid">Breathing Grid Reveal (WIP)</option>
            <option value="arabicStarEight">Arabic 8 Point Star Reveal (WIP)</option>
            <option value="arabicStarTen">Arabic 10 Point Star Reveal (WIP)</option>
            <option value="arabicStarTwelve">Arabic 12 Point Star Reveal (WIP)</option>
            <option value="arabicStarSixteen">Arabic 16 Point Star Reveal (WIP)</option>
            <option value="arabicRosetteCeiling">Arabic Rosette Ceiling Reveal (WIP)</option>
          </select>
          <label className="desktop-hud__select-label" htmlFor="experimental-morph-playback">
            Experimental Playback Type
          </label>
          <select
            className="desktop-hud__select"
            id="experimental-morph-playback"
            onChange={(event) =>
              morphEffects.setValue(
                "playbackCurve",
                readMorphPlaybackCurve(event.currentTarget.value),
              )
            }
            value={settings.playbackCurve}
          >
            <option value="linear">Linear (WIP)</option>
            <option value="cosine">Cosine (WIP)</option>
            <option value="boomerang">Boomerang (WIP)</option>
          </select>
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
        </>
      )}
      <div className="splat-effect-transport">
        <button
          type="button"
          onClick={settings.playbackMode === "play" ? morphEffects.pause : morphEffects.play}
        >
          {settings.playbackMode === "play" ? "Pause" : "Play"}
        </button>
        <button type="button" onClick={morphEffects.reset}>
          Reset
        </button>
      </div>
      <ControlRow label={`Progress ${(settings.progress * 100).toFixed(0)}%`}>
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
      <label className="perf-panel__toggle">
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
        Force LR for morph
      </label>
      <label className="perf-panel__toggle">
        <input
          checked={settings.invert}
          onChange={(event) => morphEffects.setValue("invert", event.currentTarget.checked)}
          type="checkbox"
        />
        Invert reveal
      </label>
      <label className="perf-panel__toggle">
        <input
          checked={settings.debugField}
          onChange={(event) => morphEffects.setValue("debugField", event.currentTarget.checked)}
          type="checkbox"
        />
        Debug field
      </label>
      <VectorNumberFields
        labels={["Center X", "Center Y", "Center Z"]}
        onChange={(field, value) => morphEffects.setValue(field, value)}
        values={settings}
      />
      <ControlRow label={`Radius ${settings.radiusMeters.toFixed(2)}m`}>
        <input
          max="30"
          min="0.05"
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
    case "girihTiles":
    case "breathingGrid":
    case "arabicStarEight":
    case "arabicStarTen":
    case "arabicStarTwelve":
    case "arabicStarSixteen":
    case "arabicRosetteCeiling":
      return value;
    default:
      return "girihTiles";
  }
}

function readMorphPlaybackCurve(value: string): MorphPlaybackCurve {
  if (value === "cosine" || value === "boomerang") {
    return value;
  }
  return "linear";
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
