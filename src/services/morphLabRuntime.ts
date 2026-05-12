import { SparkControls, SparkXr, SplatMesh } from "@sparkjsdev/spark";
import * as THREE from "three";
import type { AppEnvironment } from "../config/env";
import type { RenderContext } from "../rendering/createRenderContext";
import { XrMenuPanel } from "../rendering/xrMenuPanel";
import type { RuntimeState, RuntimeStateListener } from "../types/runtime";
import type { SceneDefinition } from "../types/scene";
import { PlayerScaleController } from "./playerScaleController";
import { SceneCatalogService } from "./sceneCatalogService";
import { SnapTurnController } from "./snapTurnController";
import { XrCapabilityService } from "./xrCapabilityService";

const SNAP_TURN_ANGLE_RADIANS = THREE.MathUtils.degToRad(15);
const SNAP_TURN_ACTIVATION_THRESHOLD = 0.7;
const SNAP_TURN_RELEASE_THRESHOLD = 0.35;
const PLAYER_SCALE_RATE_PER_SECOND = 1.25;
const PLAYER_SCALE_MINIMUM = 0.1;
const PLAYER_SCALE_MAXIMUM = 10;
const PLAYER_SCALE_DEADZONE = 0.25;

export class MorphLabRuntime {
  private readonly listeners = new Set<RuntimeStateListener>();
  private readonly sceneCatalogService = new SceneCatalogService();
  private readonly playerScaleController = new PlayerScaleController({
    scaleRatePerSecond: PLAYER_SCALE_RATE_PER_SECOND,
    minScale: PLAYER_SCALE_MINIMUM,
    maxScale: PLAYER_SCALE_MAXIMUM,
    deadzone: PLAYER_SCALE_DEADZONE,
  });
  private readonly snapTurnController = new SnapTurnController({
    turnAngleRadians: SNAP_TURN_ANGLE_RADIANS,
    activationThreshold: SNAP_TURN_ACTIVATION_THRESHOLD,
    releaseThreshold: SNAP_TURN_RELEASE_THRESHOLD,
  });
  private readonly xrCapabilityService = new XrCapabilityService();
  private readonly controls: SparkControls;
  private readonly xrMenuPanel: XrMenuPanel;
  private readonly xr: SparkXr;
  private activeScene: SplatMesh | null = null;
  private activeSceneBaseScale = 1;
  private lastAnimationTime = 0;
  private leftYPressed = false;
  private worldScaleMultiplier = 1;
  private state: RuntimeState = {
    phase: "booting",
    scenes: [],
    activeSceneId: null,
    xrSupported: null,
    xrMenuVisible: false,
    statusMessage: "Preparing Morph Lab runtime...",
  };

  public constructor(
    private readonly environment: AppEnvironment,
    private readonly renderContext: RenderContext,
  ) {
    this.controls = new SparkControls({
      canvas: renderContext.canvas,
    });
    this.xrMenuPanel = new XrMenuPanel({
      environment,
      renderContext,
      onSceneSelect: (sceneId) => {
        void this.loadScene(sceneId);
      },
    });

    this.xr = new SparkXr({
      renderer: renderContext.renderer,
      onReady: (supported) => {
        this.patchState({
          xrSupported: supported,
          statusMessage: supported
            ? "XR is available. Enter VR when ready."
            : "XR is unavailable in this browser or origin.",
        });
      },
      onEnterXr: () => {
        this.patchState({
          statusMessage: "Immersive VR session started.",
          xrMenuVisible: false,
        });
      },
      onExitXr: () => {
        this.patchState({
          statusMessage: "Immersive VR session ended.",
          xrMenuVisible: false,
        });
      },
      controllers: {
        getRotate: () => new THREE.Vector3(),
      },
    });
  }

  public subscribe(listener: RuntimeStateListener): () => void {
    this.listeners.add(listener);
    listener(this.state);
    return () => this.listeners.delete(listener);
  }

  public async initialize(): Promise<void> {
    try {
      const [catalog, xrSupported] = await Promise.all([
        this.sceneCatalogService.load(this.environment.sceneCatalogUrl),
        this.xrCapabilityService.isImmersiveVrSupported(),
      ]);

      const defaultScene =
        catalog.scenes.find((scene) => scene.id === this.environment.defaultSceneId) ??
        catalog.scenes[0];
      if (!defaultScene) {
        throw new Error("Scene catalog did not produce a default scene.");
      }

      this.patchState({
        scenes: catalog.scenes,
        xrSupported,
        phase: "ready",
        statusMessage: xrSupported
          ? "XR is available. Loading the default scene..."
          : "Desktop preview ready. XR requires a secure immersive-capable browser.",
      });

      await this.loadScene(defaultScene.id);
      this.startRenderLoop();
    } catch (error) {
      this.patchState({
        phase: "error",
        statusMessage: error instanceof Error ? error.message : "Morph Lab failed to initialize.",
      });
    }
  }

  public async loadScene(sceneId: string): Promise<void> {
    const scene = this.state.scenes.find((candidate) => candidate.id === sceneId);
    if (!scene) {
      this.patchState({
        phase: "error",
        statusMessage: `Scene "${sceneId}" was not found in the catalog.`,
      });
      return;
    }

    this.patchState({
      phase: "loading-scene",
      statusMessage: `Loading ${scene.label}...`,
    });

    try {
      const splatMesh = await this.createSceneMesh(scene);
      this.replaceActiveScene(splatMesh, scene);
      this.patchState({
        activeSceneId: scene.id,
        phase: "ready",
        statusMessage: `${scene.label} is ready.`,
      });
    } catch (error) {
      this.patchState({
        phase: "error",
        statusMessage:
          error instanceof Error ? error.message : `Failed to load scene "${scene.label}".`,
      });
    }
  }

