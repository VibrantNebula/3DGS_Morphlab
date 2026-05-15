import type {
  SceneAlignmentSettings,
  SceneAnchorOffset,
  SceneViewAnchor,
} from "../sceneAnchor/sceneAnchorTypes";
import type { SceneDefinition } from "../types/scene";

export type SceneCalibrationSettings = SceneAlignmentSettings;

export interface SceneSettingsDeckLoadResult {
  readonly loadedCount: number;
  readonly missingCount: number;
  readonly settingsBySceneId: Record<string, SceneCalibrationSettings>;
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
  const settings = await loadSceneSettingsOptional(scene);
  if (!settings) {
    throw new SceneSettingsError(`No saved settings found for ${scene.label}.`);
  }
  return settings;
}

export async function loadSceneSettingsDeck(
  scenes: readonly SceneDefinition[],
): Promise<SceneSettingsDeckLoadResult> {
  const loaded = await Promise.all(
    scenes.map(async (scene) => ({
      scene,
      settings: await loadSceneSettingsOptional(scene),
    })),
  );
  const settingsBySceneId: Record<string, SceneCalibrationSettings> = {};

  for (const item of loaded) {
    if (item.settings) {
      settingsBySceneId[item.scene.id] = item.settings;
    }
  }

  return {
    loadedCount: Object.keys(settingsBySceneId).length,
    missingCount: scenes.length - Object.keys(settingsBySceneId).length,
    settingsBySceneId,
  };
}

async function loadSceneSettingsOptional(
  scene: SceneDefinition,
): Promise<SceneCalibrationSettings | null> {
  const response = await fetch(readSceneSettingsApiUrl(scene), {
    cache: "no-store",
    method: "GET",
  });

  if (response.status === 404) {
    return null;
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
    anchorPoint:
      payload.anchorPoint === undefined
        ? parseOptionalViewAnchor(payload.viewAnchor)
        : parseOptionalViewAnchor(payload.anchorPoint),
    offset: parseOffset(payload.offset),
    viewAnchor: parseOptionalViewAnchor(payload.viewAnchor),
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

function parseOptionalViewAnchor(payload: unknown): SceneViewAnchor | null {
  if (payload === null || payload === undefined) {
    return null;
  }
  return parseViewAnchor(payload);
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
