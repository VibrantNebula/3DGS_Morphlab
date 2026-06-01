import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

const ASSET_ROOT = "public";
const blobReadWriteToken = readEnvValue("BLOB_READ_WRITE_TOKEN");
const uploadEnvironment = readUploadEnvironment();
const catalog = JSON.parse(readFileSync("public/config/scenes.json", "utf8"));

for (const scene of catalog.scenes ?? []) {
  const assetUrl = scene.assets?.morphLowResolutionUrl;
  if (typeof assetUrl !== "string" || !assetUrl.startsWith("/assets/")) {
    continue;
  }

  uploadAsset(assetUrl);
}

function uploadAsset(assetUrl) {
  const filePath = join(ASSET_ROOT, assetUrl);
  if (!existsSync(filePath)) {
    throw new Error(`Morph asset is missing: ${assetUrl}`);
  }

  const pathname = assetUrl.replace(/^\/assets\//, "");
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
  environment.VERCEL_OIDC_TOKEN = undefined;
  environment.BLOB_STORE_ID = undefined;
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
