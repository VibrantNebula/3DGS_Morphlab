import { readYawPitchFromTarget } from "./cameraPathMath";
import type {
  CameraCompositionGuides,
  CameraKeyframe,
  CameraOutputAspectRatio,
  CameraOutputResolution,
  CameraPathClip,
  CameraPathDocument,
  CameraPathExportResult,
  CameraPathRampMode,
  CameraPathVideoExportResult,
  CameraVector3,
  CinematicEffectClip,
  CinematicEffectKind,
  CinematicEffectSnapshot,
} from "./cameraPathTypes";
import { createZipBlob } from "./zipWriter";

const CAMERA_PATH_ENTRY_NAME = "camera-path.json";
const ZIP_MIME_TYPE = "application/zip";

const ASPECT_RATIOS: readonly CameraOutputAspectRatio[] = [
  "16:9",
  "9:16",
  "1:1",
  "4:5",
  "5:4",
  "4:3",
];
const RESOLUTIONS: readonly CameraOutputResolution[] = ["4k", "1080p", "720p", "480p"];
const RAMP_MODES: readonly CameraPathRampMode[] = [
  "continuous",
  "easeIn",
  "easeInOut",
  "easeOut",
  "hold",
];
const EFFECT_KINDS: readonly CinematicEffectKind[] = [
  "displacement",
  "fractalReveal",
  "idleFractals",
  "sceneMorph",
];

export async function createCameraPathZip({
  clip,
  video,
}: {
  readonly clip: CameraPathClip;
  readonly video: CameraPathVideoExportResult;
}): Promise<CameraPathExportResult> {
  const document = createCameraPathDocument(clip);
  const documentBytes = new TextEncoder().encode(serializeCameraPathDocument(document));
  const videoBytes = new Uint8Array(await video.blob.arrayBuffer());
  const zip = createZipBlob([
    { data: videoBytes, name: video.fileName },
    { data: documentBytes, name: CAMERA_PATH_ENTRY_NAME },
  ]);
  const fileName = video.fileName.replace(/\.[a-z0-9]+$/i, ".zip");

  return {
    fileName,
    mimeType: ZIP_MIME_TYPE,
    objectUrl: URL.createObjectURL(zip),
  };
}

export function createCameraPathDocument(clip: CameraPathClip): CameraPathDocument {
  return {
    app: "Morph Lab",
    clip,
    createdAt: new Date().toISOString(),
    schemaVersion: 3,
  };
}

export function serializeCameraPathDocument(document: CameraPathDocument): string {
  return `${JSON.stringify(document, null, 2)}\n`;
}

export async function readCameraPathDocumentFile(file: File): Promise<CameraPathDocument> {
  const text = await file.text();
  const parsed = JSON.parse(text) as unknown;
  return parseCameraPathDocument(parsed);
}

export function parseCameraPathDocument(value: unknown): CameraPathDocument {
  if (!isRecord(value)) {
    throw new Error("Camera path JSON must be an object.");
  }
  if (
    value.app !== "Morph Lab" ||
    (value.schemaVersion !== 1 && value.schemaVersion !== 2 && value.schemaVersion !== 3)
  ) {
    throw new Error("Camera path JSON is not a supported Morph Lab camera path.");
  }

  const schemaVersion = value.schemaVersion;

  return {
    app: "Morph Lab",
    clip: parseCameraPathClip(value.clip, schemaVersion),
    createdAt: readString(value.createdAt, "createdAt"),
    schemaVersion: 3,
  };
}

function parseCameraPathClip(value: unknown, schemaVersion: 1 | 2 | 3): CameraPathClip {
  if (!isRecord(value)) {
    throw new Error("Camera path clip must be an object.");
  }

  return {
    durationSeconds: readFiniteNumber(value.durationSeconds, "durationSeconds"),
    effectClips:
      schemaVersion >= 3
        ? readArray(value.effectClips, "effectClips").map(parseCinematicEffectClip)
        : [],
    exportSettings: {
      preferHighQualitySplats: readBoolean(
        readRecord(value.exportSettings, "exportSettings").preferHighQualitySplats,
        "preferHighQualitySplats",
      ),
      videoBitsPerSecond: readFiniteNumber(
        readRecord(value.exportSettings, "exportSettings").videoBitsPerSecond,
        "videoBitsPerSecond",
      ),
    },
    fps: readFiniteNumber(value.fps, "fps"),
    keyframes: readArray(value.keyframes, "keyframes").map((keyframe) =>
      parseCameraKeyframe(keyframe, schemaVersion),
    ),
    output: {
      aspectRatio: readEnum(value.output, "output", "aspectRatio", ASPECT_RATIOS),
      guides: parseCompositionGuides(readRecord(value.output, "output").guides),
      height: readFiniteNumber(readRecord(value.output, "output").height, "output.height"),
      resolution: readEnum(value.output, "output", "resolution", RESOLUTIONS),
      width: readFiniteNumber(readRecord(value.output, "output").width, "output.width"),
    },
    pathSmoothness: isFiniteNumber(value.pathSmoothness) ? clamp(value.pathSmoothness, 0, 1) : 0,
  };
}

