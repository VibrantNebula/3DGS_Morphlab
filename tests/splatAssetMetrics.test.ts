import { describe, expect, it } from "vitest";
import { parseRadManifestMetrics, sumKnownFileSizes } from "../src/rendering/splatAssetMetrics";

describe("splat asset metrics", () => {
  it("reads count and chunk bytes from a RAD manifest", () => {
    const bytes = new TextEncoder().encode('RAD0{"allChunkBytes":4096,"count":12345}');

    expect(parseRadManifestMetrics(bytes.buffer)).toEqual({
      fileSizeBytes: 4096 + bytes.byteLength,
      splatCount: 12345,
    });
  });

  it("falls back to manifest size when RAD metadata is malformed", () => {
    const bytes = new TextEncoder().encode("not-json");

    expect(parseRadManifestMetrics(bytes.buffer)).toEqual({
      fileSizeBytes: bytes.byteLength,
      splatCount: null,
    });
  });

  it("sums only known asset sizes", () => {
    expect(
      sumKnownFileSizes([
        { fileSizeBytes: 100, splatCount: null },
        { fileSizeBytes: null, splatCount: 10 },
        { fileSizeBytes: 250, splatCount: null },
      ]),
    ).toBe(350);
    expect(sumKnownFileSizes([{ fileSizeBytes: null, splatCount: null }])).toBeNull();
  });
});
