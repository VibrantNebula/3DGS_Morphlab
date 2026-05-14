import { type Quaternion, Vector3 } from "three";
import type { SceneAnchorOffset } from "./sceneAnchorTypes";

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

export function degreesToRadians(value: number): number {
  return (value * Math.PI) / 180;
}

export function radiansToDegrees(value: number): number {
  return roundAnchorValue((value * 180) / Math.PI);
}

export function roundAnchorValue(value: number): number {
  return Math.round(value * 1000) / 1000;
}

export function yawRadiansFromQuaternion(quaternion: Quaternion): number {
  const forward = new Vector3(0, 0, -1).applyQuaternion(quaternion);
  forward.y = 0;
  if (forward.lengthSq() < 0.0001) {
    return 0;
  }
  forward.normalize();
  return Math.atan2(-forward.x, -forward.z);
}
