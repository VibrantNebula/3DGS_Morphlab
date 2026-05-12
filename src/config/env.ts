export interface AppEnvironment {
  readonly appName: string;
  readonly appVersion: string;
  readonly defaultSceneId: string | null;
  readonly sceneCatalogUrl: string;
}

const FALLBACK_APP_NAME = "Morph Lab";
const FALLBACK_APP_VERSION = "0.1.0";
const FALLBACK_SCENE_CATALOG_URL = "/config/scenes.json";

export function readAppEnvironment(env: ImportMetaEnv): AppEnvironment {
  return {
    appName: env.VITE_APP_NAME?.trim() || FALLBACK_APP_NAME,
    appVersion: env.VITE_APP_VERSION?.trim() || FALLBACK_APP_VERSION,
    defaultSceneId: env.VITE_DEFAULT_SCENE_ID?.trim() || null,
    sceneCatalogUrl: env.VITE_SCENE_CATALOG_URL?.trim() || FALLBACK_SCENE_CATALOG_URL,
  };
}
