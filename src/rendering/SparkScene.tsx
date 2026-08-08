import { useFrame, useThree } from "@react-three/fiber";
import { SparkRenderer, SplatMesh } from "@sparkjsdev/spark";
import { useEffect, useRef } from "react";
import { Euler, Group, type Object3D } from "three";
import type { WebcamHandFieldState } from "../handTracking/handTrackingTypes";
import { anchorOffsetToRadians } from "../sceneAnchor/sceneAnchorMath";
import type { SceneAnchorOffset } from "../sceneAnchor/sceneAnchorTypes";
import { selectSceneAssetUrl } from "../services/sceneAssetSelection";
import { MAX_VOLUMETRIC_KALEIDOSCOPE_INSTANCES } from "../splatEffects/splatEffectDefaults";
import type { SplatEffectsState } from "../splatEffects/splatEffectTypes";
import { createTwistModifierControls } from "../splatEffects/twistSplatModifier";
import { applyVolumetricKaleidoscopeLayout } from "../splatEffects/volumetricKaleidoscopeLayout";
import type { SceneDefinition } from "../types/scene";

export interface SparkSceneProps {
  readonly anchorOffset: SceneAnchorOffset;
  readonly forceHighResolution: boolean;
  readonly forceLowResolution: boolean;
  readonly lodEnabled: boolean;
  readonly onError: (message: string) => void;
  readonly onLoadDuration: (durationMs: number) => void;
  readonly onLoading: (label: string) => void;
  readonly onReady: (metrics: {
    readonly fileSizeBytes: number | null;
    readonly message: string;
    readonly progressPercent: number | null;
    readonly splatCount: number | null;
  }) => void;
  readonly scene: SceneDefinition | null;
  readonly splatEffects: SplatEffectsState;
  readonly webcamHandField: WebcamHandFieldState;
}