function parseCameraKeyframe(value: unknown, schemaVersion: 1 | 2 | 3): CameraKeyframe {
  if (!isRecord(value)) {
    throw new Error("Camera keyframe must be an object.");
  }

  const position = parseVector3(value.position, "position");
  const orientation =
    schemaVersion === 1
      ? readYawPitchFromTarget(position, parseVector3(value.target, "target"))
      : {
          pitchDegrees: readFiniteNumber(value.pitchDegrees, "pitchDegrees"),
          yawDegrees: readFiniteNumber(value.yawDegrees, "yawDegrees"),
        };

  return {
    fovDegrees: readFiniteNumber(value.fovDegrees, "fovDegrees"),
    id: readString(value.id, "id"),
    pitchDegrees: orientation.pitchDegrees,
    position,
    rampToNext: readEnumValue(value.rampToNext, "rampToNext", RAMP_MODES),
    rollDegrees: readFiniteNumber(value.rollDegrees, "rollDegrees"),
    timeSeconds: readFiniteNumber(value.timeSeconds, "timeSeconds"),
    yawDegrees: orientation.yawDegrees,
  };
}

function parseCinematicEffectClip(value: unknown): CinematicEffectClip {
  if (!isRecord(value)) {
    throw new Error("Effect clip must be an object.");
  }
  return {
    endTimeSeconds: readFiniteNumber(value.endTimeSeconds, "effectClip.endTimeSeconds"),
    id: readString(value.id, "effectClip.id"),
    keyframes: readArray(value.keyframes, "effectClip.keyframes").map((keyframe) => {
      const record = readRecord(keyframe, "effectKeyframe");
      return {
        id: readString(record.id, "effectKeyframe.id"),
        snapshot: parseCinematicEffectSnapshot(record.snapshot),
        timeSeconds: readFiniteNumber(record.timeSeconds, "effectKeyframe.timeSeconds"),
      };
    }),
    kind: readEnumValue(value.kind, "effectClip.kind", EFFECT_KINDS),
    startTimeSeconds: readFiniteNumber(value.startTimeSeconds, "effectClip.startTimeSeconds"),
  };
}

function parseCinematicEffectSnapshot(value: unknown): CinematicEffectSnapshot {
  const record = readRecord(value, "effectSnapshot");
  return {
    morph: readNullableSettingsRecord(record.morph, "effectSnapshot.morph"),
    sceneAId: readNullableString(record.sceneAId, "effectSnapshot.sceneAId"),
    sceneBId: readNullableString(record.sceneBId, "effectSnapshot.sceneBId"),
    splat: readNullableSettingsRecord(record.splat, "effectSnapshot.splat"),
  } as CinematicEffectSnapshot;
}

function parseVector3(value: unknown, fieldName: string): CameraVector3 {
  if (!isRecord(value)) {
    throw new Error(`${fieldName} must be an object.`);
  }

  return {
    x: readFiniteNumber(value.x, `${fieldName}.x`),
    y: readFiniteNumber(value.y, `${fieldName}.y`),
    z: readFiniteNumber(value.z, `${fieldName}.z`),
  };
}

function parseCompositionGuides(value: unknown): CameraCompositionGuides {
  if (!isRecord(value)) {
    throw new Error("composition guides must be an object.");
  }

  return {
    centerCrossEnabled: readBoolean(value.centerCrossEnabled, "centerCrossEnabled"),
    dimOutsideFrame: readBoolean(value.dimOutsideFrame, "dimOutsideFrame"),
    enabled: readBoolean(value.enabled, "enabled"),
    thirdsEnabled: readBoolean(value.thirdsEnabled, "thirdsEnabled"),
  };
}

function readEnum<TValue extends string>(
  objectValue: unknown,
  objectName: string,
  fieldName: string,
  values: readonly TValue[],
): TValue {
  return readEnumValue(readRecord(objectValue, objectName)[fieldName], fieldName, values);
}

function readEnumValue<TValue extends string>(
  value: unknown,
  fieldName: string,
  values: readonly TValue[],
): TValue {
  if (typeof value === "string" && values.includes(value as TValue)) {
    return value as TValue;
  }
  throw new Error(`${fieldName} is not supported.`);
}

function readRecord(value: unknown, fieldName: string): Record<string, unknown> {
  if (isRecord(value)) {
    return value;
  }
  throw new Error(`${fieldName} must be an object.`);
}

function readArray(value: unknown, fieldName: string): readonly unknown[] {
  if (Array.isArray(value)) {
    return value;
  }
  throw new Error(`${fieldName} must be an array.`);
}

function readString(value: unknown, fieldName: string): string {
  if (typeof value === "string") {
    return value;
  }
  throw new Error(`${fieldName} must be text.`);
}

function readNullableString(value: unknown, fieldName: string): string | null {
  if (value === null) return null;
  return readString(value, fieldName);
}

function readNullableSettingsRecord(
  value: unknown,
  fieldName: string,
): Record<string, unknown> | null {
  if (value === null) return null;
  return structuredClone(readRecord(value, fieldName));
}

function readBoolean(value: unknown, fieldName: string): boolean {
  if (typeof value === "boolean") {
    return value;
  }
  throw new Error(`${fieldName} must be true or false.`);
}

function readFiniteNumber(value: unknown, fieldName: string): number {
  if (isFiniteNumber(value)) {
    return value;
  }
  throw new Error(`${fieldName} must be a number.`);
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}
