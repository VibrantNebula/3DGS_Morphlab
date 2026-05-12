import { SparkControls, SparkXr, SplatMesh } from "@sparkjsdev/spark";
import * as THREE from "three";
import type { AppEnvironment } from "../config/env";
import type { RenderContext } from "../rendering/createRenderContext";
import type { RuntimeState, RuntimeStateListener } from "../types/runtime";
import type { SceneDefinition } from "../types/scene";
import { SceneCatalogService } from "./sceneCatalogService";
import { XrCapabilityService } from "./xrCapabilityService";

export class MorphLabRuntime {
  private readonly listeners = new Set<RuntimeStateListener>();
  private readonly sceneCatalogService = new SceneCatalogService();
  private readonly xrCapabilityService = new XrCapabilityService();
  private readonly controls: SparkControls;
  private readonly xr: SparkXr;
  private activeScene: SplatMesh | null = null;
  private lastFrameTime = 0;
  private state: RuntimeState = {
    phase: "booting",
    scenes: [],
    activeSceneId: null,
    xrSupported: null,
    statusMessage: "Preparing Morph Lab runtime...",
  };

  public constructor(
    private readonly environment: AppEnvironment,
    private readonly renderContext: RenderContext,
  ) {
    this.controls = new SparkControls({
      canvas: renderContext.canvas,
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
        this.patchState({ statusMessage: "Immersive VR session started." });
      },
      onExitXr: () => {
        this.patchState({ statusMessage: "Immersive VR session ended." });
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
    sceneMesh.scale.setScalar(scene.transform.uniformScale);
    this.renderContext.scene.add(sceneMesh);
    this.activeScene = sceneMesh;

    this.renderContext.scene.background = new THREE.Color(scene.backgroundColor);
    this.renderContext.localFrame.position.set(...scene.camera.position);
    this.renderContext.camera.quaternion.set(...scene.camera.rotationQuaternion).normalize();
  }

  private startRenderLoop(): void {
    this.renderContext.renderer.setAnimationLoop((time) => {
      this.lastFrameTime = time;

      this.xr.updateControllers(this.renderContext.camera);
      this.controls.update(this.renderContext.localFrame);
      this.renderContext.renderer.render(this.renderContext.scene, this.renderContext.camera);
    });
  }

  private patchState(patch: Partial<RuntimeState>): void {
    this.state = { ...this.state, ...patch };
    for (const listener of this.listeners) {
      listener(this.state);
    }
  }
}
