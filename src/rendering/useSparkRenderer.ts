import { useThree } from "@react-three/fiber";
import { SparkRenderer } from "@sparkjsdev/spark";
import { useEffect } from "react";

const SPARK_RENDERER_NAME = "MorphLab.SparkRenderer";

export function useSparkRenderer(): void {
  const { gl, scene } = useThree();

  useEffect(() => {
    const sparkRenderer = new SparkRenderer({
      renderer: gl,
      maxStdDev: 2,
      pagedExtSplats: true,
      coneFov0: 70,
      coneFov: 120,
      behindFoveate: 0.2,
      coneFoveate: 0.4,
    });
    sparkRenderer.name = SPARK_RENDERER_NAME;
    scene.add(sparkRenderer);

    return () => {
      scene.remove(sparkRenderer);
    };
  }, [gl, scene]);
}
