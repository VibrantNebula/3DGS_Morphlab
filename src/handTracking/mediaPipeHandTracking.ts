import {
  MEDIAPIPE_GESTURE_RECOGNIZER_MODEL_URL,
  MEDIAPIPE_TASKS_VISION_MODULE_URL,
  MEDIAPIPE_TASKS_VISION_WASM_URL,
} from "./handTrackingDefaults";
import type {
  WebcamHandDebugState,
  WebcamHandLandmark,
  WebcamHandSample,
  WebcamHandTrackedHand,
} from "./handTrackingTypes";

const FALLBACK_LANDMARK: WebcamHandLandmark = { x: 0.5, y: 0.5, z: 0 };

interface MediaPipeCategory {
  readonly categoryName?: string;
  readonly displayName?: string;
  readonly score?: number;
}

interface MediaPipeLandmark {
  readonly x: number;
  readonly y: number;
  readonly z?: number;
}

interface MediaPipeGestureResult {
  readonly gestures?: readonly (readonly MediaPipeCategory[])[];
  readonly handedness?: readonly (readonly MediaPipeCategory[])[];
  readonly handednesses?: readonly (readonly MediaPipeCategory[])[];
  readonly landmarks?: readonly (readonly MediaPipeLandmark[])[];
}

export interface MediaPipeGestureRecognizer {
  readonly close?: () => void;
  readonly recognizeForVideo: (
    video: HTMLVideoElement,
    timestampMs: number,
  ) => MediaPipeGestureResult;
}

interface MediaPipeTasksVisionModule {
  readonly FilesetResolver: {
    readonly forVisionTasks: (wasmBaseUrl: string) => Promise<unknown>;
  };
  readonly GestureRecognizer: {
    readonly createFromOptions: (
      filesetResolver: unknown,
      options: {
        readonly baseOptions: { readonly modelAssetPath: string };
        readonly numHands: number;
        readonly runningMode: "VIDEO";
      },
    ) => Promise<MediaPipeGestureRecognizer>;
  };
}

export interface MediaPipeHandReadout {
  readonly debug: Pick<
    WebcamHandDebugState,
    "backend" | "gestureName" | "handedness" | "landmarks" | "hands"
  >;
  readonly hands: readonly WebcamHandTrackedHand[];
  readonly sample: WebcamHandSample;
}

export async function createMediaPipeGestureRecognizer(): Promise<MediaPipeGestureRecognizer> {
  const vision = (await import(
    /* @vite-ignore */ MEDIAPIPE_TASKS_VISION_MODULE_URL
  )) as unknown as MediaPipeTasksVisionModule;
  const filesetResolver = await vision.FilesetResolver.forVisionTasks(
    MEDIAPIPE_TASKS_VISION_WASM_URL,
  );

  return vision.GestureRecognizer.createFromOptions(filesetResolver, {
    baseOptions: { modelAssetPath: MEDIAPIPE_GESTURE_RECOGNIZER_MODEL_URL },
    numHands: 2,
    runningMode: "VIDEO",
  });
}

export function disposeMediaPipeGestureRecognizer(
  recognizer: MediaPipeGestureRecognizer | null,
): void {
  recognizer?.close?.();
}

export function readMediaPipeHandReadout({
  recognizer,
  video,
}: {
  readonly recognizer: MediaPipeGestureRecognizer;
  readonly video: HTMLVideoElement;
}): MediaPipeHandReadout | null {
  const result = recognizer.recognizeForVideo(video, performance.now());
  const hands =
    result.landmarks
      ?.map((rawLandmarks, index) =>
        readTrackedHand({
          handedness: result.handednesses?.[index]?.[0] ?? result.handedness?.[index]?.[0],
          rawLandmarks,
          topGesture: result.gestures?.[index]?.[0],
        }),
      )
      .filter((hand): hand is WebcamHandTrackedHand => hand !== null) ?? [];

  const primaryHand = hands[0];
  if (!primaryHand) {
    return null;
  }

  return {
    debug: {
      backend: "mediaPipe",
      gestureName: primaryHand.gestureName,
      handedness: formatHandedness(hands),
      hands,
      landmarks: primaryHand.landmarks,
    },
    hands,
    sample: {
      activePixelRatio: hands.reduce((total, hand) => total + hand.activePixelRatio, 0),
      activity: Math.max(...hands.map((hand) => hand.activity)),
      confidence: Math.max(...hands.map((hand) => hand.confidence)),
      gestureConfidence: Math.max(...hands.map((hand) => hand.gestureConfidence)),
      normalizedX: primaryHand.normalizedX,
      normalizedY: primaryHand.normalizedY,
      openness: Math.max(...hands.map((hand) => hand.openness)),
      pinchStrength: Math.max(...hands.map((hand) => hand.pinchStrength)),
    },
  };
}

