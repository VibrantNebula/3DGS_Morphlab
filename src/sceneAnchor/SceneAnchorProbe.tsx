import { useThree } from "@react-three/fiber";
import { useEffect, useRef } from "react";
import { Euler, Matrix4, Quaternion, Vector3 } from "three";
import type { SceneAnchorOffset, SceneAnchorState } from "./sceneAnchorTypes";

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
    resetCameraToHome(camera);
  }, [anchor.activeSceneId, camera]);

  useEffect(() => {
    if (anchor.resetViewRequestId === previousResetViewRequestId.current) {
      return;
    }
    previousResetViewRequestId.current = anchor.resetViewRequestId;
    resetCameraToHome(camera);
  }, [anchor.resetViewRequestId, camera]);

  useEffect(() => {
    if (anchor.setHomeRequestId === previousRequestId.current) {
      return;
    }
    previousRequestId.current = anchor.setHomeRequestId;

    const rebasedAnchor = rebaseAnchorAroundCamera(anchor.offset, camera.matrixWorld);
    anchor.updateAnchor(rebasedAnchor);
    resetCameraToHome(camera);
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

function resetCameraToHome(camera: {
  position: Vector3;
  quaternion: Quaternion;
  updateMatrixWorld: (force?: boolean) => void;
}) {
  camera.position.set(0, 0, 0);
  camera.quaternion.identity();
  camera.updateMatrixWorld(true);
}

function rebaseAnchorAroundCamera(
  currentOffset: SceneAnchorOffset,
  cameraMatrixWorld: Matrix4,
): SceneAnchorOffset {
  const currentAnchorMatrix = offsetToMatrix(currentOffset);
  const rebasedMatrix = cameraMatrixWorld.clone().invert().multiply(currentAnchorMatrix);
  const position = new Vector3();
  const quaternion = new Quaternion();
  const scale = new Vector3();
  rebasedMatrix.decompose(position, quaternion, scale);
  const rotation = new Euler().setFromQuaternion(quaternion, "YXZ");

  return {
    pitchDegrees: radiansToDegrees(rotation.x),
    rollDegrees: radiansToDegrees(rotation.z),
    xMeters: roundOffset(position.x),
    yMeters: roundOffset(position.y),
    yawDegrees: radiansToDegrees(rotation.y),
    zMeters: roundOffset(position.z),
  };
}

function offsetToMatrix(offset: SceneAnchorOffset): Matrix4 {
  const rotation = anchorOffsetToRadians(offset);
  return new Matrix4().compose(
    new Vector3(offset.xMeters, offset.yMeters, offset.zMeters),
    new Quaternion().setFromEuler(
      new Euler(rotation.pitchRadians, rotation.yawRadians, rotation.rollRadians, "YXZ"),
    ),
    new Vector3(1, 1, 1),
  );
}

function degreesToRadians(value: number): number {
  return (value * Math.PI) / 180;
}

function radiansToDegrees(value: number): number {
  return roundOffset((value * 180) / Math.PI);
}

function roundOffset(value: number): number {
  return Math.round(value * 1000) / 1000;
}
