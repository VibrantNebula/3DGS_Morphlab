import { LOCAL_EFFECT_RADIUS_DEFAULT_METERS } from "../config/effectScale";
import type { AudioReactiveFrame, AudioReactiveSettings } from "./audioReactiveTypes";

export const AUDIO_SPECTRUM_BIN_COUNT = 16;
export const AUDIO_UI_REFRESH_MS = 100;
export const AUDIO_MIN_DECIBELS = -90;
export const AUDIO_MAX_DECIBELS = -10;
export const AUDIO_SIGNAL_DETECTION_THRESHOLD = 0.005;
export const AUDIO_SIGNAL_SILENCE_DELAY_MS = 2_500;

export const DEFAULT_AUDIO_REACTIVE_SETTINGS: AudioReactiveSettings = {
  attack: 0.9,
  band: "full",
  centerX: 0,
  centerY: 0,
  centerZ: 0,
  colorIntensity: 0,
  debugField: false,
  displacementMeters: 0.8,
  effectMode: "cymaticsRipple",
  enabled: false,
  gateSoftness: 0.08,
  gateThreshold: 0.1,
  inputGain: 1.8,
  meltDistanceMeters: 1.5,
  meltThreshold: 0.28,
  punch: 1.35,
  radiusMeters: LOCAL_EFFECT_RADIUS_DEFAULT_METERS,
  release: 0.28,
  rippleFrequency: 3.5,
  rippleSpeed: 1.4,
  smoothing: 0.18,
};

export function createSilentAudioFrame(): AudioReactiveFrame {
  return {
    bass: 0,
    full: 0,
    mid: 0,
    peak: 0,
    spectrum: new Float32Array(AUDIO_SPECTRUM_BIN_COUNT),
    treble: 0,
    transient: 0,
  };
}
