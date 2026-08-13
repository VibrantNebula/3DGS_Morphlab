import { type ReactNode, useEffect, useId, useRef } from "react";
import type { AppEnvironment } from "../config/env";
import { PRODUCT_TERMS } from "./productTerminology";

const PROJECT_GITHUB_URL = "https://github.com/VibrantNebula/3DGS_Morphlab";
const FRACTAL_DOCS_URL = "/docs/fractal-effects.md";

export function HelpAbout({
  environment,
  onOpenChange,
  open,
}: {
  readonly environment: AppEnvironment;
  readonly onOpenChange: (open: boolean) => void;
  readonly open: boolean;
}) {
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const returnFocusRef = useRef<HTMLElement | null>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open) {
      returnFocusRef.current =
        document.activeElement instanceof HTMLElement ? document.activeElement : triggerRef.current;
      if (!dialog.open) dialog.show();
      closeButtonRef.current?.focus();
      return;
    }

    if (dialog.open) dialog.close();
    const returnTarget = returnFocusRef.current;
    returnFocusRef.current = null;
    if (returnTarget?.isConnected) returnTarget.focus();
  }, [open]);

  useEffect(
    () => () => {
      const returnTarget = returnFocusRef.current;
      if (returnTarget?.isConnected) returnTarget.focus();
    },
    [],
  );

  return (
    <section className={`help-about help-about--${open ? "open" : "closed"}`}>
      <button
        aria-expanded={open}
        aria-label={open ? "Close Help and About" : "Open Help and About"}
        className="help-about__button"
        onClick={() => onOpenChange(!open)}
        ref={triggerRef}
        title={open ? "Close Help and About" : "Help and About"}
        type="button"
      >
        ?
      </button>
      <dialog
        aria-labelledby={titleId}
        className="help-about__panel"
        onCancel={(event) => {
          event.preventDefault();
          onOpenChange(false);
        }}
        onClose={() => {
          if (open) onOpenChange(false);
        }}
        onKeyDown={(event) => {
          if (event.key !== "Escape") return;
          event.preventDefault();
          onOpenChange(false);
        }}
        ref={dialogRef}
      >
        <header className="help-about__header">
          <div>
            <p>Help &amp; About</p>
            <h2 id={titleId}>{`${environment.appName} v${environment.appVersion}`}</h2>
          </div>
          <button
            aria-label="Close Help and About"
            className="help-about__close"
            onClick={() => onOpenChange(false)}
            ref={closeButtonRef}
            type="button"
          >
            x
          </button>
        </header>

        <HelpSection title="What It Is">
          <p>
            Morph Lab loads Gaussian Splat realities, aligns them, records cinematic camera paths,
            and explores shader-driven visual transformations on desktop and mobile web.
          </p>
        </HelpSection>

        <HelpSection title="Quick Start">
          <ul>
            <li>Choose a reality, then initialize it with the scene controls.</li>
            <li>Desktop: use keyboard and mouse to move and look around.</li>
            <li>Mobile: open Menu and use the touch controls for movement and elevation.</li>
            <li>Use Quality or Rendering &amp; Perf to check frame rate, LoD, and asset mode.</li>
          </ul>
        </HelpSection>

        <HelpSection title="Camera &amp; Timeline">
          <p>
            Open Cinematic Editor, choose a playhead time, then add a complete camera keyframe.
            Every keyframe exposes position, yaw, pitch, roll, and FOV controls plus preview and
            export settings. Add Fractal Reveal, Idle Fractals, Scene to Scene Morph, or
            Displacement clips on the same timeline, then capture parameter keyframes at the
            playhead.
          </p>
        </HelpSection>

        <HelpSection title={`${PRODUCT_TERMS.fractalReveals} vs ${PRODUCT_TERMS.morphEffects}`}>
          <p>
            {PRODUCT_TERMS.fractalReveals} are zero-to-one creation tools that reveal a target scene
            from black with fractal masks. {PRODUCT_TERMS.morphEffects} are spatial or volumetric
            transformations between scenes or through a scene.
          </p>
          <a href={FRACTAL_DOCS_URL} rel="noreferrer" target="_blank">
            Read the fractal effects documentation
          </a>
        </HelpSection>

        <HelpSection title={PRODUCT_TERMS.displacementReveals}>
          <p>
            {PRODUCT_TERMS.displacementReveals} reveal one reality through a moving geometry front.
            Opacity accumulates behind the front while geometry displacement settles to the original
            scene at completion. They are separate from both Fractal Reveals and Displacement
            Effects.
          </p>
        </HelpSection>

        <HelpSection title="Fractal + Displacement Reveal">
          <p>
            Fractal + Displacement Reveal uses one fractal boundary for both visibility and geometry
            movement that settles by completion. Tune its pattern, softness, timeline, and
            displacement under Fractal Reveals; geometry settles back to the target scene at
            completion.
          </p>
        </HelpSection>

        <HelpSection title="About &amp; Credits">
          <p>
            Built with React, Three.js, React Three Fiber, Spark, and browser media APIs. XR code is
            retained for a future release; v1 is focused on desktop and mobile web.
          </p>
          <a href={PROJECT_GITHUB_URL} rel="noreferrer" target="_blank">
            Open the GitHub project
          </a>
        </HelpSection>
      </dialog>
    </section>
  );
}

function HelpSection({
  children,
  title,
}: { readonly children: ReactNode; readonly title: string }) {
  return (
    <section className="help-about__section">
      <h3>{title}</h3>
      {children}
    </section>
  );
}
