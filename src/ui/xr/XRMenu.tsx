import { Text } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import { useXR } from "@react-three/xr";
import { useRef } from "react";
import { type Group, Quaternion, Vector3 } from "three";
import type { AppEnvironment } from "../../config/env";
import type { SceneDefinition } from "../../types/scene";
import { XRButton } from "./XRButton";
import { XRPanel } from "./XRPanel";
import type { XRMenuState } from "./useXRMenu";

const MENU_DISTANCE = 1.25;
const MENU_HEIGHT = 0.74;
const MENU_WIDTH = 0.92;

export interface XRMenuProps {
  readonly catalogError: string | null;
  readonly currentScene: SceneDefinition | null;
  readonly environment: AppEnvironment;
  readonly isCatalogLoading: boolean;
  readonly menu: XRMenuState;
  readonly nextScene: SceneDefinition | null;
  readonly previousScene: SceneDefinition | null;
}

export function XRMenu({
  catalogError,
  currentScene,
  environment,
  isCatalogLoading,
  menu,
  nextScene,
  previousScene,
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
    <group ref={groupRef} position={[0, 1.42, -MENU_DISTANCE]}>
      <XRPanel height={MENU_HEIGHT} width={MENU_WIDTH}>
        <Text
          anchorX="left"
          anchorY="middle"
          color="#f4f7fa"
          fontSize={0.044}
          maxWidth={0.72}
          position={[-0.38, 0.25, 0.02]}
        >
          {`${environment.appName} v${environment.appVersion}`}
        </Text>
        <Text
          anchorX="left"
          anchorY="top"
          color="#d7dfe6"
          fontSize={0.026}
          lineHeight={1.15}
          maxWidth={0.72}
          position={[-0.38, 0.19, 0.02]}
        >
          {compactStatus(statusLabel)}
        </Text>
        <RealityField
          label="Current"
          position={[-0.38, 0.06, 0.03]}
          value={currentScene?.label ?? "None"}
        />
        <RealityField
          label="Prev"
          position={[-0.38, -0.03, 0.03]}
          value={previousScene?.label ?? "None"}
        />
        <RealityField
          label="Next"
          position={[-0.38, -0.12, 0.03]}
          value={nextScene?.label ?? "None"}
        />
        <XRButton
          fontSize={0.026}
          height={0.1}
          label="Previous"
          onActivate={menu.loadPreviousScene}
          position={[-0.28, -0.25, 0.025]}
          width={0.25}
        />
        <XRButton
          fontSize={0.026}
          height={0.1}
          label="Hide"
          onActivate={menu.close}
          position={[0, -0.25, 0.025]}
          width={0.22}
        />
        <XRButton
          fontSize={0.026}
          height={0.1}
          label="Next"
          onActivate={menu.loadNextScene}
          position={[0.28, -0.25, 0.025]}
          width={0.25}
        />
        <Text
          anchorX="left"
          anchorY="middle"
          color="#9fb2c4"
          fontSize={0.02}
          maxWidth={0.72}
          position={[-0.38, -0.34, 0.02]}
        >
          {`A/B scenes | Y hide | ${formatBytes(menu.diagnostics.fileSizeBytes)} | ${formatCount(
            menu.diagnostics.splatCount,
          )} splats`}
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
      <Text anchorX="left" anchorY="middle" color="#90a1b2" fontSize={0.021} maxWidth={0.16}>
        {label}
      </Text>
      <Text
        anchorX="left"
        anchorY="middle"
        color="#f3f5f7"
        fontSize={0.025}
        maxWidth={0.5}
        position={[0.18, 0, 0]}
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

function compactStatus(value: string): string {
  return value.length > 58 ? `${value.slice(0, 55)}...` : value;
}
