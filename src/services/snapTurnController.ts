export interface SnapTurnControllerOptions {
  readonly turnAngleRadians: number;
  readonly activationThreshold: number;
  readonly releaseThreshold: number;
}

export class SnapTurnController {
  private turnLatched = false;

  public constructor(private readonly options: SnapTurnControllerOptions) {
    if (options.releaseThreshold >= options.activationThreshold) {
      throw new Error("Snap turn release threshold must be lower than activation threshold.");
    }
  }

  public consumeThumbstickAxis(horizontalAxis: number): number | null {
    const absoluteAxis = Math.abs(horizontalAxis);
    if (absoluteAxis <= this.options.releaseThreshold) {
      this.turnLatched = false;
      return null;
    }

    if (this.turnLatched || absoluteAxis < this.options.activationThreshold) {
      return null;
    }

    this.turnLatched = true;
    return horizontalAxis > 0 ? -this.options.turnAngleRadians : this.options.turnAngleRadians;
  }
}
