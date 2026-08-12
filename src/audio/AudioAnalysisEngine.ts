import {
  AUDIO_MAX_DECIBELS,
  AUDIO_MIN_DECIBELS,
  AUDIO_SPECTRUM_BIN_COUNT,
  createSilentAudioFrame,
} from "./audioReactiveDefaults";
import {
  AUDIO_FREQUENCY_RANGES,
  readFrequencyRangeEnergy,
  readTransientTarget,
  shapeAudioEnergy,
  smoothAudioLevel,
  writeLogSpectrum,
} from "./audioReactiveMath";
import type {
  AudioCaptureSource,
  AudioReactiveFrame,
  AudioReactiveSettings,
} from "./audioReactiveTypes";

const FFT_SIZE = 1024;

export function createSystemAudioCaptureOptions(): DisplayMediaStreamOptions {
  return { audio: true, video: true };
}

export class AudioAnalysisEngine {
  private analyser: AnalyserNode | null = null;
  private context: AudioContext | null = null;
  private readonly frame = createSilentAudioFrame();
  private frequencyData = new Uint8Array(FFT_SIZE / 2);
  private lastSampleMs: number | null = null;
  private operationId = 0;
  private sourceNode: MediaStreamAudioSourceNode | null = null;
  private stream: MediaStream | null = null;

  get active(): boolean {
    return Boolean(
      this.analyser &&
        this.context &&
        this.stream?.getAudioTracks().some((track) => track.readyState === "live"),
    );
  }

  getFrame(): AudioReactiveFrame {
    return this.frame;
  }

  async start(source: Exclude<AudioCaptureSource, "none">): Promise<void> {
    this.stop();
    const operationId = this.operationId;
    const stream = await requestAudioStream(source);
    if (operationId !== this.operationId) {
      stopMediaStream(stream);
      throw new DOMException("Audio capture was superseded.", "AbortError");
    }
    try {
      const context = new AudioContext({ latencyHint: "interactive" });
      await context.resume();
      if (operationId !== this.operationId) {
        await context.close();
        stopMediaStream(stream);
        throw new DOMException("Audio capture was superseded.", "AbortError");
      }
      const analyser = context.createAnalyser();
      analyser.fftSize = FFT_SIZE;
      analyser.minDecibels = AUDIO_MIN_DECIBELS;
      analyser.maxDecibels = AUDIO_MAX_DECIBELS;
      const sourceNode = context.createMediaStreamSource(stream);
      sourceNode.connect(analyser);

      this.context = context;
      this.analyser = analyser;
      this.sourceNode = sourceNode;
      this.stream = stream;
      this.frequencyData = new Uint8Array(analyser.frequencyBinCount);
      this.lastSampleMs = null;
    } catch (error) {
      stopMediaStream(stream);
      throw error;
    }
  }

  sample(nowMs: number, settings: AudioReactiveSettings): AudioReactiveFrame {
    const analyser = this.analyser;
    const context = this.context;
    if (!analyser || !context) {
      return this.frame;
    }

    analyser.smoothingTimeConstant = Math.min(0.95, Math.max(0, settings.smoothing));
    analyser.getByteFrequencyData(this.frequencyData);
    const deltaSeconds = Math.min(0.25, Math.max(0, (nowMs - (this.lastSampleMs ?? nowMs)) / 1000));
    this.lastSampleMs = nowMs;
    const gain = Math.max(0, settings.inputGain);
    const bass = readFrequencyRangeEnergy(
      this.frequencyData,
      context.sampleRate,
      FFT_SIZE,
      AUDIO_FREQUENCY_RANGES.bass,
    );
    const mid = readFrequencyRangeEnergy(
      this.frequencyData,
      context.sampleRate,
      FFT_SIZE,
      AUDIO_FREQUENCY_RANGES.mid,
    );
    const treble = readFrequencyRangeEnergy(
      this.frequencyData,
      context.sampleRate,
      FFT_SIZE,
      AUDIO_FREQUENCY_RANGES.treble,
    );
    const full = readFrequencyRangeEnergy(
      this.frequencyData,
      context.sampleRate,
      FFT_SIZE,
      AUDIO_FREQUENCY_RANGES.full,
    );

    const targetBass = shapeAudioEnergy(bass, gain);
    const targetMid = shapeAudioEnergy(mid, gain);
    const targetTreble = shapeAudioEnergy(treble, gain);
    const targetFull = shapeAudioEnergy(full, gain);
    const transientTarget = readTransientTarget(
      this.frame.bass,
      Math.max(targetBass, targetFull),
      settings.punch,
    );
    this.frame.bass = smoothAudioLevel(
      this.frame.bass,
      targetBass,
      deltaSeconds,
      settings.attack,
      settings.release,
    );
    this.frame.mid = smoothAudioLevel(
      this.frame.mid,
      targetMid,
      deltaSeconds,
      settings.attack,
      settings.release,
    );
    this.frame.treble = smoothAudioLevel(
      this.frame.treble,
      targetTreble,
      deltaSeconds,
      settings.attack,
      settings.release,
    );
    this.frame.full = smoothAudioLevel(
      this.frame.full,
      targetFull,
      deltaSeconds,
      settings.attack,
      settings.release,
    );
    this.frame.peak = Math.max(this.frame.bass, this.frame.mid, this.frame.treble);
    this.frame.transient = smoothAudioLevel(
      this.frame.transient,
      transientTarget,
      deltaSeconds,
      1,
      0.08,
    );
    writeLogSpectrum(this.frame.spectrum, this.frequencyData, context.sampleRate, FFT_SIZE, gain);
    return this.frame;
  }

  stop(): void {
    this.operationId += 1;
    this.sourceNode?.disconnect();
    if (this.stream) {
      stopMediaStream(this.stream);
    }
    if (this.context && this.context.state !== "closed") {
      void this.context.close();
    }
    this.analyser = null;
    this.context = null;
    this.sourceNode = null;
    this.stream = null;
    this.lastSampleMs = null;
    this.frame.spectrum.fill(0);
    this.frame.bass = 0;
    this.frame.mid = 0;
    this.frame.treble = 0;
    this.frame.full = 0;
    this.frame.peak = 0;
    this.frame.transient = 0;
  }
}

function stopMediaStream(stream: MediaStream): void {
  for (const track of stream.getTracks()) {
    track.stop();
  }
}

async function requestAudioStream(
  source: Exclude<AudioCaptureSource, "none">,
): Promise<MediaStream> {
  if (!navigator.mediaDevices) {
    throw new Error("Audio capture is not supported by this browser.");
  }

  if (source === "microphone") {
    return navigator.mediaDevices.getUserMedia({
      audio: { autoGainControl: false, echoCancellation: false, noiseSuppression: false },
    });
  }

  if (!navigator.mediaDevices.getDisplayMedia) {
    throw new Error("System audio capture is not supported by this browser.");
  }
  const stream = await navigator.mediaDevices.getDisplayMedia(createSystemAudioCaptureOptions());
  if (stream.getAudioTracks().length === 0) {
    for (const track of stream.getTracks()) {
      track.stop();
    }
    throw new Error(
      "The selected source did not share audio. Choose a tab or window playing audio and enable Share audio in the picker.",
    );
  }
  return stream;
}

export const AUDIO_ANALYSIS_SPECTRUM_BIN_COUNT = AUDIO_SPECTRUM_BIN_COUNT;
