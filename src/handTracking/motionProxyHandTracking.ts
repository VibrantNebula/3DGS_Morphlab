import { type WebcamHandFrame, readWebcamHandSample } from "./handTrackingMath";

export interface MotionProxyHandReadout {
  readonly debug: {
    readonly backend: "motionProxy";
    readonly gestureName: string;
    readonly handedness: "motion";
    readonly hands: readonly [];
    readonly landmarks: readonly [];
  };
  readonly frame: WebcamHandFrame;
  readonly sample: ReturnType<typeof readWebcamHandSample>;
}

export function readMotionProxyHandReadout({
  canvas,
  context,
  previousFrame,
  sensitivity,
  video,
}: {
  readonly canvas: HTMLCanvasElement;
  readonly context: CanvasRenderingContext2D;
  readonly previousFrame: WebcamHandFrame | null;
  readonly sensitivity: number;
  readonly video: HTMLVideoElement;
}): MotionProxyHandReadout {
  context.drawImage(video, 0, 0, canvas.width, canvas.height);
  const image = context.getImageData(0, 0, canvas.width, canvas.height);
  const frame = {
    data: new Uint8ClampedArray(image.data),
    height: canvas.height,
    width: canvas.width,
  };
  const sample = readWebcamHandSample({
    current: frame,
    previous: previousFrame,
    sensitivity,
  });

  return {
    debug: {
      backend: "motionProxy",
      gestureName: sample.confidence > 0.08 ? "Motion Proxy" : "No Hand",
      handedness: "motion",
      hands: [],
      landmarks: [],
    },
    frame,
    sample,
  };
}
