import { useThree } from "@react-three/fiber";
import { useEffect, useRef } from "react";
import { Euler, Quaternion, Vector3 } from "three";
import type { SceneAnchorOffset, SceneAnchorState } from "./sceneAnchorTypes";

export interface SceneAnchorProbeProps {
  readonly anchor: SceneAnchorState;
}

export function SceneAnchorProbe({ anchor }: SceneAnchorProbeProps) {
  const { camera } = useThree();
  const previousRequestId = useRef(anchor.setHomeRequestId);

  useEffect(() => {
    if (anchor.setHomeRequestId === previousRequestId.current) {
      return;
    }
    previousRequestId.current = anchor.setHomeRequestId;

    const position = camera.getWorldPosition(new Vector3());
    const quaternion = camera.getWorldQuaternion(new Quaternion());
    const rotation = new Euler().setFromQuaternion(quaternion, "YXZ");
    anchor.updateAnchor({
      pitchDegrees: radiansToDegrees(rotation.x),
      rollDegrees: radiansToDegrees(rotation.z),
      xMeters: roundOffset(position.x),
      yMeters: roundOffset(position.y),
      yawDegrees: radiansToDegrees(rotation.y),
      zMeters: roundOffset(position.z),
    });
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

function degreesToRadians(value: number): number {
  return (value * Math.PI) / 180;
}

function radiansToDegrees(value: number): number {
  return roundOffset((value * 180) / Math.PI);
}

function roundOffset(value: number): number {
  return Math.round(value * 1000) / 1000;
}
