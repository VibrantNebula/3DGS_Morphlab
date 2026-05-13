import { Text } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import { useXR } from "@react-three/xr";
import { useRef } from "react";
import { type Group, Quaternion, Vector3 } from "three";
import type { AppEnvironment } from "../../config/env";
import type { SceneDefinition } from "../../types/scene";
import { XRButton } from "./XRButton";
import { XRPanel } from "./XRPanel";
import { XRSelect } from "./XRSelect";
import type { XRMenuState } from "./useXRMenu";

const MENU_DISTANCE = 1.45;
const MENU_HEIGHT = 1.78;
const MENU_WIDTH = 2.18;

export interface XRMenuProps {
  readonly catalogError: string | null;
  readonly environment: AppEnvironment;
  readonly isCatalogLoading: boolean;
  readonly menu: XRMenuState;
  readonly onEnterVr: () => void;
  readonly scenes: readonly SceneDefinition[];
}

export function XRMenu({
  catalogError,
  environment,
  isCatalogLoading,
  menu,
  onEnterVr,
  scenes,
}: XRMenuProps) {
  const groupRef = useRef<Group>(null);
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

  if (!menu.isOpen) {
    return null;
  }

  const statusLabel = catalogError
    ? catalogError
    : isCatalogLoading
      ? "Loading configured scenes..."
      : "Point and trigger to change the active scene.";

  return (
    <group ref={groupRef} position={[0, 1.38, -MENU_DISTANCE]}>
      <XRPanel height={MENU_HEIGHT} width={MENU_WIDTH}>
        <Text
          anchorX="left"
          anchorY="middle"
          color="#f4f7fa"
          fontSize={0.12}
          maxWidth={1.9}
          position={[-0.94, 0.68, 0.02]}
        >
          {`${environment.appName} v${environment.appVersion}`}
        </Text>
        <Text
          anchorX="left"
          anchorY="top"
          color="#d7dfe6"
          fontSize={0.064}
          lineHeight={1.18}
          maxWidth={1.84}
          position={[-0.94, 0.52, 0.02]}
        >
          {statusLabel}
        </Text>
        <Text
          anchorX="left"
          anchorY="middle"
          color="#b9c3cf"
          fontSize={0.068}
          position={[-0.94, 0.23, 0.02]}
        >
          Scene
        </Text>
        <group position={[0, 0.04, 0.025]}>
          <XRSelect
            onSelect={menu.selectScene}
            scenes={scenes}
            selectedSceneId={menu.selectedSceneId}
          />
        </group>
        <XRButton
          disabled={Boolean(session)}
          label={session ? "Immersive VR active" : "Enter immersive VR"}
          onActivate={onEnterVr}
          position={[0, -0.56, 0.025]}
        />
        <Text
          anchorX="left"
          anchorY="middle"
          color="#9fb2c4"
          fontSize={0.052}
          maxWidth={1.9}
          position={[-0.94, -0.74, 0.02]}
        >
          {environment.hmdTestItems.join("   |   ")}
        </Text>
      </XRPanel>
    </group>
  );
}
