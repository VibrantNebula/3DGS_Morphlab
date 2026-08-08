const DEFAULT_CAPACITY = 8192;

export class RollingFrameStats {
  private count = 0;
  private durationTotalMs = 0;
  private readonly durationsMs: Float64Array;
  private readonly sampleTimesMs: Float64Array;
  private writeIndex = 0;

  public averageFps = 0;
  public liveFps = 0;

  public constructor(
    private readonly windowMs: number,
    capacity = DEFAULT_CAPACITY,
  ) {
    if (!Number.isFinite(windowMs) || windowMs <= 0) {
      throw new RangeError("FPS window must be a positive number.");
    }
    if (!Number.isInteger(capacity) || capacity <= 0) {
      throw new RangeError("FPS sample capacity must be a positive integer.");
    }

    this.durationsMs = new Float64Array(capacity);
    this.sampleTimesMs = new Float64Array(capacity);
  }

  public record(nowMs: number, deltaSeconds: number): void {
    if (!Number.isFinite(nowMs) || !Number.isFinite(deltaSeconds) || deltaSeconds <= 0) {
      return;
    }

    const durationMs = deltaSeconds * 1000;
    this.evictExpired(nowMs);
    if (this.count === this.durationsMs.length) {
      this.evictOldest();
    }

    this.sampleTimesMs[this.writeIndex] = nowMs;
    this.durationsMs[this.writeIndex] = durationMs;
    this.writeIndex = (this.writeIndex + 1) % this.durationsMs.length;
    this.count += 1;
    this.durationTotalMs += durationMs;

    this.liveFps = 1000 / durationMs;
    this.averageFps = this.durationTotalMs > 0 ? (this.count * 1000) / this.durationTotalMs : 0;
  }

  private evictExpired(nowMs: number): void {
    while (this.count > 0) {
      const oldestIndex = this.readOldestIndex();
      if (nowMs - (this.sampleTimesMs[oldestIndex] ?? 0) <= this.windowMs) {
        return;
      }
      this.evictOldest();
    }
  }

  private evictOldest(): void {
    const oldestIndex = this.readOldestIndex();
    this.durationTotalMs -= this.durationsMs[oldestIndex] ?? 0;
    this.count -= 1;
  }

  private readOldestIndex(): number {
    return (this.writeIndex - this.count + this.durationsMs.length) % this.durationsMs.length;
  }
}
