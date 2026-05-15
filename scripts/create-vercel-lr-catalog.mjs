import { readFile, writeFile } from "node:fs/promises";

const SOURCE_CATALOG_PATH = new URL("../public/config/scenes.json", import.meta.url);
const VERCEL_CATALOG_PATH = new URL("../public/config/scenes.vercel-lr.json", import.meta.url);

const catalog = JSON.parse(await readFile(SOURCE_CATALOG_PATH, "utf8"));

const vercelCatalog = {
  scenes: catalog.scenes.map((scene) => {
    const lowResolutionUrl = scene.assets.lowResolutionUrl;

    return {
      ...scene,
      sourceUrl: lowResolutionUrl,
      assets: {
        ...scene.assets,
        highResolutionUrl: lowResolutionUrl,
        lowResolutionUrl,
      },
    };
  }),
};

await writeFile(VERCEL_CATALOG_PATH, `${JSON.stringify(vercelCatalog, null, 2)}\n`);
