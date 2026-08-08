import { Text } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import { useXR } from "@react-three/xr";
import { useRef } from "react";
import { type Group, Quaternion, Vector3 } from "three";
import { QUEST_TARGET_FPS } from "./performanceDefaults";
import { usePerformanceSnapshot } from "./performanceSnapshotStore";
import type { PerformanceDiagnosticsState } from "./performanceTypes";

const OVERLAY_DISTANCE = 1.2;

export interface XRFpsOverlayProps {
  readonly diagnostics: PerformanceDiagnosticsState;
}

export function XRFpsOverlay({ diagnostics }: XRFpsOverlayProps) {
  const snapshot = usePerformanceSnapshot(diagnostics.snapshotStore);
  const groupRef = useRef<Group>(null);
  const cameraPositionRef = useRef(new Vector3());
  const cameraQuaternionRef = useRef(new Quaternion());
  const offsetRef = useRef(new Vector3());
  const { camera } = useThree();
  const session = useXR((state) => state.session);

  useFrame(() => {
    const group = groupRef.current;
    if (!group || !session || !diagnostics.settings.showFpsOverlay) {
      return;
    }

    const cameraPosition = camera.getWorldPosition(cameraPositionRef.current);
    const cameraQuaternion = camera.getWorldQuaternion(cameraQuaternionRef.current);
    const offset = offsetRef.current
      .set(0, 0.28, -OVERLAY_DISTANCE)
      .applyQuaternion(cameraQuaternion);
    group.position.copy(cameraPosition).add(offset);
    group.quaternion.copy(cameraQuaternion);
  });

  if (!session || !diagnostics.settings.showFpsOverlay) {
    return null;
  }

  const fps = Math.round(snapshot.fps);
  const color = fps >= QUEST_TARGET_FPS ? "#8cffb1" : "#ff6f75";

  return (
    <group ref={groupRef}>
      <mesh position={[0, 0, -0.005]}>
        <planeGeometry args={[0.2, 0.1]} />
        <meshBasicMaterial color="#05080c" opacity={0.7} transparent />
      </mesh>
      <Text anchorX="center" anchorY="middle" color={color} fillOpacity={0.7} fontSize={0.045}>
        {fps}
      </Text>
    </group>
  );
}
