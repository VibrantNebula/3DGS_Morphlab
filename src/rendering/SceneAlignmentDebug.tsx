import { useMemo } from "react";
import { Euler } from "three";
import { anchorOffsetToRadians } from "../sceneAnchor/sceneAnchorMath";
import type { SceneAnchorState } from "../sceneAnchor/sceneAnchorTypes";

export interface SceneAlignmentDebugProps {
  readonly sceneAnchor: SceneAnchorState;
}

const GRID_SIZE_METERS = 12;
const GRID_DIVISIONS = 24;

export function SceneAlignmentDebug({ sceneAnchor }: SceneAlignmentDebugProps) {
  const offset = sceneAnchor.offset;
  const rotation = anchorOffsetToRadians(offset);
  const rotationEuler = useMemo(
    () => new Euler(rotation.pitchRadians, rotation.yawRadians, rotation.rollRadians, "YXZ"),
    [rotation.pitchRadians, rotation.rollRadians, rotation.yawRadians],
  );

  if (!sceneAnchor.debugEnabled) {
    return null;
  }

  return (
    <>
      <group
        position={[offset.xMeters, offset.yMeters, offset.zMeters]}
        rotation={rotationEuler}
        scale={offset.sceneScale}
      >
        <gridHelper args={[GRID_SIZE_METERS, GRID_DIVISIONS, "#58a6ff", "#2c4258"]} />
        <axesHelper args={[0.55]} />
        <mesh position={[0, 0, 0]}>
          <sphereGeometry args={[0.045, 12, 8]} />
          <meshBasicMaterial color="#ffffff" opacity={0.9} transparent />
        </mesh>
      </group>
      <group position={[0, 0, 0]}>
        <axesHelper args={[0.38]} />
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.16, 0.008, 8, 32]} />
          <meshBasicMaterial color="#ff5bd6" opacity={0.92} transparent />
        </mesh>
        <mesh position={[0, 0.02, 0]}>
          <sphereGeometry args={[0.035, 12, 8]} />
          <meshBasicMaterial color="#ff5bd6" opacity={0.92} transparent />
        </mesh>
      </group>
    </>
  );
}
