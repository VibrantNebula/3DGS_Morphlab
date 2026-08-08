import type { SplatMesh } from "@sparkjsdev/spark";

export interface SplatAssetMetrics {
  readonly fileSizeBytes: number | null;
  readonly splatCount: number | null;
}

export async function readSplatAssetMetrics(sourceUrl: string): Promise<SplatAssetMetrics> {
  if (sourceUrl.endsWith(".rad")) {
    const response = await fetch(sourceUrl).catch(() => null);
    if (response?.ok) {
      const bytes = await response.arrayBuffer().catch(() => null);
      if (bytes) {
        return parseRadManifestMetrics(bytes);
      }
    }
  }

  return {
    fileSizeBytes: await readRemoteFileSize(sourceUrl),
    splatCount: null,
  };
}

export function parseRadManifestMetrics(bytes: ArrayBuffer): SplatAssetMetrics {
  const text = new TextDecoder().decode(bytes);
  const jsonStart = text.indexOf("{");
  const jsonEnd = text.lastIndexOf("}");
  if (jsonStart < 0 || jsonEnd <= jsonStart) {
    return { fileSizeBytes: bytes.byteLength, splatCount: null };
  }

  try {
    const manifest = JSON.parse(text.slice(jsonStart, jsonEnd + 1)) as unknown;
    const chunkBytes = readNestedNumber(manifest, ["allChunkBytes"]);
    return {
      fileSizeBytes: chunkBytes === null ? bytes.byteLength : chunkBytes + bytes.byteLength,
      splatCount: readNestedNumber(manifest, ["count"]),
    };
  } catch {
    return { fileSizeBytes: bytes.byteLength, splatCount: null };
  }
}

export async function readRemoteFileSize(sourceUrl: string): Promise<number | null> {
  const response = await fetch(sourceUrl, { method: "HEAD" }).catch(() => null);
  if (!response?.ok) {
    return null;
  }

  const fileSizeBytes = Number(response.headers.get("content-length"));
  return Number.isFinite(fileSizeBytes) && fileSizeBytes > 0 ? fileSizeBytes : null;
}

export function readSplatCount(mesh: SplatMesh | null): number | null {
  if (!mesh) {
    return null;
  }

  const candidates = [
    readNestedNumber(mesh, ["splats", "lodSplats", "numSplats"]),
    readNestedNumber(mesh, ["splats", "numSplats"]),
    readNestedNumber(mesh, ["packedSplats", "numSplats"]),
    readNestedNumber(mesh, ["extSplats", "numSplats"]),
  ];

  return candidates.find((value) => value !== null && value > 0) ?? null;
}

export function readAssetFileName(sourceUrl: string): string {
  return sourceUrl.split("/").pop() ?? sourceUrl;
}

export function sumKnownFileSizes(metrics: readonly SplatAssetMetrics[]): number | null {
  const knownSizes = metrics.flatMap(({ fileSizeBytes }) =>
    fileSizeBytes === null ? [] : [fileSizeBytes],
  );
  return knownSizes.length > 0 ? knownSizes.reduce((total, size) => total + size, 0) : null;
}

function readNestedNumber(value: unknown, path: readonly string[]): number | null {
  let cursor = value;
  for (const key of path) {
    if (!isRecord(cursor)) {
      return null;
    }
    cursor = cursor[key];
  }

  return typeof cursor === "number" && Number.isFinite(cursor) ? cursor : null;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}