  public dispose(): void {
    this.activeScene?.dispose();
    this.xrMenuPanel.dispose();
    this.renderContext.dispose();
  }

  private async createSceneMesh(scene: SceneDefinition): Promise<SplatMesh> {
    const splatMesh = new SplatMesh({
      url: scene.sourceUrl,
      lod: scene.lod,
      paged: scene.paged,
    });
    await splatMesh.initialized;
    return splatMesh;
  }

  private replaceActiveScene(sceneMesh: SplatMesh, scene: SceneDefinition): void {
    if (this.activeScene) {
      this.renderContext.scene.remove(this.activeScene);
      this.activeScene.dispose();
    }

    sceneMesh.position.set(...scene.transform.position);
    sceneMesh.quaternion.set(...scene.transform.rotationQuaternion).normalize();
    this.activeSceneBaseScale = scene.transform.uniformScale;
    sceneMesh.scale.setScalar(this.activeSceneBaseScale * this.worldScaleMultiplier);
    this.renderContext.scene.add(sceneMesh);
    this.activeScene = sceneMesh;

    this.renderContext.scene.background = new THREE.Color(scene.backgroundColor);
    this.renderContext.localFrame.position.set(...scene.camera.position);
    this.renderContext.camera.quaternion.set(...scene.camera.rotationQuaternion).normalize();
  }

  private startRenderLoop(): void {
    this.renderContext.renderer.setAnimationLoop((animationTime) => {
      const deltaSeconds = (animationTime - (this.lastAnimationTime || animationTime)) / 1000;
      this.lastAnimationTime = animationTime;

      this.xr.updateControllers(this.renderContext.camera);
      this.updateXrMenuToggle();
      this.updateSnapTurn();
      this.updatePlayerScale(deltaSeconds);
      this.controls.update(this.renderContext.localFrame);
      this.renderContext.renderer.render(this.renderContext.scene, this.renderContext.camera);
    });
  }

  private updateSnapTurn(): void {
    const rightThumbstickAxis = this.readRightThumbstickHorizontalAxis();
    const turnRadians = this.snapTurnController.consumeThumbstickAxis(rightThumbstickAxis);
    if (turnRadians === null) {
      return;
    }

    this.rotatePlayerFrameAroundHead(turnRadians);
  }

  private readRightThumbstickHorizontalAxis(): number {
    return this.readRightThumbstickAxis(2);
  }

  private readRightThumbstickVerticalAxis(): number {
    return this.readRightThumbstickAxis(3);
  }

  private readRightThumbstickAxis(axisIndex: number): number {
    return this.readHandAxis("right", axisIndex);
  }

  private readHandAxis(handedness: XRHandedness, axisIndex: number): number {
    const xrSession = this.renderContext.renderer.xr.getSession();
    if (!xrSession) {
      return 0;
    }

    for (const inputSource of xrSession.inputSources) {
      if (inputSource.handedness !== handedness || inputSource.hand || !inputSource.gamepad) {
        continue;
      }

      return inputSource.gamepad.axes[axisIndex] ?? 0;
    }

    return 0;
  }

  private updateXrMenuToggle(): void {
    const leftGamepad = this.getHandGamepad("left");
    const leftYPressed = Boolean(leftGamepad?.buttons[5]?.pressed);

    if (leftYPressed && !this.leftYPressed) {
      this.patchState({ xrMenuVisible: !this.state.xrMenuVisible });
    }

    this.leftYPressed = leftYPressed;
  }

  private getHandGamepad(handedness: XRHandedness): Gamepad | null {
    const xrSession = this.renderContext.renderer.xr.getSession();
    if (!xrSession) {
      return null;
    }

    for (const inputSource of xrSession.inputSources) {
      if (inputSource.handedness === handedness && !inputSource.hand && inputSource.gamepad) {
        return inputSource.gamepad;
      }
    }

    return null;
  }

  private rotatePlayerFrameAroundHead(turnRadians: number): void {
    const rotation = new THREE.Quaternion().setFromAxisAngle(
      new THREE.Vector3(0, 1, 0),
      turnRadians,
    );
    const pivot = this.renderContext.camera.getWorldPosition(new THREE.Vector3());
    this.renderContext.localFrame.parent?.worldToLocal(pivot);

    this.renderContext.localFrame.position.sub(pivot);
    this.renderContext.localFrame.position.applyQuaternion(rotation);
    this.renderContext.localFrame.position.add(pivot);
    this.renderContext.localFrame.quaternion.premultiply(rotation);
  }

  private updatePlayerScale(deltaSeconds: number): void {
    const rightThumbstickAxis = this.readRightThumbstickVerticalAxis();
    const currentScale = this.worldScaleMultiplier;
    const nextScale = this.playerScaleController.updateScale(
      rightThumbstickAxis,
      currentScale,
      deltaSeconds,
    );
    if (nextScale === null || nextScale === currentScale) {
      return;
    }

    this.scaleActiveSceneAroundAnchor(nextScale);
  }

  private scaleActiveSceneAroundAnchor(nextScale: number): void {
    if (!this.activeScene || this.worldScaleMultiplier <= 0) {
      return;
    }

    this.activeScene.scale.setScalar(this.activeSceneBaseScale * nextScale);
    this.worldScaleMultiplier = nextScale;
  }

  private patchState(patch: Partial<RuntimeState>): void {
    this.state = { ...this.state, ...patch };
    this.xrMenuPanel.update(this.state);
    for (const listener of this.listeners) {
      listener(this.state);
    }
  }
}
