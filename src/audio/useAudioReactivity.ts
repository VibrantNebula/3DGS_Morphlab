import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ExternalSnapshotStore, useExternalSnapshot } from "../services/ExternalSnapshotStore";
import { AudioAnalysisEngine } from "./AudioAnalysisEngine";
import { AUDIO_UI_REFRESH_MS, DEFAULT_AUDIO_REACTIVE_SETTINGS } from "./audioReactiveDefaults";
import type {
  AudioCaptureSource,
  AudioCaptureStatus,
  AudioReactiveSettings,
  AudioReactiveSnapshot,
  AudioReactivityState,
} from "./audioReactiveTypes";

const SILENT_SNAPSHOT: AudioReactiveSnapshot = { bass: 0, full: 0, mid: 0, peak: 0, treble: 0 };

export function useAudioReactivity(): AudioReactivityState {
  const engineRef = useRef<AudioAnalysisEngine | null>(null);
  if (!engineRef.current) {
    engineRef.current = new AudioAnalysisEngine();
  }
  const engine = engineRef.current;
  const captureRequestIdRef = useRef(0);
  const settingsRef = useRef<AudioReactiveSettings>(DEFAULT_AUDIO_REACTIVE_SETTINGS);
  const snapshotStoreRef = useRef(new ExternalSnapshotStore(SILENT_SNAPSHOT));
  const lastUiRefreshMsRef = useRef(0);
  const [settings, setSettings] = useState(DEFAULT_AUDIO_REACTIVE_SETTINGS);
  const [status, setStatus] = useState<AudioCaptureStatus>("idle");
  const [captureSource, setCaptureSource] = useState<AudioCaptureSource>("none");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const setSetting = useCallback(
    <Field extends keyof AudioReactiveSettings>(
      field: Field,
      value: AudioReactiveSettings[Field],
    ) => {
      const next = { ...settingsRef.current, [field]: value };
      settingsRef.current = next;
      setSettings(next);
    },
    [],
  );
  const setEnabled = useCallback(
    (enabled: boolean) => setSetting("enabled", enabled),
    [setSetting],
  );
  const stop = useCallback(() => {
    captureRequestIdRef.current += 1;
    engine.stop();
    setCaptureSource("none");
    setStatus("idle");
    setErrorMessage(null);
    setEnabled(false);
    snapshotStoreRef.current.update(SILENT_SNAPSHOT);
  }, [engine, setEnabled]);
  const start = useCallback(
    async (source: Exclude<AudioCaptureSource, "none">) => {
      const requestId = captureRequestIdRef.current + 1;
      captureRequestIdRef.current = requestId;
      setStatus("requesting");
      setErrorMessage(null);
      try {
        await engine.start(source);
        if (requestId !== captureRequestIdRef.current) {
          return;
        }
        setCaptureSource(source);
        setStatus("active");
        setEnabled(true);
      } catch (error) {
        if (requestId !== captureRequestIdRef.current) {
          return;
        }
        setCaptureSource("none");
        setStatus(
          error instanceof DOMException && error.name === "NotSupportedError"
            ? "unsupported"
            : "error",
        );
        setErrorMessage(readCaptureError(error));
        setEnabled(false);
      }
    },
    [engine, setEnabled],
  );
  const sampleFrame = useCallback(
    (nowMs: number) => {
      if (!engine.active) {
        engine.stop();
        setCaptureSource("none");
        setStatus("idle");
        setEnabled(false);
        snapshotStoreRef.current.update(SILENT_SNAPSHOT);
        return;
      }
      const frame = engine.sample(nowMs, settingsRef.current);
      if (nowMs - lastUiRefreshMsRef.current < AUDIO_UI_REFRESH_MS) {
        return;
      }
      lastUiRefreshMsRef.current = nowMs;
      snapshotStoreRef.current.update({
        bass: frame.bass,
        full: frame.full,
        mid: frame.mid,
        peak: frame.peak,
        treble: frame.treble,
      });
    },
    [engine, setEnabled],
  );
  const getFrame = useCallback(() => engine.getFrame(), [engine]);

  useEffect(() => () => engine.stop(), [engine]);

  return useMemo(
    () => ({
      captureSource,
      errorMessage,
      getFrame,
      sampleFrame,
      settings,
      setEnabled,
      setSetting,
      snapshotStore: snapshotStoreRef.current,
      startMicrophone: () => start("microphone"),
      startSystemAudio: () => start("system"),
      status,
      stop,
    }),
    [
      captureSource,
      errorMessage,
      getFrame,
      sampleFrame,
      setEnabled,
      setSetting,
      settings,
      start,
      status,
      stop,
    ],
  );
}

export function useAudioReactiveSnapshot(state: AudioReactivityState): AudioReactiveSnapshot {
  return useExternalSnapshot(state.snapshotStore);
}

function readCaptureError(error: unknown): string {
  if (error instanceof DOMException) {
    if (error.name === "NotAllowedError") {
      return "Audio permission was denied. Allow access and try again.";
    }
    if (error.name === "NotFoundError") {
      return "No usable audio input was found.";
    }
  }
  return error instanceof Error ? error.message : "Audio capture failed.";
}
