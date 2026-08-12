import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { AppErrorFallback } from "../src/app/AppErrorBoundary";
import type { AppEnvironment } from "../src/config/env";
import { InputRouter } from "../src/input/InputRouter";
import { HelpAbout } from "../src/ui/HelpAbout";
import { MobileTouchControls } from "../src/ui/mobile/MobileTouchControls";
import { VirtualJoystick } from "../src/ui/mobile/VirtualJoystick";

const environment: AppEnvironment = {
  appName: "Morph Lab",
  appVersion: "test",
  defaultSceneId: null,
  hmdTestItems: [],
  sceneCatalogUrl: "/config/scenes.json",
};

describe("UI accessibility surfaces", () => {
  it("exposes Help as a labelled dialog without making sibling launchers inert", () => {
    const markup = renderToStaticMarkup(
      <HelpAbout environment={environment} onOpenChange={vi.fn()} open />,
    );

    expect(markup).toContain('<dialog aria-labelledby="');
    expect(markup).not.toContain("aria-modal");
    expect(markup).toContain('aria-label="Close Help and About"');
    expect(markup).toContain("Morph Lab vtest");
  });

  it("describes a virtual joystick as a custom group instead of a button or application", () => {
    const markup = renderToStaticMarkup(<VirtualJoystick ariaLabel="Move" onChange={vi.fn()} />);

    expect(markup).toContain('role="group"');
    expect(markup).toContain('aria-roledescription="virtual joystick"');
    expect(markup).not.toContain('role="application"');
    expect(markup).not.toContain('role="button"');
  });

  it("gives the mobile elevation controls accessible names", () => {
    const markup = renderToStaticMarkup(
      <MobileTouchControls hidden={false} router={new InputRouter()} />,
    );

    expect(markup).toContain('aria-label="Rise"');
    expect(markup).toContain('aria-label="Lower"');
  });

  it("provides retry and reload actions after a top-level failure", () => {
    const markup = renderToStaticMarkup(<AppErrorFallback onReload={vi.fn()} onRetry={vi.fn()} />);

    expect(markup).toContain('role="alert"');
    expect(markup).toContain("Try again");
    expect(markup).toContain("Reload page");
  });
});
