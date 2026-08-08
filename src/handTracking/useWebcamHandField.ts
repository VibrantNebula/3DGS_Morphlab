import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  DEFAULT_WEBCAM_HAND_FIELD_SETTINGS,
  WEBCAM_HAND_SAMPLE_HEIGHT,
  WEBCAM_HAND_SAMPLE_INTERVAL_MS,
  WEBCAM_HAND_SAMPLE_WIDTH,
} from "./handTrackingDefaults";
import {
  type WebcamHandFrame,
  clampWebcamHandFieldSettings,
  mapSampleToFieldCenter,
  smoothWebcamHandSample,
} from "./handTrackingMath";
import type {
  WebcamHandDebugState,
  WebcamHandFieldSettings,
  WebcamHandFieldState,
  WebcamHandSample,
  WebcamHandTrackerBackend,
  WebcamHandTrackerStatus,
} from "./handTrackingTypes";
import {
  type MediaPipeGestureRecognizer,
  createMediaPipeGestureRecognizer,
  disposeMediaPipeGestureRecognizer,
  readMediaPipeHandReadout,
} from "./mediaPipeHandTracking";
import { readMotionProxyHandReadout } from "./motionProxyHandTracking";

const EMPTY_WEBCAM_HAND_SAMPLE: WebcamHandSample = {
  activePixelRatio: 0,
  activity: 0,
  confidence: 0,
  gestureConfidence: 0,
  normalizedX: 0.5,
  normalizedY: 0.5,
  openness: 0,
  pinchStrength: 0,
};

const EMPTY_WEBCAM_HAND_DEBUG: WebcamHandDebugState = {
  ...EMPTY_WEBCAM_HAND_SAMPLE,
  backend: "motionProxy",
  gestureName: "none",
  handedness: "unknown",
  hands: [],
  landmarks: [],
  sampleHeight: WEBCAM_HAND_SAMPLE_HEIGHT,
  sampleWidth: WEBCAM_HAND_SAMPLE_WIDTH,
};

