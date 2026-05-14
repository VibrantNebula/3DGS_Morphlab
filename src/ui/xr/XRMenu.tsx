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
const MENU_HEIGHT = 2.38;
const MENU_WIDTH = 2.28;

export interface XRMenuProps {
  readonly catalogError: string | null;
  readonly currentScene: SceneDefinition | null;
  readonly environment: AppEnvironment;
  readonly isCatalogLoading: boolean;
  readonly menu: XRMenuState;
  readonly nextScene: SceneDefinition | null;
  readonly onEnterVr: () => void;
  readonly previousScene: SceneDefinition | null;
  readonly scenes: readonly SceneDefinition[];
}

export function XRMenu({
  catalogError,
  currentScene,
  environment,
  isCatalogLoading,
  menu,
  nextScene,
  onEnterVr,
  previousScene,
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

  if (!session || !menu.isOpen) {
    return null;
  }

  const statusLabel = catalogError
    ? catalogError
    : isCatalogLoading
      ? "Loading configured scenes..."
      : menu.diagnostics.message;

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
          position={[-0.94, 0.54, 0.02]}
        >
          {statusLabel}
        </Text>
        <RealityField
          label="Current Reality Loaded"
          position={[-0.94, 0.34, 0.03]}
          value={currentScene?.label ?? "None"}
        />
        <RealityField
          label="Previous Reality"
          position={[-0.94, 0.2, 0.03]}
          value={previousScene?.label ?? "None"}
        />
        <RealityField
          label="Next Reality"
          position={[-0.94, 0.06, 0.03]}
          value={nextScene?.label ?? "None"}
        />
        <Text
          anchorX="left"
          anchorY="middle"
          color="#b9c3cf"
          fontSize={0.068}
          position={[-0.94, -0.11, 0.02]}
        >
          Load a Reality
        </Text>
        <group position={[0, -0.26, 0.025]}>
          <XRSelect
            onSelect={menu.selectScene}
            scenes={scenes}
            selectedSceneId={menu.selectedSceneId}
          />
        </group>
        <XRButton
          label="Previous"
          onActivate={menu.loadPreviousScene}
          position={[-0.6, -0.84, 0.025]}
          width={0.52}
        />
        <XRButton
          label="Load"
          onActivate={menu.loadSelectedScene}
          position={[0, -0.84, 0.025]}
          width={0.52}
        />
        <XRButton
          label="Next"
          onActivate={menu.loadNextScene}
          position={[0.6, -0.84, 0.025]}
          width={0.52}
        />
        <XRButton
          disabled={Boolean(session)}
          label={session ? "Immersive VR active" : "Enter immersive VR"}
          onActivate={onEnterVr}
          position={[0, -1.08, 0.025]}
        />
        <Text
          anchorX="left"
          anchorY="middle"
          color="#9fb2c4"
          fontSize={0.052}
          maxWidth={1.9}
          position={[-0.94, -1.26, 0.02]}
        >
          {`File ${formatBytes(menu.diagnostics.fileSizeBytes)} | Splats ${formatCount(
            menu.diagnostics.splatCount,
          )} | ${environment.hmdTestItems.join(" / ")}`}
        </Text>
      </XRPanel>
    </group>
  );
}

interface RealityFieldProps {
  readonly label: string;
  readonly position: [number, number, number];
  readonly value: string;
}

function RealityField({ label, position, value }: RealityFieldProps) {
  return (
    <group position={position}>
      <Text anchorX="left" anchorY="middle" color="#90a1b2" fontSize={0.046} maxWidth={0.48}>
        {label}
      </Text>
      <Text
        anchorX="left"
        anchorY="middle"
        color="#f3f5f7"
        fontSize={0.052}
        maxWidth={1.24}
        position={[0.52, 0, 0]}
      >
        {value}
      </Text>
    </group>
  );
}

function formatBytes(value: number | null): string {
  if (value === null) {
    return "unknown";
  }
  return `${(value / 1024 / 1024).toFixed(1)} MB`;
}

function formatCount(value: number | null): string {
  return value === null ? "unknown" : value.toLocaleString();
}
