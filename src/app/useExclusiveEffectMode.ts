import { useEffect, useRef } from "react";

export interface EffectActivity {
  readonly audio: boolean;
  readonly morph: boolean;
  readonly splat: boolean;
  readonly webcam: boolean;
}

type ActivatedEffect = keyof EffectActivity;

export interface ExclusiveEffectModeOptions extends EffectActivity {
  readonly disableAudio: () => void;
  readonly disableMorph: () => void;
  readonly disableSplat: () => void;
  readonly disableWebcam: () => void;
}

export function useExclusiveEffectMode({
  audio,
  disableAudio,
  disableMorph,
  disableSplat,
  disableWebcam,
  morph,
  splat,
  webcam,
}: ExclusiveEffectModeOptions): void {
  const previousActivityRef = useRef<EffectActivity>({
    audio: false,
    morph: false,
    splat: false,
    webcam: false,
  });

  useEffect(() => {
    const currentActivity = { audio, morph, splat, webcam };
    const activatedEffect = readActivatedEffect(previousActivityRef.current, currentActivity);
    previousActivityRef.current = currentActivity;

    if (activatedEffect === "splat") {
      disableMorph();
      disableWebcam();
      return;
    }
    if (activatedEffect === "audio") {
      disableMorph();
      disableWebcam();
      return;
    }
    if (activatedEffect === "webcam") {
      disableAudio();
      disableMorph();
      disableSplat();
      return;
    }
    if (activatedEffect === "morph") {
      disableAudio();
      disableSplat();
      disableWebcam();
    }
  }, [audio, disableAudio, disableMorph, disableSplat, disableWebcam, morph, splat, webcam]);
}

export function readActivatedEffect(
  previous: EffectActivity,
  current: EffectActivity,
): ActivatedEffect | null {
  if (current.splat && !previous.splat) {
    return "splat";
  }
  if (current.audio && !previous.audio) {
    return "audio";
  }
  if (current.webcam && !previous.webcam) {
    return "webcam";
  }
  if (current.morph && !previous.morph) {
    return "morph";
  }
  return null;
}
