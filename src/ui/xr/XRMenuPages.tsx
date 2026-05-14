import { Text } from "@react-three/drei";
import { QUEST_TARGET_FPS } from "../../performance/performanceDefaults";
import type { PerformanceDiagnosticsState } from "../../performance/performanceTypes";
import type { SceneAnchorState } from "../../sceneAnchor/sceneAnchorTypes";
import type { SceneDefinition } from "../../types/scene";
import { XRButton } from "./XRButton";
import type { XRMenuState } from "./useXRMenu";

export function MainMenuPage({
  currentScene,
  menu,
  nextScene,
  onAnchor,
  onExitVr,
  onPerformance,
  previousScene,
  statusLabel,
}: {
  readonly currentScene: SceneDefinition | null;
  readonly menu: XRMenuState;
  readonly nextScene: SceneDefinition | null;
  readonly onAnchor: () => void;
  readonly onExitVr: () => void;
  readonly onPerformance: () => void;
  readonly previousScene: SceneDefinition | null;
  readonly statusLabel: string;
}) {
  return (
    <>
      <Text
        anchorX="left"
        anchorY="top"
        color="#d7dfe6"
        fontSize={0.024}
        lineHeight={1.1}
        maxWidth={0.72}
        position={[-0.38, 0.17, 0.02]}
      >
        {compactStatus(statusLabel)}
      </Text>
      <MetricField
        label="Current"
        position={[-0.38, 0.05, 0.03]}
        value={currentScene?.label ?? "None"}
      />
      <MetricField
        label="Prev"
        position={[-0.38, -0.03, 0.03]}
        value={previousScene?.label ?? "None"}
      />
      <MetricField
        label="Next"
        position={[-0.38, -0.11, 0.03]}
        value={nextScene?.label ?? "None"}
      />
      <XRButton
        fontSize={0.024}
        height={0.08}
        label="Previous"
        onActivate={menu.loadPreviousScene}
        position={[-0.28, -0.22, 0.025]}
        width={0.25}
      />
      <XRButton
        fontSize={0.024}
        height={0.08}
        label="Hide"
        onActivate={menu.close}
        position={[0, -0.22, 0.025]}
        width={0.22}
      />
      <XRButton
        fontSize={0.024}
        height={0.08}
        label="Next"
        onActivate={menu.loadNextScene}
        position={[0.28, -0.22, 0.025]}
        width={0.25}
      />
      <XRButton
        fontSize={0.02}
        height={0.075}
        label="Perf"
        onActivate={onPerformance}
        position={[-0.27, -0.32, 0.025]}
        width={0.2}
      />
      <XRButton
        fontSize={0.02}
        height={0.075}
        label="Anchor"
        onActivate={onAnchor}
        position={[0, -0.32, 0.025]}
        width={0.22}
      />
      <XRButton
        fontSize={0.02}
        height={0.075}
        label="Exit VR"
        onActivate={onExitVr}
        position={[0.27, -0.32, 0.025]}
        width={0.2}
      />
    </>
  );
}

export function PerformanceMenuPage({
  onBack,
  performance,
}: {
  readonly onBack: () => void;
  readonly performance: PerformanceDiagnosticsState;
}) {
  const snapshot = performance.snapshot;
  const fpsColor = snapshot.fps >= QUEST_TARGET_FPS ? "#8cffb1" : "#ff6f75";
  return (
    <>
      <MetricField
        color={fpsColor}
        label="FPS"
        position={[-0.38, 0.12, 0.03]}
        value={`${Math.round(snapshot.fps)} / ${snapshot.fps30sAverage.toFixed(1)} avg`}
      />
      <MetricField
        label="Frame"
        position={[-0.38, 0.04, 0.03]}
        value={`${snapshot.frameTimeMs.toFixed(1)} ms`}
      />
      <MetricField
        label="Draw"
        position={[-0.38, -0.04, 0.03]}
        value={`${formatCount(snapshot.drawCalls)} calls`}
      />
      <MetricField
        label="Splats"
        position={[-0.38, -0.12, 0.03]}
        value={`${formatCount(snapshot.mountedSplatAssets)} mounted`}
      />
      <MetricField
        label="Canvas"
        position={[-0.38, -0.2, 0.03]}
        value={`${snapshot.canvasWidth} x ${snapshot.canvasHeight}`}
      />
      <XRButton
        fontSize={0.022}
        height={0.075}
        label="0.75x"
        onActivate={() => performance.setRendererPixelRatio(0.75)}
        position={[-0.28, -0.31, 0.025]}
        width={0.22}
      />
      <XRButton
        fontSize={0.022}
        height={0.075}
        label="1.0x"
        onActivate={() => performance.setRendererPixelRatio(1)}
        position={[0, -0.31, 0.025]}
        width={0.2}
      />
      <XRButton
        fontSize={0.022}
        height={0.075}
        label="Back"
        onActivate={onBack}
        position={[0.28, -0.31, 0.025]}
        width={0.22}
      />
    </>
  );
}

export function AnchorMenuPage({
  onBack,
  sceneAnchor,
}: {
  readonly onBack: () => void;
  readonly sceneAnchor: SceneAnchorState;
}) {
  const offset = sceneAnchor.offset;
  return (
    <>
      <MetricField
        label="XYZ"
        position={[-0.38, 0.1, 0.03]}
        value={`${fixed(offset.xMeters)}, ${fixed(offset.yMeters)}, ${fixed(offset.zMeters)}`}
      />
      <MetricField
        label="YPR"
        position={[-0.38, 0.01, 0.03]}
        value={`${fixed(offset.yawDegrees)}, ${fixed(offset.pitchDegrees)}, ${fixed(offset.rollDegrees)}`}
      />
      <XRButton
        fontSize={0.022}
        height={0.075}
        label="Set Home"
        onActivate={sceneAnchor.requestSetHomeAnchor}
        position={[-0.23, -0.12, 0.025]}
        width={0.32}
      />
      <XRButton
        fontSize={0.022}
        height={0.075}
        label="Reset View"
        onActivate={sceneAnchor.requestResetViewToAnchor}
        position={[0.23, -0.12, 0.025]}
        width={0.32}
      />
      <XRButton
        fontSize={0.022}
        height={0.075}
        label="Reset Anchor"
        onActivate={sceneAnchor.resetAnchor}
        position={[-0.2, -0.25, 0.025]}
        width={0.34}
      />
      <XRButton
        fontSize={0.022}
        height={0.075}
        label="Back"
        onActivate={onBack}
        position={[0.2, -0.25, 0.025]}
        width={0.25}
      />
    </>
  );
}

function MetricField({
  color = "#f3f5f7",
  label,
  position,
  value,
}: {
  readonly color?: string;
  readonly label: string;
  readonly position: [number, number, number];
  readonly value: string;
}) {
  return (
    <group position={position}>
      <Text anchorX="left" anchorY="middle" color="#90a1b2" fontSize={0.021} maxWidth={0.16}>
        {label}
      </Text>
      <Text
        anchorX="left"
        anchorY="middle"
        color={color}
        fontSize={0.025}
        maxWidth={0.5}
        position={[0.18, 0, 0]}
      >
        {value}
      </Text>
    </group>
  );
}

function formatCount(value: number | null): string {
  return value === null ? "unknown" : value.toLocaleString();
}

function compactStatus(value: string): string {
  return value.length > 58 ? `${value.slice(0, 55)}...` : value;
}

function fixed(value: number): string {
  return value.toFixed(2);
}