export function useWebcamHandField(): WebcamHandFieldState {
  const [settings, setSettings] = useState(DEFAULT_WEBCAM_HAND_FIELD_SETTINGS);
  const [status, setStatus] = useState<WebcamHandTrackerStatus>("idle");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [previewStream, setPreviewStream] = useState<MediaStream | null>(null);
  const [debug, setDebug] = useState<WebcamHandDebugState>(EMPTY_WEBCAM_HAND_DEBUG);
  const activeBackendRef = useRef<WebcamHandTrackerBackend>("motionProxy");
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const previousFrameRef = useRef<WebcamHandFrame | null>(null);
  const rafRef = useRef<number | null>(null);
  const recognizerRef = useRef<MediaPipeGestureRecognizer | null>(null);
  const secondarySampleRef = useRef<WebcamHandSample>(EMPTY_WEBCAM_HAND_SAMPLE);
  const sampleRef = useRef<WebcamHandSample>(EMPTY_WEBCAM_HAND_SAMPLE);
  const settingsRef = useRef(settings);
  const streamRef = useRef<MediaStream | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const lastSampleMsRef = useRef(0);

  const commitSettings = useCallback((nextSettings: WebcamHandFieldSettings) => {
    const safeSettings = clampWebcamHandFieldSettings(nextSettings);
    settingsRef.current = safeSettings;
    setSettings(safeSettings);
  }, []);

  const setSetting = useCallback(
    <Field extends keyof WebcamHandFieldSettings>(
      field: Field,
      value: WebcamHandFieldSettings[Field],
    ) => {
      commitSettings({ ...settingsRef.current, [field]: value });
    },
    [commitSettings],
  );

  const stop = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    for (const track of streamRef.current?.getTracks() ?? []) {
      track.stop();
    }
    disposeMediaPipeGestureRecognizer(recognizerRef.current);
    recognizerRef.current = null;
    activeBackendRef.current = "motionProxy";
    streamRef.current = null;
    setPreviewStream(null);
    videoRef.current = null;
    previousFrameRef.current = null;
    secondarySampleRef.current = EMPTY_WEBCAM_HAND_SAMPLE;
    sampleRef.current = EMPTY_WEBCAM_HAND_SAMPLE;
    setDebug({ ...EMPTY_WEBCAM_HAND_DEBUG, backend: settingsRef.current.backend });
    commitSettings({
      ...settingsRef.current,
      confidence: 0,
      enabled: false,
      openness: 0,
      pinchStrength: 0,
      secondaryConfidence: 0,
      secondaryOpenness: 0,
      secondaryPinchStrength: 0,
    });
    setStatus("idle");
  }, [commitSettings]);

  const sampleLoop = useCallback(() => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d", { willReadFrequently: true });
    const nowMs = performance.now();

    if (video && nowMs - lastSampleMsRef.current >= WEBCAM_HAND_SAMPLE_INTERVAL_MS) {
      lastSampleMsRef.current = nowMs;
      const hasMediaPipeRecognizer = recognizerRef.current !== null;
      const mediaPipeReadout = readMediaPipeReadoutSafely({
        recognizer: recognizerRef.current,
        video,
      });
      const fallbackReadout =
        !mediaPipeReadout && !hasMediaPipeRecognizer && canvas && context
          ? readMotionProxyHandReadout({
              canvas,
              context,
              previousFrame: previousFrameRef.current,
              sensitivity: settingsRef.current.sensitivity,
              video,
            })
          : null;
      const primaryNextSample =
        mediaPipeReadout?.hands[0] ?? fallbackReadout?.sample ?? EMPTY_WEBCAM_HAND_SAMPLE;
      const secondaryNextSample = mediaPipeReadout?.hands[1] ?? EMPTY_WEBCAM_HAND_SAMPLE;
      const smoothedSample = smoothWebcamHandSample({
        current: sampleRef.current,
        next: primaryNextSample,
        smoothing: settingsRef.current.smoothing,
      });
      const smoothedSecondarySample = smoothWebcamHandSample({
        current: secondarySampleRef.current,
        next: secondaryNextSample,
        smoothing: settingsRef.current.smoothing,
      });
      const center = mapSampleToFieldCenter({
        sample: smoothedSample,
        settings: settingsRef.current,
      });
      const secondaryCenter = mapSampleToFieldCenter({
        sample: smoothedSecondarySample,
        settings: settingsRef.current,
      });

      sampleRef.current = smoothedSample;
      secondarySampleRef.current = smoothedSecondarySample;
      previousFrameRef.current = fallbackReadout?.frame ?? previousFrameRef.current;
      setDebug({
        ...smoothedSample,
        backend:
          mediaPipeReadout?.debug.backend ??
          fallbackReadout?.debug.backend ??
          activeBackendRef.current,
        gestureName:
          mediaPipeReadout?.debug.gestureName ?? fallbackReadout?.debug.gestureName ?? "No Hand",
        handedness:
          mediaPipeReadout?.debug.handedness ?? fallbackReadout?.debug.handedness ?? "unknown",
        hands: mediaPipeReadout?.debug.hands ?? fallbackReadout?.debug.hands ?? [],
        landmarks: mediaPipeReadout?.debug.landmarks ?? fallbackReadout?.debug.landmarks ?? [],
        sampleHeight: canvas?.height ?? WEBCAM_HAND_SAMPLE_HEIGHT,
        sampleWidth: canvas?.width ?? WEBCAM_HAND_SAMPLE_WIDTH,
      });
      commitSettings({
        ...settingsRef.current,
        ...center,
        confidence: smoothedSample.confidence,
        openness: smoothedSample.openness,
        pinchStrength: smoothedSample.pinchStrength,
        secondaryCenterX: secondaryCenter.centerX,
        secondaryCenterY: secondaryCenter.centerY,
        secondaryCenterZ: secondaryCenter.centerZ,
        secondaryConfidence: smoothedSecondarySample.confidence,
        secondaryOpenness: smoothedSecondarySample.openness,
        secondaryPinchStrength: smoothedSecondarySample.pinchStrength,
      });
    }

    rafRef.current = requestAnimationFrame(sampleLoop);
  }, [commitSettings]);

  const start = useCallback(async () => {
    if (!navigator.mediaDevices?.getUserMedia) {
      setStatus("unsupported");
      setErrorMessage("Webcam capture is not available in this browser.");
      return;
    }

    setStatus("requesting");
    setErrorMessage(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: {
          facingMode: "user",
          height: { ideal: 480 },
          width: { ideal: 640 },
        },
      });
      const video = document.createElement("video");
      video.autoplay = true;
      video.muted = true;
      video.playsInline = true;
      video.srcObject = stream;
      await video.play();

      const canvas = document.createElement("canvas");
      canvas.width = WEBCAM_HAND_SAMPLE_WIDTH;
      canvas.height = WEBCAM_HAND_SAMPLE_HEIGHT;
      streamRef.current = stream;
      setPreviewStream(stream);
      videoRef.current = video;
      canvasRef.current = canvas;
      previousFrameRef.current = null;
      lastSampleMsRef.current = 0;
      let backend = settingsRef.current.backend;

      if (backend === "mediaPipe") {
        setStatus("loading-model");
        try {
          recognizerRef.current = await createMediaPipeGestureRecognizer();
          activeBackendRef.current = "mediaPipe";
        } catch (error: unknown) {
          recognizerRef.current = null;
          backend = "motionProxy";
          activeBackendRef.current = "motionProxy";
          setErrorMessage(
            `MediaPipe hand model unavailable; using motion proxy. ${readErrorMessage(error)}`,
          );
        }
      } else {
        activeBackendRef.current = "motionProxy";
      }

      commitSettings({ ...settingsRef.current, enabled: true });
      setDebug({ ...EMPTY_WEBCAM_HAND_DEBUG, backend });
      setStatus("active");
      rafRef.current = requestAnimationFrame(sampleLoop);
    } catch (error: unknown) {
      setStatus("error");
      setErrorMessage(error instanceof Error ? error.message : "Could not start webcam capture.");
      commitSettings({ ...settingsRef.current, confidence: 0, enabled: false });
    }
  }, [commitSettings, sampleLoop]);

  useEffect(() => stop, [stop]);

  return useMemo(
    () => ({
      debug,
      errorMessage,
      previewStream,
      settings,
      setSetting,
      start,
      status,
      stop,
    }),
    [debug, errorMessage, previewStream, settings, setSetting, start, status, stop],
  );
}

function readMediaPipeReadoutSafely({
  recognizer,
  video,
}: {
  readonly recognizer: MediaPipeGestureRecognizer | null;
  readonly video: HTMLVideoElement;
}) {
  if (!recognizer) {
    return null;
  }

  try {
    return readMediaPipeHandReadout({ recognizer, video });
  } catch {
    return null;
  }
}

function readErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : "Unknown model load error.";
}
