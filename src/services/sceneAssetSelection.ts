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
    return scene.assets.lowResolutionUrl;
  }

  if (settings.forceHighResolution) {
    return scene.assets.highResolutionUrl;
  }

  return scene.assets.lowResolutionUrl;
}

export function selectMorphSceneAssetUrl(scene: SceneDefinition): string {
  if (scene.format === "ply" || scene.sourceUrl.startsWith("blob:")) {
    return scene.sourceUrl;
  }

  const lowResolutionUrl = scene.assets.lowResolutionUrl;
  if (!lowResolutionUrl.endsWith(".rad")) {
    return lowResolutionUrl;
  }

  const sceneDirectory = lowResolutionUrl.includes("/rad/")
    ? lowResolutionUrl.slice(0, lowResolutionUrl.lastIndexOf("/rad/"))
    : lowResolutionUrl.slice(0, lowResolutionUrl.lastIndexOf("/"));
  return `${sceneDirectory}/${scene.id}-lr.spz`;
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
