import { Text } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import { useXR } from "@react-three/xr";
import { useRef, useState } from "react";
import { Euler, type Group, Quaternion, Vector3 } from "three";
import type { AudioReactivityState } from "../../audio/audioReactiveTypes";
import type { AppEnvironment } from "../../config/env";
import type { MorphEffectsState } from "../../morphEffects/morphEffectTypes";
import type { PerformanceDiagnosticsState } from "../../performance/performanceTypes";
import type { SceneAnchorState } from "../../sceneAnchor/sceneAnchorTypes";
import type { SplatEffectsState } from "../../splatEffects/splatEffectTypes";
import type { SceneDefinition } from "../../types/scene";
import { PRODUCT_TERMS } from "../productTerminology";
import { AudioReactivityMenuPage } from "./AudioReactivityMenuPage";
import { MorphEffectsMenuPage } from "./MorphEffectsMenuPage";
import { SplatEffectsMenuPage } from "./SplatEffectsMenuPage";
import { AnchorMenuPage, MainMenuPage, PerformanceMenuPage } from "./XRMenuPages";
import { XRPanel } from "./XRPanel";
import type { XRMenuState } from "./useXRMenu";
import { XR_UI_RENDER_ORDER, XR_UI_TEXT_MATERIAL_PROPS } from "./xrUiRendering";

const MENU_DISTANCE = 1.25;
const MENU_EFFECTS_HEIGHT = 2.08;
const MENU_HEIGHT = 0.93;
const MENU_MORPH_HEIGHT = 1.05;
const MENU_TALL_HEIGHT = 0.96;
const MENU_AUDIO_HEIGHT = 1.12;
const MENU_VERTICAL_OFFSET = -0.08;
const MENU_WIDTH = 0.92;
type XRMenuPage = "anchor" | "audio" | "effects" | "main" | "morph" | "performance";

export interface XRMenuProps {
  readonly audioReactivity: AudioReactivityState;
  readonly catalogError: string | null;
  readonly currentScene: SceneDefinition | null;
  readonly environment: AppEnvironment;
  readonly isCatalogLoading: boolean;
  readonly menu: XRMenuState;
  readonly morphEffects: MorphEffectsState;
  readonly nextScene: SceneDefinition | null;
  readonly onExitVr: () => void;
  readonly onImportScene: () => void;
  readonly performance: PerformanceDiagnosticsState;
  readonly previousScene: SceneDefinition | null;
  readonly sceneAnchor: SceneAnchorState;
  readonly scenes: readonly SceneDefinition[];
  readonly splatEffects: SplatEffectsState;
}

