import { useThree } from "@react-three/fiber";
import { useEffect, useRef } from "react";
import { Euler, Matrix4, Quaternion, Vector3 } from "three";
import {
  anchorOffsetToRadians,
  degreesToRadians,
  radiansToDegrees,
  roundAnchorValue,
  yawRadiansFromQuaternion,
} from "./sceneAnchorMath";
import type { SceneAnchorOffset, SceneAnchorState, SceneViewAnchor } from "./sceneAnchorTypes";

export interface SceneAnchorProbeProps {
  readonly anchor: SceneAnchorState;
  readonly preserveViewSignal: number;
}

export function SceneAnchorProbe({ anchor, preserveViewSignal }: SceneAnchorProbeProps) {
  const { camera } = useThree();
  const previousSceneId = useRef(anchor.activeSceneId);
  const previousPreserveViewSignal = useRef(preserveViewSignal);
  const previousRequestId = useRef(anchor.setAlignmentFromViewRequestId);
  const previousResetViewRequestId = useRef(anchor.resetViewRequestId);

  useEffect(() => {
    if (anchor.activeSceneId === previousSceneId.current) {
      return;
    }
    previousSceneId.current = anchor.activeSceneId;
    if (preserveViewSignal !== previousPreserveViewSignal.current) {
      previousPreserveViewSignal.current = preserveViewSignal;
      return;
    }
    applyViewAnchor(camera, anchor.viewAnchor);
  }, [anchor.activeSceneId, anchor.viewAnchor, camera, preserveViewSignal]);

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
    anchor.setAnchorPoint(viewAnchor);
    anchor.setViewAnchor(null);
    anchor.updateAnchor(readViewPreservingOffset(anchor.offset, camera.matrixWorld));
    resetCameraToOrigin(camera);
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

function readViewPreservingOffset(
  currentOffset: SceneAnchorOffset,
  cameraMatrixWorld: Matrix4,
): SceneAnchorOffset {
  const currentOffsetMatrix = makeOffsetMatrix(currentOffset);
  const nextOffsetMatrix = cameraMatrixWorld.clone().invert().multiply(currentOffsetMatrix);
  const position = new Vector3();
  const quaternion = new Quaternion();
  const scale = new Vector3();
  nextOffsetMatrix.decompose(position, quaternion, scale);
  const euler = new Euler().setFromQuaternion(quaternion, "YXZ");

  return {
    pitchDegrees: radiansToDegrees(euler.x),
    rollDegrees: radiansToDegrees(euler.z),
    sceneScale: roundAnchorValue((scale.x + scale.y + scale.z) / 3),
    xMeters: roundAnchorValue(position.x),
    yMeters: roundAnchorValue(position.y),
    yawDegrees: radiansToDegrees(euler.y),
    zMeters: roundAnchorValue(position.z),
  };
}

function makeOffsetMatrix(offset: SceneAnchorOffset): Matrix4 {
  const rotation = anchorOffsetToRadians(offset);
  const position = new Vector3(offset.xMeters, offset.yMeters, offset.zMeters);
  const quaternion = new Quaternion().setFromEuler(
    new Euler(rotation.pitchRadians, rotation.yawRadians, rotation.rollRadians, "YXZ"),
  );
  const scale = new Vector3(offset.sceneScale, offset.sceneScale, offset.sceneScale);
  return new Matrix4().compose(position, quaternion, scale);
}
