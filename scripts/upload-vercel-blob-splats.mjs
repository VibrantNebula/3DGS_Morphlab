import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative } from "node:path";

const ASSET_ROOT = "public/assets";
const uploadEnvironment = readUploadEnvironment();
const blobReadWriteToken = readEnvValue("BLOB_READ_WRITE_TOKEN");

for (const filePath of findCatalogAssetFiles()) {
  const pathname = relative(ASSET_ROOT, filePath);
  console.log(`Uploading ${pathname}`);

  const result = spawnSync(
    "npx",
    [
      "vercel",
      "blob",
      "put",
      filePath,
      "--access",
      "public",
      "--allow-overwrite",
      "true",
      "--cache-control-max-age",
      "31536000",
      "--content-type",
      "application/octet-stream",
      "--pathname",
      pathname,
      ...(blobReadWriteToken ? ["--rw-token", blobReadWriteToken] : []),
    ],
    { env: uploadEnvironment, stdio: "inherit" },
  );

  if (result.status !== 0) {
    process.exit(result.status ?? 1);
  }
}

function readUploadEnvironment() {
  const environment = { ...process.env };
  const hasOidcToken = Boolean(environment.VERCEL_OIDC_TOKEN);
  const hasBlobStoreId = Boolean(environment.BLOB_STORE_ID);

  if (hasOidcToken !== hasBlobStoreId) {
    environment.VERCEL_OIDC_TOKEN = undefined;
    environment.BLOB_STORE_ID = undefined;
  }

  return environment;
}

function readEnvValue(name) {
  if (process.env[name]) {
    return process.env[name];
  }

  for (const envFileName of [".env.local", ".env"]) {
    if (!existsSync(envFileName)) {
      continue;
    }

    for (const line of readFileSync(envFileName, "utf8").split(/\r?\n/)) {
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
  }

  return undefined;
}

function findCatalogAssetFiles() {
  const catalog = JSON.parse(readFileSync("public/config/scenes.json", "utf8"));
  const filePaths = new Set();

  for (const scene of catalog.scenes ?? []) {
    for (const assetUrl of readSceneAssetUrls(scene)) {
      addLocalAsset(filePaths, assetUrl);
    }
  }

  return [...filePaths].sort();
}

function readSceneAssetUrls(scene) {
  return [
    scene.sourceUrl,
    scene.assets?.highResolutionUrl,
    scene.assets?.lowResolutionUrl,
    scene.assets?.morphLowResolutionUrl,
  ].filter((value) => typeof value === "string" && value.startsWith("/assets/"));
}

function addLocalAsset(filePaths, assetUrl) {
  const filePath = join("public", assetUrl);
  if (!existsSync(filePath) || !statSync(filePath).isFile()) {
    throw new Error(`Catalog asset is missing: ${assetUrl}`);
  }

  filePaths.add(filePath);

  if (filePath.endsWith(".rad")) {
    const directoryPath = filePath.slice(0, filePath.lastIndexOf("/"));
    const chunkPrefix = filePath.slice(filePath.lastIndexOf("/") + 1, -".rad".length);
    for (const entryName of readdirSync(directoryPath)) {
      const entryPath = join(directoryPath, entryName);
      if (
        entryName.startsWith(`${chunkPrefix}-`) &&
        entryName.endsWith(".radc") &&
        statSync(entryPath).isFile()
      ) {
        filePaths.add(entryPath);
      }
    }
  }
}
