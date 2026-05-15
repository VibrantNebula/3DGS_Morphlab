import type { SceneAnchorOffset } from "./sceneAnchorTypes";

export interface SceneAnchorFieldDefinition {
  readonly field: keyof SceneAnchorOffset;
  readonly label: string;
  readonly max: number;
  readonly min: number;
  readonly step: number;
}

export const SCENE_ANCHOR_FIELDS: readonly SceneAnchorFieldDefinition[] = [
  { field: "xMeters", label: "X", max: 20, min: -20, step: 0.01 },
  { field: "yMeters", label: "Y", max: 20, min: -20, step: 0.01 },
  { field: "zMeters", label: "Z", max: 20, min: -20, step: 0.01 },
  { field: "sceneScale", label: "Scale", max: 5, min: 0.05, step: 0.01 },
  { field: "yawDegrees", label: "Yaw", max: 180, min: -180, step: 0.1 },
  { field: "pitchDegrees", label: "Pitch", max: 180, min: -180, step: 0.1 },
  { field: "rollDegrees", label: "Roll", max: 180, min: -180, step: 0.1 },
];

export function clampAnchorFieldValue(
  value: number,
  definition: SceneAnchorFieldDefinition,
): number {
  const clampedValue = Math.min(definition.max, Math.max(definition.min, value));
  const steppedValue = Math.round(clampedValue / definition.step) * definition.step;
  return Number(steppedValue.toFixed(readStepPrecision(definition.step)));
}

function readStepPrecision(step: number): number {
  const [, decimals = ""] = step.toString().split(".");
  return decimals.length;
}
