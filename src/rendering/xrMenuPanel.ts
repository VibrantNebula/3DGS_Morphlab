import * as THREE from "three";
import type { AppEnvironment } from "../config/env";
import type { RuntimeState } from "../types/runtime";
import type { RenderContext } from "./createRenderContext";

const PANEL_WIDTH = 1.34;
const PANEL_HEIGHT = 1.04;
const PANEL_DISTANCE = 1.35;
const CANVAS_WIDTH = 2048;
const CANVAS_HEIGHT = 1592;
const DRAW_SCALE = 2;
const SCENE_ROW_HEIGHT = 0.12;

interface XrMenuPanelOptions {
  readonly environment: AppEnvironment;
  readonly renderContext: RenderContext;
  readonly onSceneSelect: (sceneId: string) => void;
}

interface SceneHitTarget {
  readonly sceneId: string;
  readonly mesh: THREE.Mesh;
}

export class XrMenuPanel {
  private readonly canvas = document.createElement("canvas");
  private readonly context: CanvasRenderingContext2D;
  private readonly texture: THREE.CanvasTexture;
  private readonly root = new THREE.Group();
  private readonly raycaster = new THREE.Raycaster();
  private readonly sceneTargets: SceneHitTarget[] = [];
  private readonly controllerLines: THREE.Line[] = [];
  private currentState: RuntimeState | null = null;

  public constructor(private readonly options: XrMenuPanelOptions) {
    this.canvas.width = CANVAS_WIDTH;
    this.canvas.height = CANVAS_HEIGHT;
    const context = this.canvas.getContext("2d");
    if (!context) {
      throw new Error("Morph Lab could not create the XR menu canvas.");
    }
    this.context = context;
    this.context.scale(DRAW_SCALE, DRAW_SCALE);

    this.texture = new THREE.CanvasTexture(this.canvas);
    this.texture.colorSpace = THREE.SRGBColorSpace;
    this.texture.minFilter = THREE.LinearFilter;
    this.texture.magFilter = THREE.LinearFilter;

    const panel = new THREE.Mesh(
      new THREE.PlaneGeometry(PANEL_WIDTH, PANEL_HEIGHT),
      new THREE.MeshBasicMaterial({
        map: this.texture,
        transparent: true,
        side: THREE.DoubleSide,
        depthTest: false,
      }),
    );
    panel.renderOrder = 1000;
    this.root.add(panel);
    this.root.position.set(0, -0.02, -PANEL_DISTANCE);
    this.root.visible = false;
    options.renderContext.camera.add(this.root);

    this.attachControllers();
    this.drawEmptyPanel();
  }

  public update(state: RuntimeState): void {
    this.currentState = state;
    this.root.visible = state.xrMenuVisible;
    for (const line of this.controllerLines) {
      line.visible = state.xrMenuVisible;
    }
    this.rebuildSceneTargets(state);
    this.drawPanel(state);
  }

  public dispose(): void {
    this.texture.dispose();
    this.root.traverse((object) => {
      const mesh = object as THREE.Mesh;
      mesh.geometry?.dispose();
      if (Array.isArray(mesh.material)) {
        for (const material of mesh.material) {
          material.dispose();
        }
      } else {
        mesh.material?.dispose();
      }
    });
    this.options.renderContext.camera.remove(this.root);
  }

  private attachControllers(): void {
    for (const controllerIndex of [0, 1]) {
      const controller = this.options.renderContext.renderer.xr.getController(controllerIndex);
      controller.addEventListener("selectstart", () => this.handleControllerSelect(controller));

      const line = this.createControllerLine();
      controller.add(line);
      this.controllerLines.push(line);
      this.options.renderContext.localFrame.add(controller);
    }
  }