export function SparkScene({
  anchorOffset,
  forceHighResolution,
  forceLowResolution,
  lodEnabled,
  onError,
  onLoadDuration,
  onLoading,
  onReady,
  scene,
  splatEffects,
  webcamHandField,
}: SparkSceneProps) {
  const { gl, scene: threeScene } = useThree();
  const anchorGroupRef = useRef<Group | null>(null);
  const effectInstanceRootsRef = useRef<Object3D[]>([]);
  const splatMeshesRef = useRef<SplatMesh[]>([]);
  const splatEffectsRef = useRef(splatEffects.settings);
  const webcamHandSettingsRef = useRef(webcamHandField.settings);
  const twistControlsRef = useRef<ReturnType<typeof createTwistModifierControls> | null>(null);
  const rendererRef = useRef<SparkRenderer | null>(null);
  const activeSourceUrl = scene
    ? selectSceneAssetUrl(scene, { forceHighResolution, forceLowResolution })
    : null;
  const usesRadAsset = Boolean(activeSourceUrl?.endsWith(".rad"));
  const effectiveLod = Boolean(scene?.lod && lodEnabled && (!forceLowResolution || usesRadAsset));
  const splatModifierEnabled =
    splatEffects.settings.mode !== "off" || webcamHandField.settings.enabled;
  const volumetricEnabled = splatEffects.settings.mode === "volumetricKaleidoscope";
  const volumetricInstanceCount = volumetricEnabled
    ? Math.min(
        splatEffects.settings.volumetricKaleidoscope.instanceCount,
        MAX_VOLUMETRIC_KALEIDOSCOPE_INSTANCES,
      )
    : 1;
  const effectivePaged = Boolean(scene?.paged && effectiveLod);

  useEffect(() => {
    const animatedSettings = splatEffects.getAnimatedSettings();
    splatEffectsRef.current = animatedSettings;
    webcamHandSettingsRef.current = webcamHandField.settings;
    twistControlsRef.current?.update(animatedSettings, webcamHandField.settings);
    markSplatMeshesDirty(splatMeshesRef.current);
    if (animatedSettings.mode === "volumetricKaleidoscope") {
      applyVolumetricKaleidoscopeLayout(
        effectInstanceRootsRef.current,
        animatedSettings.volumetricKaleidoscope,
      );
    }
  }, [splatEffects, webcamHandField.settings]);

  useFrame(({ clock }) => {
    const currentSettings = splatEffectsRef.current;
    const currentHandSettings = webcamHandSettingsRef.current;
    if (!currentSettings.timeline.isPlaying && !currentHandSettings.enabled) {
      return;
    }

    const animatedSettings = splatEffects.getAnimatedSettings();
    splatEffectsRef.current = animatedSettings;
    webcamHandSettingsRef.current = webcamHandField.settings;
    twistControlsRef.current?.update(animatedSettings, webcamHandField.settings, clock.elapsedTime);
    markSplatMeshesDirty(splatMeshesRef.current);
    if (animatedSettings.timeline.isPlaying && animatedSettings.mode === "volumetricKaleidoscope") {
      applyVolumetricKaleidoscopeLayout(
        effectInstanceRootsRef.current,
        animatedSettings.volumetricKaleidoscope,
      );
    }
  });

  useEffect(() => {
    const anchorGroup = new Group();
    anchorGroup.name = "MorphLab.SceneAnchor";
    anchorGroupRef.current = anchorGroup;
    threeScene.add(anchorGroup);

    return () => {
      threeScene.remove(anchorGroup);
      anchorGroupRef.current = null;
    };
  }, [threeScene]);

  useEffect(() => {
    const anchorGroup = anchorGroupRef.current;
    if (!anchorGroup) {
      return;
    }

    const rotation = anchorOffsetToRadians(anchorOffset);
    anchorGroup.position.set(anchorOffset.xMeters, anchorOffset.yMeters, anchorOffset.zMeters);
    anchorGroup.quaternion.setFromEuler(
      new Euler(rotation.pitchRadians, rotation.yawRadians, rotation.rollRadians, "YXZ"),
    );
    anchorGroup.scale.setScalar(anchorOffset.sceneScale);
  }, [anchorOffset]);

  useEffect(() => {
    const sparkRenderer = new SparkRenderer({
      renderer: gl,
      maxStdDev: Math.sqrt(4),
      pagedExtSplats: true,
      coneFov0: 70,
      coneFov: 120,
      behindFoveate: 0.2,
      coneFoveate: 0.4,
    });
    sparkRenderer.name = "MorphLab.SparkRenderer";
    rendererRef.current = sparkRenderer;
    threeScene.add(sparkRenderer);

    return () => {
      threeScene.remove(sparkRenderer);
      rendererRef.current = null;
    };
  }, [gl, threeScene]);

  useEffect(() => {
    let active = true;
    const anchorGroup = anchorGroupRef.current;
    if (!scene || !anchorGroup || !activeSourceUrl) {
      return;
    }

    const activeFileName = readFileName(activeSourceUrl);
    onLoading(`${scene.label} (${activeFileName})`);
    const loadStartedAtMs = performance.now();
    const container = new Group();
    container.name = "MorphLab.SplatEffectRoot";
    const twistControls = createTwistModifierControls();
    twistControls.update(splatEffectsRef.current, webcamHandSettingsRef.current);
    twistControlsRef.current = twistControls;

    const meshes = Array.from({ length: volumetricInstanceCount }, (_, index) =>
      createSplatMesh({
        activeSourceUrl,
        effectiveLod,
        effectivePaged,
        index,
        scene,
        splatModifierEnabled,
        twistControls,
        volumetricEnabled,
      }),
    );
    effectInstanceRootsRef.current = meshes.map(({ instanceRoot }) => instanceRoot);
    splatMeshesRef.current = meshes.map(({ mesh }) => mesh);
    if (volumetricEnabled) {
      applyVolumetricKaleidoscopeLayout(
        effectInstanceRootsRef.current,
        splatEffectsRef.current.volumetricKaleidoscope,
      );
    }
    for (const { instanceRoot } of meshes) {
      container.add(instanceRoot);
    }

    void Promise.all([
      ...meshes.map(({ mesh }) => mesh.initialized),
      readSceneAssetMetrics(activeSourceUrl),
    ])
      .then((results) => {
        onLoadDuration(performance.now() - loadStartedAtMs);
        const assetMetrics = results.at(-1) as SceneAssetMetrics;
        if (!active) {
          disposeMeshes(meshes.map(({ mesh }) => mesh));
          return;
        }

        anchorGroup.add(container);
        const splatCount = readSplatCount(meshes[0]?.mesh ?? null);
        onReady({
          fileSizeBytes: assetMetrics.fileSizeBytes,
          message: `Loaded ${activeFileName}.`,
          progressPercent: 100,
          splatCount:
            (splatCount ?? assetMetrics.splatCount) === null
              ? null
              : (splatCount ?? assetMetrics.splatCount ?? 0) * meshes.length,
        });
      })
      .catch((error: unknown) => {
        onLoadDuration(performance.now() - loadStartedAtMs);
        disposeMeshes(meshes.map(({ mesh }) => mesh));
        if (active) {
          onError(error instanceof Error ? error.message : `Failed to load ${scene.label}.`);
        }
      });

    return () => {
      active = false;
      anchorGroup.remove(container);
      effectInstanceRootsRef.current = [];
      splatMeshesRef.current = [];
      twistControlsRef.current = null;
      disposeMeshes(meshes.map(({ mesh }) => mesh));
    };
  }, [
    activeSourceUrl,
    effectiveLod,
    effectivePaged,
    onError,
    onLoadDuration,
    onLoading,
    onReady,
    scene,
    splatModifierEnabled,
    volumetricEnabled,
    volumetricInstanceCount,
  ]);

  return null;
}

