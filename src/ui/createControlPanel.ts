import type { MorphLabRuntime } from "../services/morphLabRuntime";
import type { RuntimeState } from "../types/runtime";

export interface ControlPanelElements {
  readonly root: HTMLElement;
}

export function createControlPanel(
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
  title.textContent = "Morph Lab v0.1";

  const status = document.createElement("p");
  status.className = "status";

  const sceneLabel = document.createElement("label");
  sceneLabel.className = "field-label";
  sceneLabel.textContent = "Scene";

  const sceneSelect = document.createElement("select");
  sceneSelect.className = "scene-select";
  sceneSelect.addEventListener("change", () => {
    void runtime.loadScene(sceneSelect.value);
  });

  panel.append(title, status, sceneLabel, sceneSelect);
  root.append(canvas, panel);

  runtime.subscribe((state) => renderState(state, status, sceneSelect));
  return { root };
}

function renderState(
  state: RuntimeState,
  status: HTMLParagraphElement,
  sceneSelect: HTMLSelectElement,
): void {
  status.textContent = state.statusMessage;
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
