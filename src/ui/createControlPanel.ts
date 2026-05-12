import type { AppEnvironment } from "../config/env";
import type { MorphLabRuntime } from "../services/morphLabRuntime";
import type { RuntimeState } from "../types/runtime";

export interface ControlPanelElements {
  readonly root: HTMLElement;
}

export function createControlPanel(
  environment: AppEnvironment,
  runtime: MorphLabRuntime,
  canvas: HTMLCanvasElement,
): ControlPanelElements {
  const root = document.createElement("main");
  root.className = "app-shell";

  canvas.className = "viewport";
  canvas.setAttribute("aria-label", "Morph Lab 3D viewport");

  const panel = document.createElement("section");
  panel.className = "control-panel";

  const title = document.createElement("h1");
  title.textContent = `${environment.appName} v${environment.appVersion}`;

  const status = document.createElement("p");
  status.className = "status";

  const testChecklist = document.createElement("ul");
  testChecklist.className = "test-checklist";

  const sceneLabel = document.createElement("label");
  sceneLabel.className = "field-label";
  sceneLabel.textContent = "Scene";

  const sceneSelect = document.createElement("select");
  sceneSelect.className = "scene-select";
  sceneSelect.addEventListener("change", () => {
    void runtime.loadScene(sceneSelect.value);
  });

  panel.append(title, status, testChecklist, sceneLabel, sceneSelect);
  root.append(canvas, panel);

  runtime.subscribe((state) => renderState(environment, state, status, testChecklist, sceneSelect));
  return { root };
}

function renderState(
  environment: AppEnvironment,
  state: RuntimeState,
  status: HTMLParagraphElement,
  testChecklist: HTMLUListElement,
  sceneSelect: HTMLSelectElement,
): void {
  const showChecklist = state.phase === "ready" && state.activeSceneId !== null;
  status.hidden = showChecklist;
  status.textContent = showChecklist ? "" : state.statusMessage;
  testChecklist.hidden = !showChecklist;
  testChecklist.replaceChildren(
    ...environment.hmdTestItems.map((item) => {
      const listItem = document.createElement("li");
      listItem.textContent = item;
      return listItem;
    }),
  );
  sceneSelect.disabled = state.phase === "loading-scene" || state.scenes.length === 0;

  const optionsMarkup = state.scenes
    .map(
      (scene) =>
        `<option value="${scene.id}" ${
          scene.id === state.activeSceneId ? "selected" : ""
        }>${scene.label}</option>`,
    )
    .join("");
  sceneSelect.innerHTML = optionsMarkup;
}
