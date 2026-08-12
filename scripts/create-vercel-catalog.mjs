import { existsSync, readFileSync } from "node:fs";
import { readFile, writeFile } from "node:fs/promises";

const SOURCE_CATALOG_PATH = new URL("../public/config/scenes.json", import.meta.url);
const VERCEL_CATALOG_PATH = new URL("../public/config/scenes.vercel.json", import.meta.url);
const blobAssetBaseUrl = readEnvValue("VERCEL_BLOB_PUBLIC_BASE_URL")?.replace(/\/$/, "");

if (!blobAssetBaseUrl) {
  throw new Error(
    "VERCEL_BLOB_PUBLIC_BASE_URL is required to generate a hosted catalog. " +
      "Refusing to emit URLs for scene files excluded by .vercelignore.",
  );
}

try {
  const parsedAssetBaseUrl = new URL(blobAssetBaseUrl);
  if (parsedAssetBaseUrl.protocol !== "https:") {
    throw new Error("The asset host must use HTTPS.");
  }
} catch (error) {
  const detail = error instanceof Error ? error.message : String(error);
  throw new Error(`VERCEL_BLOB_PUBLIC_BASE_URL must be a valid HTTPS URL: ${detail}`);
}

const catalog = JSON.parse(await readFile(SOURCE_CATALOG_PATH, "utf8"));

const vercelCatalog = {
  scenes: catalog.scenes.map((scene) => {
    const morphLowResolutionUrl = readDeployedAssetUrl(
      scene.assets.morphLowResolutionUrl ?? readMorphLowResolutionUrl(scene),
    );
    const assets = {
      ...scene.assets,
      // Public Vercel builds keep active rendering on single-file SPZ assets.
      // RAD remains local/dev-only until every manifest and chunk is uploaded atomically.
      highResolutionUrl: morphLowResolutionUrl,
      lowResolutionUrl: morphLowResolutionUrl,
      morphLowResolutionUrl,
    };

    return {
      ...scene,
      format: "spz",
      lod: false,
      paged: false,
      sourceUrl: assets.lowResolutionUrl,
      assets,
    };
  }),
};

await writeFile(VERCEL_CATALOG_PATH, `${JSON.stringify(vercelCatalog, null, 2)}\n`);

function readDeployedAssetUrl(localUrl) {
  return `${blobAssetBaseUrl}${localUrl.replace(/^\/assets/, "")}`;
}

function readMorphLowResolutionUrl(scene) {
  const sourceUrl = scene.sourceUrl;
  if (typeof sourceUrl !== "string" || !sourceUrl.includes("/rad/")) {
    return scene.assets.lowResolutionUrl;
  }

  return `${sourceUrl.slice(0, sourceUrl.lastIndexOf("/rad/"))}/${scene.id}-lr.spz`;
}

function readEnvValue(name) {
  if (process.env[name]) {
    return process.env[name];
  }

  for (const envFileName of [".env.local", ".env"]) {
    const envFileUrl = new URL(`../${envFileName}`, import.meta.url);
    if (!existsSync(envFileUrl)) {
      continue;
    }

    const value = readEnvFileValue(envFileUrl, name);
    if (value) {
      return value;
    }
  }

  return undefined;
}

function readEnvFileValue(envFileUrl, name) {
  const lines = awaitableReadFile(envFileUrl).split(/\r?\n/);
  for (const line of lines) {
    const trimmedLine = line.trim();
    if (!trimmedLine || trimmedLine.startsWith("#")) {
      continue;
    }

    const separatorIndex = trimmedLine.indexOf("=");
    if (separatorIndex < 0 || trimmedLine.slice(0, separatorIndex) !== name) {
      continue;
    }

    return trimmedLine.slice(separatorIndex + 1).replace(/^["']|["']$/g, "");
  }

  return undefined;
}

function awaitableReadFile(fileUrl) {
  return existsSync(fileUrl) ? readFileSync(fileUrl, "utf8") : "";
}
