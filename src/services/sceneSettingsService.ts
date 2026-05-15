import type { SceneAnchorOffset, SceneViewAnchor } from "../sceneAnchor/sceneAnchorTypes";
import type { SceneDefinition } from "../types/scene";

export interface SceneCalibrationSettings {
  readonly offset: SceneAnchorOffset;
  readonly viewAnchor: SceneViewAnchor | null;
}

export interface SceneSettingsDocument {
  readonly calibration: SceneCalibrationSettings;
  readonly sceneId: string;
  readonly updatedAt: string;
  readonly version: 1;
}

export class SceneSettingsError extends Error {
  public constructor(message: string) {
    super(message);
    this.name = "SceneSettingsError";
  }
}

export async function loadSceneSettings(scene: SceneDefinition): Promise<SceneCalibrationSettings> {
  const response = await fetch(readSceneSettingsApiUrl(scene), {
    cache: "no-store",
    method: "GET",
  });

  if (response.status === 404) {
    throw new SceneSettingsError(`No saved settings found for ${scene.label}.`);
  }

  if (!response.ok) {
    throw new SceneSettingsError(`Load settings failed with status ${response.status}.`);
  }

  return parseSceneSettingsDocument(await response.json()).calibration;
}

export async function saveSceneSettings(
  scene: SceneDefinition,
  calibration: SceneCalibrationSettings,
): Promise<void> {
  const payload: SceneSettingsDocument = {
    calibration,
    sceneId: scene.id,
    updatedAt: new Date().toISOString(),
    version: 1,
  };
  const response = await fetch(readSceneSettingsApiUrl(scene), {
    body: JSON.stringify(payload),
    headers: { "Content-Type": "application/json" },
    method: "PUT",
  });

  if (!response.ok) {
    throw new SceneSettingsError(`Save settings failed with status ${response.status}.`);
  }
}

function readSceneSettingsApiUrl(scene: SceneDefinition): string {
  return `/api/scene-settings/${encodeURIComponent(scene.id)}`;
}

function parseSceneSettingsDocument(payload: unknown): SceneSettingsDocument {
  if (!isRecord(payload)) {
    throw new SceneSettingsError("Scene settings must be an object.");
  }

  return {
    calibration: parseCalibration(payload.calibration),
    sceneId: readString(payload.sceneId, "sceneId"),
    updatedAt: readString(payload.updatedAt, "updatedAt"),
    version: readLiteralVersion(payload.version),
  };
}

function parseCalibration(payload: unknown): SceneCalibrationSettings {
  if (!isRecord(payload)) {
    throw new SceneSettingsError("calibration must be an object.");
  }

  return {
    offset: parseOffset(payload.offset),
    viewAnchor: payload.viewAnchor === null ? null : parseViewAnchor(payload.viewAnchor),
  };
}

function parseOffset(payload: unknown): SceneAnchorOffset {
  if (!isRecord(payload)) {
    throw new SceneSettingsError("calibration.offset must be an object.");
  }

  return {
    pitchDegrees: readFiniteNumber(payload.pitchDegrees, "calibration.offset.pitchDegrees"),
    rollDegrees: readFiniteNumber(payload.rollDegrees, "calibration.offset.rollDegrees"),
    sceneScale:
      payload.sceneScale === undefined
        ? 1
        : readFiniteNumber(payload.sceneScale, "calibration.offset.sceneScale"),
    xMeters: readFiniteNumber(payload.xMeters, "calibration.offset.xMeters"),
    yMeters: readFiniteNumber(payload.yMeters, "calibration.offset.yMeters"),
    yawDegrees: readFiniteNumber(payload.yawDegrees, "calibration.offset.yawDegrees"),
    zMeters: readFiniteNumber(payload.zMeters, "calibration.offset.zMeters"),
  };
}

function parseViewAnchor(payload: unknown): SceneViewAnchor {
  if (!isRecord(payload)) {
    throw new SceneSettingsError("calibration.viewAnchor must be an object or null.");
  }

  return {
    position: readVector3(payload.position, "calibration.viewAnchor.position"),
    yawDegrees: readFiniteNumber(payload.yawDegrees, "calibration.viewAnchor.yawDegrees"),
  };
}

function readVector3(value: unknown, path: string): readonly [number, number, number] {
  if (!Array.isArray(value) || value.length !== 3) {
    throw new SceneSettingsError(`${path} must be a numeric tuple of length 3.`);
  }

  return [
    readFiniteNumber(value[0], `${path}[0]`),
    readFiniteNumber(value[1], `${path}[1]`),
    readFiniteNumber(value[2], `${path}[2]`),
  ];
}

function readLiteralVersion(value: unknown): 1 {
  if (value !== 1) {
    throw new SceneSettingsError("version must be 1.");
  }
  return 1;
}

function readString(value: unknown, path: string): string {
  if (typeof value !== "string" || value.trim().length === 0) {
    throw new SceneSettingsError(`${path} must be a non-empty string.`);
  }
  return value.trim();
}

function readFiniteNumber(value: unknown, path: string): number {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    throw new SceneSettingsError(`${path} must be a finite number.`);
  }
  return value;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}
