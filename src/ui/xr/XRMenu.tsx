import { Text } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import { useXR } from "@react-three/xr";
import { useRef, useState } from "react";
import { type Group, Quaternion, Vector3 } from "three";
import type { AppEnvironment } from "../../config/env";
import type { PerformanceDiagnosticsState } from "../../performance/performanceTypes";
import type { SceneAnchorState } from "../../sceneAnchor/sceneAnchorTypes";
import type { SceneDefinition } from "../../types/scene";
import { AnchorMenuPage, MainMenuPage, PerformanceMenuPage } from "./XRMenuPages";
import { XRPanel } from "./XRPanel";
import type { XRMenuState } from "./useXRMenu";

const MENU_DISTANCE = 1.25;
const MENU_HEIGHT = 0.74;
const MENU_TALL_HEIGHT = 0.96;
const MENU_WIDTH = 0.92;
type XRMenuPage = "anchor" | "main" | "performance";

export interface XRMenuProps {
  readonly catalogError: string | null;
  readonly currentScene: SceneDefinition | null;
  readonly environment: AppEnvironment;
  readonly isCatalogLoading: boolean;
  readonly menu: XRMenuState;
  readonly nextScene: SceneDefinition | null;
  readonly onExitVr: () => void;
  readonly performance: PerformanceDiagnosticsState;
  readonly previousScene: SceneDefinition | null;
  readonly sceneAnchor: SceneAnchorState;
  readonly scenes: readonly SceneDefinition[];
}

export function XRMenu({
  catalogError,
  currentScene,
  environment,
  isCatalogLoading,
  menu,
  nextScene,
  onExitVr,
  performance,
  previousScene,
  sceneAnchor,
  scenes,
}: XRMenuProps) {
  const groupRef = useRef<Group>(null);
  const [page, setPage] = useState<XRMenuPage>("main");
  const { camera } = useThree();
  const session = useXR((state) => state.session);

  useFrame(() => {
    const group = groupRef.current;
    if (!group || !menu.isOpen) {
      return;
    }

    const targetPosition = camera
      .getWorldPosition(new Vector3())
      .add(new Vector3(0, 0, -MENU_DISTANCE).applyQuaternion(camera.quaternion));
    const targetQuaternion = camera.getWorldQuaternion(new Quaternion());
    group.position.lerp(targetPosition, 0.22);
    group.quaternion.slerp(targetQuaternion, 0.22);
  });

  if (!session || !menu.isOpen) {
    return null;
  }

  const statusLabel = catalogError
    ? catalogError
    : isCatalogLoading
      ? "Loading configured scenes..."
      : menu.diagnostics.message;

  return (
    <group ref={groupRef} position={[0, 1.42, -MENU_DISTANCE]}>
      <XRPanel height={page === "anchor" ? MENU_TALL_HEIGHT : MENU_HEIGHT} width={MENU_WIDTH}>
        <MenuHeader environment={environment} title={pageTitle(page)} />
        {page === "main" ? (
          <MainMenuPage
            currentScene={currentScene}
            menu={menu}
            nextScene={nextScene}
            onAnchor={() => setPage("anchor")}
            onExitVr={onExitVr}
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
        {page === "anchor" ? (
          <AnchorMenuPage
            currentScene={currentScene}
            onBack={() => setPage("main")}
            sceneAnchor={sceneAnchor}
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
        maxWidth={0.72}
        position={[-0.38, 0.25, 0.02]}
      >
        {`${environment.appName} ${title}`}
      </Text>
      <Text
        anchorX="left"
        anchorY="middle"
        color="#9fb2c4"
        fontSize={0.018}
        maxWidth={0.72}
        position={[-0.38, 0.205, 0.02]}
      >
        {`v${environment.appVersion}`}
      </Text>
    </>
  );
}

function pageTitle(page: XRMenuPage): string {
  switch (page) {
    case "anchor":
      return "Alignment";
    case "performance":
      return "Performance";
    case "main":
      return "Menu";
  }
}
