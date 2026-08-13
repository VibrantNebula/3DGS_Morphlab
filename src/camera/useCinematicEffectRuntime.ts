import { useCallback, useRef } from "react";
import { cloneDefaultMorphEffectSettings } from "../morphEffects/morphEffectMath";
import type { MorphEffectsState } from "../morphEffects/morphEffectTypes";
import { cloneDefaultSplatEffectSettings } from "../splatEffects/splatEffectMath";
import type { SplatEffectMode, SplatEffectsState } from "../splatEffects/splatEffectTypes";
import type { SceneDefinition } from "../types/scene";
import type { XRMenuState } from "../ui/xr/useXRMenu";
import type { CinematicEffectKind, CinematicEffectSnapshot } from "./cameraPathTypes";
import type { InterpolatedCinematicEffectFrame } from "./cinematicEffectTimeline";

export function useCinematicEffectRuntime({
  menu,
  morphEffects,
  scenes,
  splatEffects,
}: {
  readonly menu: XRMenuState;
  readonly morphEffects: MorphEffectsState;
  readonly scenes: readonly SceneDefinition[];
  readonly splatEffects: SplatEffectsState;
}) {
  const activeClipIdRef = useRef<string | null>(null);

  const captureEffectSnapshot = useCallback(
    (kind: CinematicEffectKind): CinematicEffectSnapshot => {
      const currentSceneId = menu.currentSceneId ?? scenes[0]?.id ?? null;
      const nextSceneId = readNextSceneId(scenes, currentSceneId);
      const currentMorph = structuredClone(morphEffects.getSettings());
      const currentSplat = structuredClone(splatEffects.getSettings());

      if (kind === "displacement") {
        const defaults = cloneDefaultSplatEffectSettings();
        const mode = readCinematicDisplacementMode(currentSplat.mode);
        return {
          morph: null,
          sceneAId: currentSceneId,
          sceneBId: null,
          splat: {
            ...(mode === currentSplat.mode ? currentSplat : defaults),
            mode,
            timeline: {
              ...(mode === currentSplat.mode ? currentSplat.timeline : defaults.timeline),
              isPlaying: false,
              playbackMode: "once",
            },
          },
        };
      }

      const defaults = cloneDefaultMorphEffectSettings();
      const sceneBId =
        kind === "sceneMorph"
          ? currentMorph.targetSceneId && currentMorph.targetSceneId !== currentSceneId
            ? currentMorph.targetSceneId
            : nextSceneId
          : currentSceneId;
      return {
        morph: {
          ...defaults,
          ...currentMorph,
          elapsedSeconds: currentMorph.progress * currentMorph.durationSeconds,
          enabled: true,
          maskMode: currentMorph.maskMode === "radial" ? "domainWarp" : currentMorph.maskMode,
          playbackMode: "manual",
          progress:
            currentMorph.enabled && currentMorph.progress > 0
              ? currentMorph.progress
              : kind === "idleFractals"
                ? 0.5
                : 0,
          sourceMode: kind === "sceneMorph" ? "scene" : "black",
          targetSceneId: sceneBId,
        },
        sceneAId: currentSceneId,
        sceneBId,
        splat: null,
      };
    },
    [menu.currentSceneId, morphEffects, scenes, splatEffects],
  );

  const applyEffectFrame = useCallback(
    (frame: InterpolatedCinematicEffectFrame | null, forceUiSync: boolean) => {
      const clipChanged = activeClipIdRef.current !== frame?.clipId;
      const syncUi = forceUiSync || clipChanged;
      activeClipIdRef.current = frame?.clipId ?? null;

      if (!frame) {
        if (!clipChanged) return;
        morphEffects.applySettings(
          { ...morphEffects.getSettings(), enabled: false, playbackMode: "manual" },
          true,
        );
        splatEffects.applySettings(
          {
            ...splatEffects.getSettings(),
            mode: "off",
            timeline: { ...splatEffects.getSettings().timeline, isPlaying: false },
          },
          true,
        );
        return;
      }

      const { snapshot } = frame;
      if (snapshot.sceneAId && menu.currentSceneId !== snapshot.sceneAId) {
        menu.loadSceneById(snapshot.sceneAId);
      }

      if (frame.kind === "displacement" && snapshot.splat) {
        morphEffects.applySettings(
          { ...morphEffects.getSettings(), enabled: false, playbackMode: "manual" },
          syncUi,
        );
        splatEffects.applySettings(
          {
            ...snapshot.splat,
            mode: readCinematicDisplacementMode(snapshot.splat.mode),
            timeline: {
              ...snapshot.splat.timeline,
              elapsedSeconds:
                snapshot.splat.timeline.progress * snapshot.splat.timeline.durationSeconds,
              isPlaying: false,
            },
          },
          syncUi,
        );
        return;
      }

      if (!snapshot.morph) return;
      splatEffects.applySettings(
        {
          ...splatEffects.getSettings(),
          mode: "off",
          timeline: { ...splatEffects.getSettings().timeline, isPlaying: false },
        },
        syncUi,
      );
      morphEffects.applySettings(
        {
          ...snapshot.morph,
          elapsedSeconds: snapshot.morph.progress * snapshot.morph.durationSeconds,
          enabled: true,
          playbackMode: "manual",
          sourceMode: frame.kind === "sceneMorph" ? "scene" : "black",
          targetSceneId: snapshot.sceneBId ?? snapshot.sceneAId,
        },
        syncUi,
      );
    },
    [menu, morphEffects, splatEffects],
  );

  return { applyEffectFrame, captureEffectSnapshot };
}

function readNextSceneId(
  scenes: readonly SceneDefinition[],
  currentSceneId: string | null,
): string | null {
  if (scenes.length === 0) return null;
  const currentIndex = scenes.findIndex((scene) => scene.id === currentSceneId);
  return scenes[(Math.max(0, currentIndex) + 1) % scenes.length]?.id ?? scenes[0]?.id ?? null;
}

function readCinematicDisplacementMode(mode: SplatEffectMode): SplatEffectMode {
  return mode === "off" || mode === "displacementReveal" || mode === "screenKaleidoscope"
    ? "girihDecagon"
    : mode;
}