  private createControllerLine(): THREE.Line {
    const geometry = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0, 0, -1),
    ]);
    const material = new THREE.LineBasicMaterial({
      color: 0x7bd6ff,
      transparent: true,
      opacity: 0.92,
      depthTest: false,
    });
    const line = new THREE.Line(geometry, material);
    line.scale.z = 3;
    line.visible = false;
    line.renderOrder = 1001;
    return line;
  }

  private handleControllerSelect(controller: THREE.XRTargetRaySpace): void {
    if (!this.currentState?.xrMenuVisible || this.sceneTargets.length === 0) {
      return;
    }

    const origin = new THREE.Vector3().setFromMatrixPosition(controller.matrixWorld);
    const direction = new THREE.Vector3(0, 0, -1).applyQuaternion(
      controller.getWorldQuaternion(new THREE.Quaternion()),
    );
    this.raycaster.set(origin, direction);

    const intersections = this.raycaster.intersectObjects(
      this.sceneTargets.map((target) => target.mesh),
      false,
    );
    const hit = intersections[0]?.object;
    const target = this.sceneTargets.find((candidate) => candidate.mesh === hit);
    if (target) {
      this.options.onSceneSelect(target.sceneId);
    }
  }

  private rebuildSceneTargets(state: RuntimeState): void {
    for (const target of this.sceneTargets) {
      this.root.remove(target.mesh);
      target.mesh.geometry.dispose();
      const material = target.mesh.material as THREE.Material;
      material.dispose();
    }
    this.sceneTargets.length = 0;

    const topY = -0.215;
    state.scenes.forEach((scene, index) => {
      const mesh = new THREE.Mesh(
        new THREE.PlaneGeometry(PANEL_WIDTH - 0.12, SCENE_ROW_HEIGHT),
        new THREE.MeshBasicMaterial({
          color: 0xffffff,
          transparent: true,
          opacity: 0.001,
          depthTest: false,
        }),
      );
      mesh.position.set(0, topY - index * 0.145, 0.006);
      mesh.renderOrder = 1002;
      this.root.add(mesh);
      this.sceneTargets.push({ sceneId: scene.id, mesh });
    });
  }

  private drawEmptyPanel(): void {
    this.context.clearRect(0, 0, CANVAS_WIDTH / DRAW_SCALE, CANVAS_HEIGHT / DRAW_SCALE);
    this.texture.needsUpdate = true;
  }

  private drawPanel(state: RuntimeState): void {
    const context = this.context;
    const logicalWidth = CANVAS_WIDTH / DRAW_SCALE;
    const logicalHeight = CANVAS_HEIGHT / DRAW_SCALE;
    context.clearRect(0, 0, logicalWidth, logicalHeight);
    roundedRect(context, 10, 10, logicalWidth - 20, logicalHeight - 20, 28, "#0d1218");
    context.strokeStyle = "rgba(255, 255, 255, 0.18)";
    context.lineWidth = 3;
    context.stroke();

    context.fillStyle = "#f3f5f7";
    context.font = "700 48px Inter, system-ui, sans-serif";
    context.fillText(
      `${this.options.environment.appName} v${this.options.environment.appVersion}`,
      48,
      84,
    );

    context.font = "500 28px Inter, system-ui, sans-serif";
    context.fillStyle = "#dbe1e7";
    let checklistY = 144;
    for (const item of this.options.environment.hmdTestItems) {
      checklistY = drawWrappedBullet(context, item, 56, checklistY, 900, 38);
    }

    context.fillStyle = "#b9c3cf";
    context.font = "600 26px Inter, system-ui, sans-serif";
    context.fillText("Scene", 48, 462);

    state.scenes.forEach((scene, index) => {
      const rowY = 494 + index * 112;
      const isActive = scene.id === state.activeSceneId;
      roundedRect(context, 48, rowY, logicalWidth - 96, 84, 16, isActive ? "#173249" : "#121920");
      context.strokeStyle = isActive ? "#7bd6ff" : "rgba(255, 255, 255, 0.14)";
      context.lineWidth = 3;
      context.stroke();
      context.fillStyle = "#f3f5f7";
      context.font = "600 28px Inter, system-ui, sans-serif";
      context.fillText(scene.label, 74, rowY + 52);
    });

    context.fillStyle = "#9fb2c4";
    context.font = "500 24px Inter, system-ui, sans-serif";
    context.fillText("Left Y: hide menu  |  Point + trigger: load scene", 48, logicalHeight - 48);
    this.texture.needsUpdate = true;
  }
}

function roundedRect(
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number,
  fillStyle: string,
): void {
  context.beginPath();
  context.roundRect(x, y, width, height, radius);
  context.fillStyle = fillStyle;
  context.fill();
}

function drawWrappedBullet(
  context: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number,
): number {
  const words = text.split(" ");
  let line = "•";
  let cursorY = y;
  for (const word of words) {
    const testLine = `${line} ${word}`;
    if (context.measureText(testLine).width > maxWidth && line !== "•") {
      context.fillText(line, x, cursorY);
      line = `  ${word}`;
      cursorY += lineHeight;
    } else {
      line = testLine;
    }
  }
  context.fillText(line, x, cursorY);
  return cursorY + lineHeight + 6;
}
