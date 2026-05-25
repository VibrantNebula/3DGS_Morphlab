import type { SceneDefinition } from "../types/scene";

export interface SceneAssetSelectionSettings {
  readonly forceHighResolution: boolean;
  readonly forceLowResolution: boolean;
}

export function selectSceneAssetUrl(
  scene: SceneDefinition,
  settings: SceneAssetSelectionSettings,
): string {
  if (scene.format === "ply" || scene.sourceUrl.startsWith("blob:")) {
    return scene.sourceUrl;
  }

  if (settings.forceLowResolution) {
    return readLegacySpzUrl(scene, "lr");
  }

  if (settings.forceHighResolution) {
    return scene.assets.highResolutionUrl;
  }

  return scene.assets.lowResolutionUrl;
}

export function readSceneAssetMode(settings: SceneAssetSelectionSettings): "HR" | "LR" | "RAD" {
  if (settings.forceLowResolution) {
    return "LR";
  }

  if (settings.forceHighResolution) {
    return "HR";
  }

  return "RAD";
}

function readLegacySpzUrl(scene: SceneDefinition, quality: "hr" | "lr"): string {
  const assetDirectory = readAssetDirectory(scene.sourceUrl);
  return `${assetDirectory}/${scene.id}-${quality}.spz`;
}

function readAssetDirectory(sourceUrl: string): string {
  const radPathIndex = sourceUrl.indexOf("/rad/");
  if (radPathIndex >= 0) {
    return sourceUrl.slice(0, radPathIndex);
  }

  const lastSlashIndex = sourceUrl.lastIndexOf("/");
  return lastSlashIndex >= 0 ? sourceUrl.slice(0, lastSlashIndex) : ".";
}
