export interface AppEnvironment {
  readonly appName: string;
  readonly appVersion: string;
  readonly defaultSceneId: string | null;
  readonly hmdTestItems: readonly string[];
  readonly sceneCatalogUrl: string;
}

const FALLBACK_APP_NAME = "Morph Lab";
const FALLBACK_APP_VERSION = "0.3.0";
const FALLBACK_SCENE_CATALOG_URL = "/config/scenes.json";
const FALLBACK_HMD_TEST_ITEMS = [
  "Press left Y to open and dismiss the XR menu.",
  "Point at the Scene row and press trigger to confirm the menu is interactive.",
  "Verify snap turn and continuous scene-scale controls still work with the menu hidden.",
] as const;

export function readAppEnvironment(env: ImportMetaEnv): AppEnvironment {
  return {
    appName: env.VITE_APP_NAME?.trim() || FALLBACK_APP_NAME,
    appVersion: env.VITE_APP_VERSION?.trim() || FALLBACK_APP_VERSION,
    defaultSceneId: env.VITE_DEFAULT_SCENE_ID?.trim() || null,
    hmdTestItems: parseHmdTestItems(env.VITE_HMD_TEST_ITEMS),
    sceneCatalogUrl: env.VITE_SCENE_CATALOG_URL?.trim() || FALLBACK_SCENE_CATALOG_URL,
  };
}

function parseHmdTestItems(rawValue: string | undefined): readonly string[] {
  const items = rawValue
    ?.split("|")
    .map((item) => item.trim())
    .filter(Boolean);

  return items && items.length > 0 ? items : FALLBACK_HMD_TEST_ITEMS;
}
