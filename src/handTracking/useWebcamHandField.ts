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
  readWebcamHandSample,
  smoothWebcamHandSample,
} from "./handTrackingMath";
import type {
  WebcamHandDebugState,
  WebcamHandFieldSettings,
  WebcamHandFieldState,
  WebcamHandSample,
  WebcamHandTrackerStatus,
} from "./handTrackingTypes";

const EMPTY_WEBCAM_HAND_SAMPLE: WebcamHandSample = {
  activePixelRatio: 0,
  activity: 0,
  confidence: 0,
  normalizedX: 0.5,
  normalizedY: 0.5,
};

export function useWebcamHandField(): WebcamHandFieldState {
  const [settings, setSettings] = useState(DEFAULT_WEBCAM_HAND_FIELD_SETTINGS);
  const [status, setStatus] = useState<WebcamHandTrackerStatus>("idle");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [previewStream, setPreviewStream] = useState<MediaStream | null>(null);
  const [debug, setDebug] = useState<WebcamHandDebugState>({
    ...EMPTY_WEBCAM_HAND_SAMPLE,
    sampleHeight: WEBCAM_HAND_SAMPLE_HEIGHT,
    sampleWidth: WEBCAM_HAND_SAMPLE_WIDTH,
  });
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const previousFrameRef = useRef<WebcamHandFrame | null>(null);
  const rafRef = useRef<number | null>(null);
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
    streamRef.current = null;
    setPreviewStream(null);
    videoRef.current = null;
    previousFrameRef.current = null;
    sampleRef.current = EMPTY_WEBCAM_HAND_SAMPLE;
    setDebug({
      ...EMPTY_WEBCAM_HAND_SAMPLE,
      sampleHeight: WEBCAM_HAND_SAMPLE_HEIGHT,
      sampleWidth: WEBCAM_HAND_SAMPLE_WIDTH,
    });
    commitSettings({ ...settingsRef.current, confidence: 0, enabled: false });
    setStatus("idle");
  }, [commitSettings]);

  const sampleLoop = useCallback(() => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d", { willReadFrequently: true });
    const nowMs = performance.now();

    if (
      video &&
      canvas &&
      context &&
      nowMs - lastSampleMsRef.current >= WEBCAM_HAND_SAMPLE_INTERVAL_MS
    ) {
      lastSampleMsRef.current = nowMs;
      context.drawImage(video, 0, 0, canvas.width, canvas.height);
      const image = context.getImageData(0, 0, canvas.width, canvas.height);
      const currentFrame = {
        data: new Uint8ClampedArray(image.data),
        height: canvas.height,
        width: canvas.width,
      };
      const nextSample = readWebcamHandSample({
        current: currentFrame,
        previous: previousFrameRef.current,
        sensitivity: settingsRef.current.sensitivity,
      });
      const smoothedSample = smoothWebcamHandSample({
        current: sampleRef.current,
        next: nextSample,
        smoothing: settingsRef.current.smoothing,
      });
      const center = mapSampleToFieldCenter({
        sample: smoothedSample,
        settings: settingsRef.current,
      });

      sampleRef.current = smoothedSample;
      previousFrameRef.current = currentFrame;
      setDebug({
        ...smoothedSample,
        sampleHeight: canvas.height,
        sampleWidth: canvas.width,
      });
      commitSettings({
        ...settingsRef.current,
        ...center,
        confidence: smoothedSample.confidence,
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
      commitSettings({ ...settingsRef.current, enabled: true });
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
