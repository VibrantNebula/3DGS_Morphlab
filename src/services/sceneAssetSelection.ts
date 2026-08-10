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
    return scene.assets.morphLowResolutionUrl ?? scene.assets.lowResolutionUrl;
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

  return scene.assets.morphLowResolutionUrl ?? scene.assets.lowResolutionUrl;
}

export function readSceneAssetMode(
  scene: SceneDefinition,
  settings: SceneAssetSelectionSettings,
): "HR" | "LR" | "PLY" | "RAD" {
  const selectedUrl = selectSceneAssetUrl(scene, settings);
  if (selectedUrl.startsWith("blob:") || selectedUrl.toLowerCase().endsWith(".ply")) {
    return "PLY";
  }
  if (selectedUrl.toLowerCase().endsWith(".rad")) {
    return "RAD";
  }
  return selectedUrl === scene.assets.highResolutionUrl ? "HR" : "LR";
}