function readTrackedHand({
  handedness,
  rawLandmarks,
  topGesture,
}: {
  readonly handedness: MediaPipeCategory | undefined;
  readonly rawLandmarks: readonly MediaPipeLandmark[];
  readonly topGesture: MediaPipeCategory | undefined;
}): WebcamHandTrackedHand | null {
  if (rawLandmarks.length < 21) {
    return null;
  }

  const landmarks = rawLandmarks.map((landmark) => ({
    x: clamp(landmark.x, 0, 1),
    y: clamp(landmark.y, 0, 1),
    z: landmark.z ?? 0,
  }));
  const palmCenter = readPalmCenter(landmarks);
  const gestureConfidence = clamp(topGesture?.score ?? 0.72, 0, 1);
  const openness = readHandOpenness(landmarks);
  const pinchStrength = readPinchStrength(landmarks);
  const confidence = clamp(
    gestureConfidence * 0.72 + openness * 0.18 + (1 - pinchStrength) * 0.1,
    0,
    1,
  );

  return {
    activePixelRatio: Math.max(0.01, openness * 0.04 + pinchStrength * 0.02),
    activity: clamp(openness * 0.65 + pinchStrength * 0.35, 0, 1),
    confidence,
    gestureConfidence,
    gestureName: topGesture?.categoryName ?? topGesture?.displayName ?? "Hand",
    handedness: handedness?.categoryName ?? handedness?.displayName ?? "unknown",
    landmarks,
    normalizedX: palmCenter.x,
    normalizedY: palmCenter.y,
    openness,
    pinchStrength,
  };
}

function formatHandedness(hands: readonly WebcamHandTrackedHand[]): string {
  return hands.map((hand) => hand.handedness).join(" + ");
}

function readPalmCenter(landmarks: readonly WebcamHandLandmark[]) {
  const palmIndexes = [0, 5, 9, 13, 17] as const;
  const total = palmIndexes.reduce(
    (sum, index) => ({
      x: sum.x + readLandmark(landmarks, index).x,
      y: sum.y + readLandmark(landmarks, index).y,
    }),
    { x: 0, y: 0 },
  );

  return {
    x: clamp(total.x / palmIndexes.length, 0, 1),
    y: clamp(total.y / palmIndexes.length, 0, 1),
  };
}

function readHandOpenness(landmarks: readonly WebcamHandLandmark[]): number {
  const wrist = readLandmark(landmarks, 0);
  const palmWidth = distance2d(readLandmark(landmarks, 5), readLandmark(landmarks, 17));
  const safePalmWidth = Math.max(0.035, palmWidth);
  const fingertipIndexes = [4, 8, 12, 16, 20] as const;
  const averageTipDistance =
    fingertipIndexes.reduce(
      (total, index) => total + distance3d(readLandmark(landmarks, index), wrist),
      0,
    ) / fingertipIndexes.length;

  return smoothstep(2.0, 4.25, averageTipDistance / safePalmWidth);
}

function readPinchStrength(landmarks: readonly WebcamHandLandmark[]): number {
  const distance = distance3d(readLandmark(landmarks, 4), readLandmark(landmarks, 8));
  const palmWidth = Math.max(
    0.035,
    distance2d(readLandmark(landmarks, 5), readLandmark(landmarks, 17)),
  );
  return 1 - smoothstep(0.34, 1.55, distance / palmWidth);
}

function readLandmark(landmarks: readonly WebcamHandLandmark[], index: number): WebcamHandLandmark {
  return landmarks[index] ?? FALLBACK_LANDMARK;
}

function distance2d(a: WebcamHandLandmark, b: WebcamHandLandmark): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function distance3d(a: WebcamHandLandmark, b: WebcamHandLandmark): number {
  return Math.hypot(a.x - b.x, a.y - b.y, (a.z - b.z) * 0.35);
}

function smoothstep(edge0: number, edge1: number, value: number): number {
  const t = clamp((value - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}
