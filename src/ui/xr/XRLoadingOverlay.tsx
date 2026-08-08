import { Text } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import { useXR } from "@react-three/xr";
import { useRef } from "react";
import { type Group, Quaternion, Vector3 } from "three";
import type { XRMenuState } from "./useXRMenu";

const OVERLAY_DISTANCE = 1.1;

export interface XRLoadingOverlayProps {
  readonly menu: XRMenuState;
}

export function XRLoadingOverlay({ menu }: XRLoadingOverlayProps) {
  const groupRef = useRef<Group>(null);
  const cameraPositionRef = useRef(new Vector3());
  const cameraQuaternionRef = useRef(new Quaternion());
  const offsetRef = useRef(new Vector3());
  const { camera } = useThree();
  const session = useXR((state) => state.session);

  useFrame(() => {
    const group = groupRef.current;
    if (!group || !session) {
      return;
    }
    const cameraQuaternion = camera.getWorldQuaternion(cameraQuaternionRef.current);
    const targetPosition = camera
      .getWorldPosition(cameraPositionRef.current)
      .add(offsetRef.current.set(0, 0, -OVERLAY_DISTANCE).applyQuaternion(cameraQuaternion));
    group.position.lerp(targetPosition, 0.35);
    group.quaternion.slerp(cameraQuaternion, 0.35);
  });

  if (!session || menu.diagnostics.loadStatus !== "loading") {
    return null;
  }

  const progress = menu.diagnostics.progressPercent ?? 8;
  const progressWidth = Math.max(0.04, Math.min(1, progress / 100) * 0.5);

  return (
    <group ref={groupRef}>
      <mesh position={[0, 0, -0.01]}>
        <planeGeometry args={[0.66, 0.24]} />
        <meshBasicMaterial color="#03070b" opacity={0.82} transparent />
      </mesh>
      <Text
        anchorX="center"
        anchorY="middle"
        color="#ffffff"
        fontSize={0.038}
        position={[0, 0.05, 0]}
      >
        {menu.diagnostics.message}
      </Text>
      <mesh position={[-0.25, -0.045, 0]}>
        <planeGeometry args={[0.5, 0.025]} />
        <meshBasicMaterial color="#1d2a36" opacity={0.95} transparent />
      </mesh>
      <mesh position={[-0.25 + progressWidth / 2 - 0.25, -0.045, 0.002]}>
        <planeGeometry args={[progressWidth, 0.025]} />
        <meshBasicMaterial color="#ffffff" />
      </mesh>
      <Text
        anchorX="center"
        anchorY="middle"
        color="#d9e7f2"
        fontSize={0.022}
        position={[0, -0.095, 0]}
      >
        {`${progress}%`}
      </Text>
    </group>
  );
}
