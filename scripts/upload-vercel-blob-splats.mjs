import { spawnSync } from "node:child_process";
import { readdirSync, statSync } from "node:fs";
import { join, relative } from "node:path";

const ASSET_ROOT = "public/assets";
const SPLAT_FILE_PATTERN = /-(?:lr|hr)\.spz$/;

for (const filePath of findSplatFiles(ASSET_ROOT)) {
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
    ],
    { stdio: "inherit" },
  );

  if (result.status !== 0) {
    process.exit(result.status ?? 1);
  }
}

function findSplatFiles(directoryPath) {
  const filePaths = [];

  for (const entryName of readdirSync(directoryPath)) {
    const entryPath = join(directoryPath, entryName);
    const stats = statSync(entryPath);

    if (stats.isDirectory()) {
      filePaths.push(...findSplatFiles(entryPath));
    } else if (SPLAT_FILE_PATTERN.test(entryName)) {
      filePaths.push(entryPath);
    }
  }

  return filePaths.sort();
}