function createSplatMesh({
  activeSourceUrl,
  effectiveLod,
  effectivePaged,
  index,
  scene,
  splatModifierEnabled,
  twistControls,
  volumetricEnabled,
}: {
  readonly activeSourceUrl: string;
  readonly effectiveLod: boolean;
  readonly effectivePaged: boolean;
  readonly index: number;
  readonly scene: SceneDefinition;
  readonly splatModifierEnabled: boolean;
  readonly twistControls: ReturnType<typeof createTwistModifierControls>;
  readonly volumetricEnabled: boolean;
}) {
  const mesh = new SplatMesh({
    lod: effectiveLod,
    ...(splatModifierEnabled ? { objectModifier: twistControls.modifier } : {}),
    paged: effectivePaged,
    url: activeSourceUrl,
  });
  mesh.name = `MorphLab.SplatMesh.${index + 1}`;
  mesh.position.set(...scene.transform.position);
  mesh.quaternion.set(...scene.transform.rotationQuaternion).normalize();
  mesh.scale.setScalar(scene.transform.uniformScale);

  if (!volumetricEnabled) {
    return { instanceRoot: mesh, mesh };
  }

  const instanceRoot = new Group();
  instanceRoot.name = `MorphLab.VolumetricKaleidoscope.Instance.${index + 1}`;
  const subjectRoot = new Group();
  subjectRoot.name = `MorphLab.VolumetricKaleidoscope.Subject.${index + 1}`;
  subjectRoot.add(mesh);
  instanceRoot.add(subjectRoot);
  return { instanceRoot, mesh };
}

function disposeMeshes(meshes: readonly SplatMesh[]) {
  for (const mesh of meshes) {
    mesh.dispose();
  }
}

function markSplatMeshesDirty(meshes: readonly SplatMesh[]) {
  for (const mesh of meshes) {
    mesh.updateVersion();
  }
}

interface SceneAssetMetrics {
  readonly fileSizeBytes: number | null;
  readonly splatCount: number | null;
}

async function readSceneAssetMetrics(sourceUrl: string): Promise<SceneAssetMetrics> {
  if (sourceUrl.endsWith(".rad")) {
    const radMetrics = await readRadManifestMetrics(sourceUrl);
    if (radMetrics.fileSizeBytes !== null || radMetrics.splatCount !== null) {
      return radMetrics;
    }
  }

  return {
    fileSizeBytes: await readFileSize(sourceUrl),
    splatCount: null,
  };
}

async function readRadManifestMetrics(sourceUrl: string): Promise<SceneAssetMetrics> {
  const response = await fetch(sourceUrl).catch(() => null);
  if (!response?.ok) {
    return { fileSizeBytes: null, splatCount: null };
  }

  const bytes = await response.arrayBuffer().catch(() => null);
  if (!bytes) {
    return { fileSizeBytes: null, splatCount: null };
  }

  const text = new TextDecoder().decode(bytes);
  const jsonStart = text.indexOf("{");
  const jsonEnd = text.lastIndexOf("}");
  if (jsonStart < 0 || jsonEnd <= jsonStart) {
    return { fileSizeBytes: bytes.byteLength, splatCount: null };
  }

  try {
    const manifest = JSON.parse(text.slice(jsonStart, jsonEnd + 1)) as unknown;
    const chunkBytes = readNestedNumber(manifest, ["allChunkBytes"]);
    const splatCount = readNestedNumber(manifest, ["count"]);
    return {
      fileSizeBytes: chunkBytes === null ? bytes.byteLength : chunkBytes + bytes.byteLength,
      splatCount,
    };
  } catch {
    return { fileSizeBytes: bytes.byteLength, splatCount: null };
  }
}

async function readFileSize(sourceUrl: string): Promise<number | null> {
  const response = await fetch(sourceUrl, { method: "HEAD" }).catch(() => null);
  if (!response?.ok) {
    return null;
  }

  const contentLength = response.headers.get("content-length");
  if (!contentLength) {
    return null;
  }

  const fileSizeBytes = Number(contentLength);
  return Number.isFinite(fileSizeBytes) && fileSizeBytes > 0 ? fileSizeBytes : null;
}

function readSplatCount(mesh: SplatMesh | null): number | null {
  if (!mesh) {
    return null;
  }

  const candidates = [
    readNestedNumber(mesh, ["splats", "lodSplats", "numSplats"]),
    readNestedNumber(mesh, ["splats", "numSplats"]),
    readNestedNumber(mesh, ["packedSplats", "numSplats"]),
    readNestedNumber(mesh, ["extSplats", "numSplats"]),
  ];

  return candidates.find((value) => value !== null && value > 0) ?? null;
}

function readFileName(sourceUrl: string): string {
  return sourceUrl.split("/").pop() ?? sourceUrl;
}

function readNestedNumber(value: unknown, path: readonly string[]): number | null {
  let cursor = value;
  for (const key of path) {
    if (!isRecord(cursor)) {
      return null;
    }
    cursor = cursor[key];
  }

  return typeof cursor === "number" && Number.isFinite(cursor) ? cursor : null;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}
