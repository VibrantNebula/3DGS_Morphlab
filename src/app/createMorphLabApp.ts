import { readAppEnvironment } from "../config/env";
import { createRenderContext } from "../rendering/createRenderContext";
import { MorphLabRuntime } from "../services/morphLabRuntime";
import { createControlPanel } from "../ui/createControlPanel";

export async function createMorphLabApp(host: HTMLElement): Promise<void> {
  const environment = readAppEnvironment(import.meta.env);
  document.title = `${environment.appName} v${environment.appVersion}`;
  const canvas = document.createElement("canvas");
  const renderContext = createRenderContext(canvas);
  const runtime = new MorphLabRuntime(environment, renderContext);
  const controlPanel = createControlPanel(environment, runtime, canvas);
  host.replaceChildren(controlPanel.root);
  await runtime.initialize();
}
