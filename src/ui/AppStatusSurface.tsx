import { readAudioReactiveEffectLabel } from "../audio/audioReactiveCopy";
import type { AudioReactivityState } from "../audio/audioReactiveTypes";
import { useAudioReactiveSnapshot } from "../audio/useAudioReactivity";
import type { CameraPathRecorderState } from "../camera/useCameraPathRecorder";
import { readDemoEffectLabel } from "../demo/demoEffectDecks";
import type { MorphEffectSettings, MorphEffectsState } from "../morphEffects/morphEffectTypes";
import { useMorphEffectSettings } from "../morphEffects/useMorphEffects";
import type { SplatEffectMode, SplatEffectsState } from "../splatEffects/splatEffectTypes";
import { useSplatEffectSettings } from "../splatEffects/useSplatEffects";
import type { SceneDefinition } from "../types/scene";
import { PRODUCT_TERMS } from "./productTerminology";
import type { XRMenuState } from "./xr/useXRMenu";

export function AppStatusSurface({
  audioReactivity,
  cameraPathRecorder,
  catalogError,
  currentScene,
  isCatalogLoading,
  menu,
  size = "desktop",
  splatEffects,
  morphEffects,
}: {
  readonly audioReactivity: AudioReactivityState;
  readonly cameraPathRecorder: CameraPathRecorderState;
  readonly catalogError: string | null;
  readonly currentScene: SceneDefinition | null;
  readonly isCatalogLoading: boolean;
  readonly menu: XRMenuState;
  readonly morphEffects: MorphEffectsState;
  readonly size?: "desktop" | "mobile";
  readonly splatEffects: SplatEffectsState;
}) {
  const audioSnapshot = useAudioReactiveSnapshot(audioReactivity);
  const morphSettings = useMorphEffectSettings(morphEffects);
  const splatSettings = useSplatEffectSettings(splatEffects);
  const status = readPrimaryStatus({ catalogError, currentScene, isCatalogLoading, menu });
  const chips = readStatusChips({
    audioLevel: audioSnapshot.full,
    audioReactivity,
    cameraPathRecorder,
    morphSettings,
    splatSettings,
  });

  return (
    <div className={`app-status app-status--${size}`} aria-label="Current app status">
      <strong>{status.title}</strong>
      <span>{status.detail}</span>
      {chips.length > 0 ? (
        <ul>
          {chips.map((chip) => (
            <li data-tone={chip.tone} key={chip.label}>
              {chip.label}
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

interface PrimaryStatusInput {
  readonly catalogError: string | null;
  readonly currentScene: SceneDefinition | null;
  readonly isCatalogLoading: boolean;
  readonly menu: XRMenuState;
}

interface StatusChipInput {
  readonly audioLevel: number;
  readonly audioReactivity: AudioReactivityState;
  readonly cameraPathRecorder: CameraPathRecorderState;
  readonly morphSettings: ReturnType<typeof useMorphEffectSettings>;
  readonly splatSettings: ReturnType<typeof useSplatEffectSettings>;
}

interface StatusChip {
  readonly label: string;
  readonly tone: "active" | "default" | "warning";
}

function readPrimaryStatus({
  catalogError,
  currentScene,
  isCatalogLoading,
  menu,
}: PrimaryStatusInput): { readonly detail: string; readonly title: string } {
  if (catalogError) {
    return { detail: catalogError, title: "Scene catalog error" };
  }

  if (isCatalogLoading) {
    return { detail: "Loading configured scene list", title: "Preparing Morph Lab" };
  }

  if (menu.diagnostics.loadStatus === "loading") {
    return { detail: menu.diagnostics.message, title: currentScene?.label ?? "Loading scene" };
  }

  if (menu.diagnostics.loadStatus === "error") {
    return {
      detail: menu.diagnostics.message,
      title: currentScene?.label ?? "Scene load error",
    };
  }

  return {
    detail: readAssetIdentity(menu),
    title: currentScene?.label ?? "No scene selected",
  };
}

function readStatusChips({
  audioLevel,
  audioReactivity,
  cameraPathRecorder,
  morphSettings,
  splatSettings,
}: StatusChipInput): readonly StatusChip[] {
  const chips: StatusChip[] = [];

  const morphChip = readMorphStatusChip(morphSettings);
  if (morphChip) {
    chips.push(morphChip);
  }

  if (audioReactivity.settings.enabled) {
    chips.push({
      label: `Audio ${readAudioReactiveEffectLabel(audioReactivity.settings.effectMode)} · ${formatPercent(audioLevel)}`,
      tone: audioReactivity.status === "error" ? "warning" : "active",
    });
  } else if (splatSettings.mode !== "off") {
    chips.push(readSplatStatusChip(splatSettings));
  }

  if (cameraPathRecorder.isCinematicMode || cameraPathRecorder.isBusy) {
    chips.push({
      label: `Camera ${
        cameraPathRecorder.isBusy
          ? "rendering"
          : cameraPathRecorder.editorViewMode === "overview"
            ? "overview"
            : "view"
      } · ${cameraPathRecorder.keyframes.length} keyframes`,
      tone: cameraPathRecorder.isBusy ? "active" : "default",
    });
  }

  return chips.slice(0, 3);
}

export function readSplatStatusChip(
  settings: ReturnType<typeof useSplatEffectSettings>,
): StatusChip {
  const progress = formatPercent(settings.timeline.progress);
  if (settings.mode === "displacementReveal") {
    const pattern = formatModeLabel(settings.displacementReveal.pattern);
    return {
      label: settings.timeline.isPlaying
        ? `${pattern} · ${PRODUCT_TERMS.displacementReveal} · Playing · ${progress}`
        : `${pattern} · ${PRODUCT_TERMS.displacementReveal} · ${progress}`,
      tone: settings.timeline.isPlaying ? "active" : "default",
    };
  }
  return {
    label: `Displacement ${formatModeLabel(settings.mode)} · ${progress}`,
    tone: settings.timeline.isPlaying ? "active" : "default",
  };
}

export function readMorphStatusChip(settings: MorphEffectSettings): StatusChip | null {
  if (!settings.enabled) {
    return null;
  }

  const pattern = readDemoEffectLabel(settings.maskMode);
  const progress = formatPercent(settings.progress);

  if (settings.sourceMode === "black") {
    const modeLabel = settings.experimentalFractalDisplacementEnabled
      ? PRODUCT_TERMS.fractalDisplacementReveal
      : PRODUCT_TERMS.fractalReveal;
    return {
      label:
        settings.playbackMode === "play"
          ? `${pattern} · ${modeLabel} · Playing · ${progress}`
          : `${pattern} · ${modeLabel} · ${progress}`,
      tone: settings.playbackMode === "play" ? "active" : "default",
    };
  }

  if (settings.playbackMode === "play") {
    return {
      label: `${pattern} · ${PRODUCT_TERMS.morphPlayback} · ${progress}`,
      tone: "active",
    };
  }

  return {
    label: `${PRODUCT_TERMS.idleMorph} · ${pattern} · ${progress}`,
    tone: "default",
  };
}

function readAssetIdentity(menu: XRMenuState): string {
  const parts = [];
  const fileSizeBytes = menu.diagnostics.fileSizeBytes ?? 0;
  const splatCount = menu.diagnostics.splatCount ?? 0;
  if (fileSizeBytes > 0) {
    parts.push(formatBytes(fileSizeBytes));
  }
  if (splatCount > 0) {
    parts.push(`${formatCompactCount(splatCount)} splats`);
  }
  return parts.length > 0 ? parts.join(" · ") : "Ready for scene, reveal, and camera work";
}

function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return "No asset metrics";
  const units = ["B", "KB", "MB", "GB"];
  let value = bytes;
  let unitIndex = 0;
  while (value >= 1024 && unitIndex < units.length - 1) {
    value /= 1024;
    unitIndex += 1;
  }
  return `${value >= 10 || unitIndex === 0 ? value.toFixed(0) : value.toFixed(1)} ${units[unitIndex]}`;
}

function formatCompactCount(count: number): string {
  return Intl.NumberFormat("en", {
    maximumFractionDigits: count >= 1_000_000 ? 1 : 0,
    notation: count >= 10_000 ? "compact" : "standard",
  }).format(count);
}

function formatPercent(value: number): string {
  return `${Math.round(Math.max(0, Math.min(1, value)) * 100)}%`;
}

function formatModeLabel(mode: SplatEffectMode | string): string {
  const label = mode.replace(/([a-z0-9])([A-Z])/g, "$1 $2").replace(/Ifs/g, "IFS");
  return label.charAt(0).toUpperCase() + label.slice(1);
}
