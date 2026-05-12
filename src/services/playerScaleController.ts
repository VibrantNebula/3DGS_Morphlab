export interface PlayerScaleControllerOptions {
  readonly scaleRatePerSecond: number;
  readonly minScale: number;
  readonly maxScale: number;
  readonly deadzone: number;
}

export class PlayerScaleController {
  public constructor(private readonly options: PlayerScaleControllerOptions) {
    if (options.scaleRatePerSecond <= 0) {
      throw new Error("Player scale rate must be greater than 0.");
    }
    if (options.minScale <= 0 || options.maxScale <= options.minScale) {
      throw new Error("Player scale bounds must define a positive increasing range.");
    }
    if (options.deadzone < 0 || options.deadzone >= 1) {
      throw new Error("Player scale deadzone must be within [0, 1).");
    }
  }

  public updateScale(
    verticalAxis: number,
    currentScale: number,
    deltaSeconds: number,
  ): number | null {
    if (deltaSeconds <= 0) {
      return null;
    }

    const activeAxis = applyDeadzone(verticalAxis, this.options.deadzone);
    if (activeAxis === 0) {
      return null;
    }

    const direction = activeAxis < 0 ? 1 : -1;
    const intensity = Math.abs(activeAxis);
    const exponentialScale = Math.exp(
      direction * intensity * this.options.scaleRatePerSecond * deltaSeconds,
    );
    const nextScale = clamp(
      currentScale * exponentialScale,
      this.options.minScale,
      this.options.maxScale,
    );

    return nextScale === currentScale ? null : nextScale;
  }
}

function applyDeadzone(value: number, deadzone: number): number {
  const absoluteValue = Math.abs(value);
  if (absoluteValue <= deadzone) {
    return 0;
  }

  const normalizedMagnitude = (absoluteValue - deadzone) / (1 - deadzone);
  return Math.sign(value) * normalizedMagnitude;
}

function clamp(value: number, minimum: number, maximum: number): number {
  return Math.min(Math.max(value, minimum), maximum);
}
