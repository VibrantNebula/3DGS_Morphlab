import { useThree } from "@react-three/fiber";
import { useEffect, useRef } from "react";
import { type Matrix4, Quaternion, Vector3 } from "three";
import {
  degreesToRadians,
  radiansToDegrees,
  roundAnchorValue,
  yawRadiansFromQuaternion,
} from "./sceneAnchorMath";
import type { SceneAnchorState, SceneViewAnchor } from "./sceneAnchorTypes";

export interface SceneAnchorProbeProps {
  readonly anchor: SceneAnchorState;
}

export function SceneAnchorProbe({ anchor }: SceneAnchorProbeProps) {
  const { camera } = useThree();
  const previousSceneId = useRef(anchor.activeSceneId);
  const previousRequestId = useRef(anchor.setAlignmentFromViewRequestId);
  const previousResetViewRequestId = useRef(anchor.resetViewRequestId);

  useEffect(() => {
    if (anchor.activeSceneId === previousSceneId.current) {
      return;
    }
    previousSceneId.current = anchor.activeSceneId;
    applyViewAnchor(camera, anchor.viewAnchor);
  }, [anchor.activeSceneId, anchor.viewAnchor, camera]);

  useEffect(() => {
    if (anchor.resetViewRequestId === previousResetViewRequestId.current) {
      return;
    }
    previousResetViewRequestId.current = anchor.resetViewRequestId;
    applyViewAnchor(camera, anchor.viewAnchor);
  }, [anchor.resetViewRequestId, anchor.viewAnchor, camera]);

  useEffect(() => {
    if (anchor.setAlignmentFromViewRequestId === previousRequestId.current) {
      return;
    }
    previousRequestId.current = anchor.setAlignmentFromViewRequestId;
    const viewAnchor = readViewAnchor(camera.matrixWorld);
    anchor.setViewAnchor(viewAnchor);
    anchor.updateAnchor({
      ...anchor.offset,
      xMeters: -viewAnchor.position[0],
      yMeters: -viewAnchor.position[1],
      yawDegrees: -viewAnchor.yawDegrees,
      zMeters: -viewAnchor.position[2],
    });
  }, [anchor, camera]);

  return null;
}

function applyViewAnchor(
  camera: {
    position: Vector3;
    quaternion: Quaternion;
    updateMatrixWorld: (force?: boolean) => void;
  },
  viewAnchor: SceneViewAnchor | null,
) {
  if (!viewAnchor) {
    resetCameraToOrigin(camera);
    return;
  }

  camera.position.fromArray(viewAnchor.position);
  camera.quaternion.setFromAxisAngle(new Vector3(0, 1, 0), degreesToRadians(viewAnchor.yawDegrees));
  camera.updateMatrixWorld(true);
}

function resetCameraToOrigin(camera: {
  position: Vector3;
  quaternion: Quaternion;
  updateMatrixWorld: (force?: boolean) => void;
}) {
  camera.position.set(0, 0, 0);
  camera.quaternion.identity();
  camera.updateMatrixWorld(true);
}

function readViewAnchor(cameraMatrixWorld: Matrix4): SceneViewAnchor {
  const position = new Vector3();
  const quaternion = new Quaternion();
  const scale = new Vector3();
  cameraMatrixWorld.decompose(position, quaternion, scale);

  return {
    position: [
      roundAnchorValue(position.x),
      roundAnchorValue(position.y),
      roundAnchorValue(position.z),
    ],
    yawDegrees: radiansToDegrees(yawRadiansFromQuaternion(quaternion)),
  };
}
