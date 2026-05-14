import { useThree } from "@react-three/fiber";
import { useEffect, useRef } from "react";
import { Euler, type Matrix4, Quaternion, Vector3 } from "three";
import type { SceneAnchorOffset, SceneAnchorState, SceneViewAnchor } from "./sceneAnchorTypes";

export interface SceneAnchorProbeProps {
  readonly anchor: SceneAnchorState;
}

export function SceneAnchorProbe({ anchor }: SceneAnchorProbeProps) {
  const { camera } = useThree();
  const previousSceneId = useRef(anchor.activeSceneId);
  const previousRequestId = useRef(anchor.setHomeRequestId);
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
    if (anchor.setHomeRequestId === previousRequestId.current) {
      return;
    }
    previousRequestId.current = anchor.setHomeRequestId;
    anchor.setViewAnchor(readViewAnchor(camera.matrixWorld));
  }, [anchor, camera]);

  return null;
}

export function anchorOffsetToRadians(offset: SceneAnchorOffset): {
  readonly pitchRadians: number;
  readonly rollRadians: number;
  readonly yawRadians: number;
} {
  return {
    pitchRadians: degreesToRadians(offset.pitchDegrees),
    rollRadians: degreesToRadians(offset.rollDegrees),
    yawRadians: degreesToRadians(offset.yawDegrees),
  };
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
    position: [roundOffset(position.x), roundOffset(position.y), roundOffset(position.z)],
    yawDegrees: radiansToDegrees(yawRadiansFromQuaternion(quaternion)),
  };
}

function degreesToRadians(value: number): number {
  return (value * Math.PI) / 180;
}

function radiansToDegrees(value: number): number {
  return roundOffset((value * 180) / Math.PI);
}

function yawRadiansFromQuaternion(quaternion: Quaternion): number {
  const forward = new Vector3(0, 0, -1).applyQuaternion(quaternion);
  forward.y = 0;
  if (forward.lengthSq() < 0.0001) {
    return 0;
  }
  forward.normalize();
  return Math.atan2(-forward.x, -forward.z);
}

function roundOffset(value: number): number {
  return Math.round(value * 1000) / 1000;
}
