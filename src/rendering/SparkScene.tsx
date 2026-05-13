import { useThree } from "@react-three/fiber";
import { SparkRenderer, SplatMesh } from "@sparkjsdev/spark";
import { useEffect, useRef } from "react";
import type { SceneDefinition } from "../types/scene";

export interface SparkSceneProps {
  readonly scene: SceneDefinition | null;
}

export function SparkScene({ scene }: SparkSceneProps) {
  const { gl, scene: threeScene } = useThree();
  const rendererRef = useRef<SparkRenderer | null>(null);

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
    rendererRef.current = sparkRenderer;
    threeScene.add(sparkRenderer);

    return () => {
      threeScene.remove(sparkRenderer);
      rendererRef.current = null;
    };
  }, [gl, threeScene]);

  useEffect(() => {
    let active = true;
    if (!scene) {
      return;
    }

    const mesh = new SplatMesh({
      url: scene.sourceUrl,
      lod: scene.lod,
      paged: scene.paged,
    });
    mesh.position.set(...scene.transform.position);
    mesh.quaternion.set(...scene.transform.rotationQuaternion).normalize();
    mesh.scale.setScalar(scene.transform.uniformScale);

    void mesh.initialized.then(() => {
      if (active) {
        threeScene.add(mesh);
      } else {
        mesh.dispose();
      }
    });

    return () => {
      active = false;
      threeScene.remove(mesh);
      mesh.dispose();
    };
  }, [scene, threeScene]);

  return null;
}
