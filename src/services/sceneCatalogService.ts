import type {
  QuaternionTuple,
  SceneAssetSources,
  SceneCatalog,
  SceneDefinition,
  SceneTransform,
  Vector3Tuple,
} from "../types/scene";

const SUPPORTED_FORMATS = new Set(["ply", "spz", "splat", "ksplat", "sog", "zip", "rad"]);

export class SceneCatalogError extends Error {
  public constructor(message: string) {
    super(message);
    this.name = "SceneCatalogError";
  }
}

export class SceneCatalogService {
  public async load(catalogUrl: string): Promise<SceneCatalog> {
    const response = await fetch(catalogUrl);
    if (!response.ok) {
      throw new SceneCatalogError(`Scene catalog request failed with status ${response.status}.`);
    }

    const payload: unknown = await response.json();
    return parseSceneCatalog(payload);
  }
}

export function parseSceneCatalog(payload: unknown): SceneCatalog {
  if (!isRecord(payload) || !Array.isArray(payload.scenes)) {
    throw new SceneCatalogError("Scene catalog must contain a scenes array.");
  }

  const scenes = payload.scenes.map((scene, index) => parseScene(scene, index));
  if (scenes.length === 0) {
    throw new SceneCatalogError("Scene catalog must include at least one scene.");
  }

  const uniqueSceneIds = new Set<string>();
  for (const scene of scenes) {
    if (uniqueSceneIds.has(scene.id)) {
      throw new SceneCatalogError(`Duplicate scene id "${scene.id}".`);
    }
    uniqueSceneIds.add(scene.id);
  }

  return { scenes };
}

function parseScene(payload: unknown, index: number): SceneDefinition {
  if (!isRecord(payload)) {
    throw new SceneCatalogError(`Scene at index ${index} must be an object.`);
  }

  const format = readString(payload.format, `scenes[${index}].format`);
  if (!SUPPORTED_FORMATS.has(format)) {
    throw new SceneCatalogError(`Unsupported splat format "${format}".`);
  }

  const sourceUrl = readString(payload.sourceUrl, `scenes[${index}].sourceUrl`);

  return {
    id: readString(payload.id, `scenes[${index}].id`),
    label: readString(payload.label, `scenes[${index}].label`),
    sourceUrl,
    format: format as SceneDefinition["format"],
    paged: readBoolean(payload.paged, `scenes[${index}].paged`),
    lod: readBoolean(payload.lod, `scenes[${index}].lod`),
    backgroundColor: readString(payload.backgroundColor, `scenes[${index}].backgroundColor`),
    transform: parseTransform(payload.transform, index),
    camera: parseCamera(payload.camera, index),
    assets: parseAssetSources(payload.assets, index, sourceUrl),
  };
}

function parseAssetSources(payload: unknown, index: number, sourceUrl: string): SceneAssetSources {
  if (payload !== undefined && !isRecord(payload)) {
    throw new SceneCatalogError(`scenes[${index}].assets must be an object when provided.`);
  }

  const assets = isRecord(payload) ? payload : {};

  const morphLowResolutionUrl = readOptionalString(
    assets.morphLowResolutionUrl,
    `scenes[${index}].assets.morphLowResolutionUrl`,
  );

  return {
    colliderUrl:
      readOptionalString(assets.colliderUrl, `scenes[${index}].assets.colliderUrl`) ?? "",
    highResolutionUrl:
      readOptionalString(assets.highResolutionUrl, `scenes[${index}].assets.highResolutionUrl`) ??
      sourceUrl,
    lowResolutionUrl:
      readOptionalString(assets.lowResolutionUrl, `scenes[${index}].assets.lowResolutionUrl`) ??
      sourceUrl,
    ...(morphLowResolutionUrl ? { morphLowResolutionUrl } : {}),
    panoUrl: readOptionalString(assets.panoUrl, `scenes[${index}].assets.panoUrl`) ?? "",
    promptUrl: readOptionalString(assets.promptUrl, `scenes[${index}].assets.promptUrl`) ?? "",
    sourcePageUrl:
      readOptionalString(assets.sourcePageUrl, `scenes[${index}].assets.sourcePageUrl`) ?? "",
  };
}

function parseTransform(payload: unknown, index: number): SceneTransform {
  if (!isRecord(payload)) {
    throw new SceneCatalogError(`scenes[${index}].transform must be an object.`);
  }

  return {
    position: readVector3(payload.position, `scenes[${index}].transform.position`),
    rotationQuaternion: readQuaternion(
      payload.rotationQuaternion,
      `scenes[${index}].transform.rotationQuaternion`,
    ),
    uniformScale: readFiniteNumber(payload.uniformScale, `scenes[${index}].transform.uniformScale`),
  };
}

function parseCamera(payload: unknown, index: number) {
  if (!isRecord(payload)) {
    throw new SceneCatalogError(`scenes[${index}].camera must be an object.`);
  }

  return {
    position: readVector3(payload.position, `scenes[${index}].camera.position`),
    rotationQuaternion: readQuaternion(
      payload.rotationQuaternion,
      `scenes[${index}].camera.rotationQuaternion`,
    ),
  };
}

function readVector3(value: unknown, path: string): Vector3Tuple {
  if (!Array.isArray(value) || value.length !== 3) {
    throw new SceneCatalogError(`${path} must be a numeric tuple of length 3.`);
  }

  return [
    readFiniteNumber(value[0], `${path}[0]`),
    readFiniteNumber(value[1], `${path}[1]`),
    readFiniteNumber(value[2], `${path}[2]`),
  ];
}

function readQuaternion(value: unknown, path: string): QuaternionTuple {
  if (!Array.isArray(value) || value.length !== 4) {
    throw new SceneCatalogError(`${path} must be a numeric tuple of length 4.`);
  }

  return [
    readFiniteNumber(value[0], `${path}[0]`),
    readFiniteNumber(value[1], `${path}[1]`),
    readFiniteNumber(value[2], `${path}[2]`),
    readFiniteNumber(value[3], `${path}[3]`),
  ];
}

function readString(value: unknown, path: string): string {
  if (typeof value !== "string" || value.trim().length === 0) {
    throw new SceneCatalogError(`${path} must be a non-empty string.`);
  }
  return value.trim();
}

function readOptionalString(value: unknown, path: string): string | undefined {
  if (value === undefined) {
    return undefined;
  }

  return readString(value, path);
}

function readBoolean(value: unknown, path: string): boolean {
  if (typeof value !== "boolean") {
    throw new SceneCatalogError(`${path} must be a boolean.`);
  }
  return value;
}

function readFiniteNumber(value: unknown, path: string): number {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    throw new SceneCatalogError(`${path} must be a finite number.`);
  }
  return value;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}
