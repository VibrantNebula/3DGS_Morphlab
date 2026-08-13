import { useEffect, useRef, useState } from "react";
import type { AudioReactivityState } from "../../audio/audioReactiveTypes";
import type { CameraPathRecorderState } from "../../camera/useCameraPathRecorder";
import type { DemoPreset } from "../../demo/demoPresets";
import type { InputRouter } from "../../input/InputRouter";
import type { MorphEffectsState } from "../../morphEffects/morphEffectTypes";
import type { PerformanceDiagnosticsState } from "../../performance/performanceTypes";
import type { SplatEffectsState } from "../../splatEffects/splatEffectTypes";
import type { SceneDefinition } from "../../types/scene";
import { AppStatusSurface } from "../AppStatusSurface";
import { PRODUCT_TERMS } from "../productTerminology";
import type { XRMenuState } from "../xr/useXRMenu";
import {
  AudioTab,
  DisplacementRevealsTab,
  EffectsTab,
  FractalRevealsTab,
  MorphTab,
} from "./MobileEffectTabs";
import { CameraTab, DemosTab, QualityTab, SceneTab } from "./MobileSceneTabs";

type MobileTab =
  | "audio"
  | "camera"
  | "demos"
  | "displacementReveals"
  | "effects"
  | "morph"
  | "quality"
  | "reveals"
  | "scene";

export function MobileHud({
  activePresetId,
  audioReactivity,
  cameraPathRecorder,
  catalogError,
  currentScene,
  demoRequested,
  isCatalogLoading,
  isOpen,
  inputRouter,
  menu,
  morphEffects,
  onApplyPreset,
  onOpenChange,
  onSelectDemoScene,
  performance,
  presetBusy,
  presets,
  scenes,
  splatEffects,
}: {
  readonly activePresetId: string | null;
  readonly audioReactivity: AudioReactivityState;
  readonly cameraPathRecorder: CameraPathRecorderState;
  readonly catalogError: string | null;
  readonly currentScene: SceneDefinition | null;
  readonly demoRequested: boolean;
  readonly isCatalogLoading: boolean;
  readonly isOpen: boolean;
  readonly inputRouter: InputRouter;
  readonly menu: XRMenuState;
  readonly morphEffects: MorphEffectsState;
  readonly onApplyPreset: (preset: DemoPreset) => void;
  readonly onOpenChange: (open: boolean) => void;
  readonly onSelectDemoScene: (preset: DemoPreset, sceneId: string) => void;
  readonly performance: PerformanceDiagnosticsState;
  readonly presetBusy: boolean;
  readonly presets: readonly DemoPreset[];
  readonly scenes: readonly SceneDefinition[];
  readonly splatEffects: SplatEffectsState;
}) {
  const [tab, setTab] = useState<MobileTab>("scene");
  const contentRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!demoRequested || !isOpen) return;
    setTab("demos");
    requestAnimationFrame(() => contentRef.current?.scrollTo({ behavior: "smooth", top: 0 }));
  }, [demoRequested, isOpen]);

  const focusTab = (nextTab: MobileTab) => {
    setTab(nextTab);
    requestAnimationFrame(() => contentRef.current?.scrollTo({ behavior: "smooth", top: 0 }));
  };

  const openDemos = () => {
    focusTab("demos");
    onOpenChange(true);
  };
  const openActiveDemoDetails = (preset: DemoPreset) => {
    if (preset.focusPanel === "audio") {
      focusTab("audio");
      return;
    }
    if (preset.focusPanel === "displacement") {
      focusTab("effects");
      return;
    }
    if (preset.focusPanel === "displacementReveal") {
      focusTab("displacementReveals");
      return;
    }
    focusTab(preset.focusPanel === "experimentalMorph" ? "reveals" : "morph");
  };

  return (
    <aside className={`mobile-hud mobile-hud--${isOpen ? "open" : "closed"}`}>
      <header className="mobile-hud__bar">
        <div className="mobile-hud__bar-copy">
          <strong>Morph Lab</strong>
          <AppStatusSurface
            audioReactivity={audioReactivity}
            cameraPathRecorder={cameraPathRecorder}
            catalogError={catalogError}
            currentScene={currentScene}
            isCatalogLoading={isCatalogLoading}
            menu={menu}
            morphEffects={morphEffects}
            size="mobile"
            splatEffects={splatEffects}
          />
        </div>
        <div className="mobile-hud__bar-actions">
          <button
            aria-current={isOpen && tab === "demos" ? "page" : undefined}
            aria-label="Open Demo Gallery"
            className="mobile-hud__demo-button"
            onClick={openDemos}
            type="button"
          >
            Demos
          </button>
          <button
            aria-expanded={isOpen}
            aria-label={isOpen ? "Close controls" : "Open controls"}
            onClick={() => onOpenChange(!isOpen)}
            type="button"
          >
            {isOpen ? "Close" : "Create"}
          </button>
        </div>
      </header>
      {isOpen ? (
        <div className="mobile-hud__sheet">
          <nav className="mobile-hud__tabs" aria-label="Mobile tools">
            {(
              [
                "scene",
                "reveals",
                "displacementReveals",
                "morph",
                "effects",
                "audio",
                "camera",
                "demos",
                "quality",
              ] as const
            ).map((value) => (
              <button
                aria-current={tab === value ? "page" : undefined}
                key={value}
                onClick={() => focusTab(value)}
                type="button"
              >
                {readTabLabel(value)}
              </button>
            ))}
          </nav>
          <div className="mobile-hud__content" ref={contentRef}>
            {tab === "scene" ? <SceneTab menu={menu} scenes={scenes} /> : null}
            {tab === "effects" ? <EffectsTab splatEffects={splatEffects} /> : null}
            {tab === "audio" ? <AudioTab audio={audioReactivity} /> : null}
            {tab === "morph" ? (
              <MorphTab currentScene={currentScene} morphEffects={morphEffects} scenes={scenes} />
            ) : null}
            {tab === "reveals" ? (
              <FractalRevealsTab morphEffects={morphEffects} scenes={scenes} />
            ) : null}
            {tab === "displacementReveals" ? (
              <DisplacementRevealsTab splatEffects={splatEffects} />
            ) : null}
            {tab === "camera" ? <CameraTab cameraPathRecorder={cameraPathRecorder} /> : null}
            {tab === "demos" ? (
              <DemosTab
                activePresetId={activePresetId}
                audioReactivity={audioReactivity}
                busy={presetBusy}
                cameraPathRecorder={cameraPathRecorder}
                currentSceneId={currentScene?.id ?? null}
                morphEffects={morphEffects}
                onApplyPreset={onApplyPreset}
                onOpenDetails={openActiveDemoDetails}
                onSelectScene={onSelectDemoScene}
                presets={presets}
                scenes={scenes}
                splatEffects={splatEffects}
              />
            ) : null}
            {tab === "quality" ? (
              <QualityTab inputRouter={inputRouter} performance={performance} />
            ) : null}
          </div>
        </div>
      ) : null}
    </aside>
  );
}

function readTabLabel(tab: MobileTab): string {
  if (tab === "effects") return "FX";
  if (tab === "reveals") return PRODUCT_TERMS.fractalReveals;
  if (tab === "displacementReveals") return "D. Reveals";
  return tab.charAt(0).toUpperCase() + tab.slice(1);
}
