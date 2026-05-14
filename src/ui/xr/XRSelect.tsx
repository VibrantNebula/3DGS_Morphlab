import type { SceneDefinition } from "../../types/scene";
import { XRButton } from "./XRButton";

export interface XRSelectProps {
  readonly onSelect: (sceneId: string) => void;
  readonly scenes: readonly SceneDefinition[];
  readonly selectedSceneId: string | null;
}

export function XRSelect({ onSelect, scenes, selectedSceneId }: XRSelectProps) {
  return (
    <group>
      {scenes.map((scene, index) => (
        <XRButton
          key={scene.id}
          label={scene.label}
          onActivate={() => onSelect(scene.id)}
          position={[0, -index * 0.19, 0]}
          selected={scene.id === selectedSceneId}
        />
      ))}
    </group>
  );
}