export function XRMenu({
  audioReactivity,
  catalogError,
  currentScene,
  environment,
  isCatalogLoading,
  menu,
  morphEffects,
  nextScene,
  onExitVr,
  onImportScene,
  performance,
  previousScene,
  sceneAnchor,
  scenes,
  splatEffects,
}: XRMenuProps) {
  const groupRef = useRef<Group>(null);
  const previousRecenterSignalRef = useRef(menu.recenterSignal);
  const menuPoseRef = useRef({
    direction: new Vector3(),
    euler: new Euler(),
    position: new Vector3(),
    quaternion: new Quaternion(),
  });
  const [page, setPage] = useState<XRMenuPage>("main");
  const { camera } = useThree();
  const session = useXR((state) => state.session);
  const { isOpen, recenterSignal } = menu;

  useFrame(() => {
    const group = groupRef.current;
    if (!group || !isOpen) {
      return;
    }

    const target = readMenuPose(camera, menuPoseRef.current);
    if (previousRecenterSignalRef.current !== recenterSignal) {
      previousRecenterSignalRef.current = recenterSignal;
      group.position.copy(target.position);
      group.quaternion.copy(target.quaternion);
      return;
    }

    group.position.lerp(target.position, 0.18);
    group.quaternion.slerp(target.quaternion, 0.18);
  });

  if (!session || !isOpen) {
    return null;
  }

  const statusLabel = catalogError
    ? catalogError
    : isCatalogLoading
      ? "Loading configured scenes..."
      : menu.diagnostics.message;

  return (
    <group ref={groupRef} position={[0, 1.42, -MENU_DISTANCE]}>
      <XRPanel
        height={
          page === "audio"
            ? MENU_AUDIO_HEIGHT
            : page === "effects"
              ? MENU_EFFECTS_HEIGHT
              : page === "morph"
                ? MENU_MORPH_HEIGHT
                : page === "anchor"
                  ? MENU_TALL_HEIGHT
                  : MENU_HEIGHT
        }
        width={MENU_WIDTH}
      >
        <MenuHeader environment={environment} title={pageTitle(page)} />
        {page === "main" ? (
          <MainMenuPage
            currentScene={currentScene}
            menu={menu}
            nextScene={nextScene}
            onAnchor={() => setPage("anchor")}
            onAudio={() => setPage("audio")}
            onEffects={() => setPage("effects")}
            onExitVr={onExitVr}
            onImportScene={onImportScene}
            onMorph={() => setPage("morph")}
            onPerformance={() => setPage("performance")}
            previousScene={previousScene}
            statusLabel={statusLabel}
          />
        ) : null}
        {page === "performance" ? (
          <PerformanceMenuPage
            currentScene={currentScene}
            onBack={() => setPage("main")}
            performance={performance}
          />
        ) : null}
        {page === "audio" ? (
          <AudioReactivityMenuPage audio={audioReactivity} onBack={() => setPage("main")} />
        ) : null}
        {page === "anchor" ? (
          <AnchorMenuPage
            currentScene={currentScene}
            onBack={() => setPage("main")}
            sceneAnchor={sceneAnchor}
            scenes={scenes}
          />
        ) : null}
        {page === "effects" ? (
          <SplatEffectsMenuPage onBack={() => setPage("main")} splatEffects={splatEffects} />
        ) : null}
        {page === "morph" ? (
          <MorphEffectsMenuPage
            currentScene={currentScene}
            morphEffects={morphEffects}
            onBack={() => setPage("main")}
            onImportScene={onImportScene}
            scenes={scenes}
          />
        ) : null}
      </XRPanel>
    </group>
  );
}

function MenuHeader({
  environment,
  title,
}: {
  readonly environment: AppEnvironment;
  readonly title: string;
}) {
  return (
    <>
      <Text
        anchorX="left"
        anchorY="middle"
        color="#f4f7fa"
        fontSize={0.04}
        {...XR_UI_TEXT_MATERIAL_PROPS}
        maxWidth={0.72}
        position={[-0.38, 0.25, 0.02]}
        renderOrder={XR_UI_RENDER_ORDER + 3}
      >
        {`${environment.appName} ${title}`}
      </Text>
      <Text
        anchorX="left"
        anchorY="middle"
        color="#9fb2c4"
        fontSize={0.018}
        {...XR_UI_TEXT_MATERIAL_PROPS}
        maxWidth={0.72}
        position={[-0.38, 0.205, 0.02]}
        renderOrder={XR_UI_RENDER_ORDER + 3}
      >
        {`v${environment.appVersion}`}
      </Text>
    </>
  );
}

function pageTitle(page: XRMenuPage): string {
  switch (page) {
    case "anchor":
      return "Scene Alignment";
    case "audio":
      return "Audio Reactivity";
    case "effects":
      return "Displacement Effects";
    case "performance":
      return "Rendering & Perf";
    case "morph":
      return PRODUCT_TERMS.morphEffects;
    case "main":
      return "Menu";
  }
}

function readMenuPose(
  camera: {
    getWorldDirection: (target: Vector3) => Vector3;
    getWorldPosition: (target: Vector3) => Vector3;
  },
  target: {
    direction: Vector3;
    euler: Euler;
    position: Vector3;
    quaternion: Quaternion;
  },
) {
  camera.getWorldDirection(target.direction);
  target.direction.y = 0;

  if (target.direction.lengthSq() < 0.0001) {
    target.direction.set(0, 0, -1);
  } else {
    target.direction.normalize();
  }

  camera.getWorldPosition(target.position);
  target.position.addScaledVector(target.direction, MENU_DISTANCE);
  target.position.y += MENU_VERTICAL_OFFSET;

  const yawRadians = Math.atan2(-target.direction.x, -target.direction.z);
  target.quaternion.setFromEuler(target.euler.set(0, yawRadians, 0, "YXZ"));
  return target;
}
