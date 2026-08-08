import { useTexture } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import {
  AdditiveBlending,
  BufferAttribute,
  ClampToEdgeWrapping,
  Euler,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  LinearFilter,
  ShaderMaterial,
  type Texture,
} from "three";
import { SCENE_EFFECT_RADIUS_DEFAULT_METERS } from "../config/effectScale";
import { anchorOffsetToRadians } from "../sceneAnchor/sceneAnchorMath";
import type { SceneAnchorOffset } from "../sceneAnchor/sceneAnchorTypes";
import type { SplatEffectsState } from "../splatEffects/splatEffectTypes";
import type { SceneDefinition } from "../types/scene";

export interface MatrixRainGlyphFieldProps {
  readonly anchorOffset: SceneAnchorOffset;
  readonly scene: SceneDefinition | null;
  readonly splatEffects: SplatEffectsState;
}

const MATRIX_GLYPH_ATLAS_GRID = 8;
const MATRIX_GLYPH_SEQUENCE_LENGTH = 57;
const MATRIX_RAIN_COLUMN_COUNT = 84;
const MATRIX_RAIN_ROW_COUNT = 104;
const MATRIX_GLYPH_COUNT = MATRIX_RAIN_COLUMN_COUNT * MATRIX_RAIN_ROW_COUNT;
const MATRIX_GLYPH_TEXTURE_URL = "/assets/effects/matrixcode-msdf.png";

export function MatrixRainGlyphField({
  anchorOffset,
  scene,
  splatEffects,
}: MatrixRainGlyphFieldProps) {
  const materialRef = useRef<ShaderMaterial | null>(null);
  const glyphTexture = useTexture(MATRIX_GLYPH_TEXTURE_URL) as Texture;
  const geometry = useMemo(() => createMatrixRainGeometry(), []);
  const settings = splatEffects.settings;
  const fractal = settings.fractalBreathing;
  const anchorRotation = anchorOffsetToRadians(anchorOffset);
  const anchorRotationEuler = useMemo(
    () =>
      new Euler(
        anchorRotation.pitchRadians,
        anchorRotation.yawRadians,
        anchorRotation.rollRadians,
        "YXZ",
      ),
    [anchorRotation.pitchRadians, anchorRotation.rollRadians, anchorRotation.yawRadians],
  );

  const material = useMemo(() => {
    glyphTexture.generateMipmaps = false;
    glyphTexture.magFilter = LinearFilter;
    glyphTexture.minFilter = LinearFilter;
    glyphTexture.wrapS = ClampToEdgeWrapping;
    glyphTexture.wrapT = ClampToEdgeWrapping;
    glyphTexture.needsUpdate = true;

    return new ShaderMaterial({
      blending: AdditiveBlending,
      depthTest: false,
      depthWrite: false,
      fragmentShader: MATRIX_RAIN_FRAGMENT_SHADER,
      transparent: true,
      uniforms: {
        uAtlas: { value: glyphTexture },
        uAtlasGrid: { value: MATRIX_GLYPH_ATLAS_GRID },
        uBrightness: { value: 1 },
        uColumnCount: { value: MATRIX_RAIN_COLUMN_COUNT },
        uCoverageRadius: { value: SCENE_EFFECT_RADIUS_DEFAULT_METERS },
        uFallSpeed: { value: 1.2 },
        uGlyphDensity: { value: 5.5 },
        uGlyphSequenceLength: { value: MATRIX_GLYPH_SEQUENCE_LENGTH },
        uRaindropLength: { value: 0.75 },
        uRowCount: { value: MATRIX_RAIN_ROW_COUNT },
        uTime: { value: 0 },
      },
      vertexShader: MATRIX_RAIN_VERTEX_SHADER,
    });
  }, [glyphTexture]);

  useFrame(({ clock }) => {
    const uniforms = materialRef.current?.uniforms;
    if (!uniforms) {
      return;
    }

    setUniformValue(uniforms, "uBrightness", 0.3 + Math.max(0, fractal.colorIntensity) * 1.7);
    setUniformValue(uniforms, "uCoverageRadius", fractal.radiusMeters);
    setUniformValue(uniforms, "uFallSpeed", fractal.displacementMeters);
    setUniformValue(uniforms, "uGlyphDensity", Math.max(0.35, Math.abs(fractal.frequency)));
    setUniformValue(uniforms, "uTime", clock.elapsedTime);
  });

  if (!scene || settings.mode !== "matrixRain") {
    return null;
  }

  return (
    <group
      name="MorphLab.MatrixRainGlyphField"
      position={[anchorOffset.xMeters, anchorOffset.yMeters, anchorOffset.zMeters]}
      rotation={anchorRotationEuler}
      scale={anchorOffset.sceneScale}
    >
      <group
        position={scene.transform.position}
        quaternion={scene.transform.rotationQuaternion}
        scale={scene.transform.uniformScale}
      >
        <group position={[fractal.centerX, fractal.centerY, fractal.centerZ]}>
          <mesh frustumCulled={false} geometry={geometry}>
            <primitive attach="material" object={material} ref={materialRef} />
          </mesh>
        </group>
      </group>
    </group>
  );
}

function createMatrixRainGeometry(): InstancedBufferGeometry {
  const geometry = new InstancedBufferGeometry();
  geometry.instanceCount = MATRIX_GLYPH_COUNT;
  geometry.setIndex([0, 1, 2, 0, 2, 3]);
  geometry.setAttribute(
    "position",
    new BufferAttribute(
      new Float32Array([-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0]),
      3,
    ),
  );
  geometry.setAttribute("uv", new BufferAttribute(new Float32Array([0, 0, 1, 0, 1, 1, 0, 1]), 2));

  const gridPositions = new Float32Array(MATRIX_GLYPH_COUNT * 2);
  const columnSeeds = new Float32Array(MATRIX_GLYPH_COUNT);
  const glyphSeeds = new Float32Array(MATRIX_GLYPH_COUNT);
  const sizes = new Float32Array(MATRIX_GLYPH_COUNT);

  // Matrix rain cells stay on a fixed grid; the shader animates illumination through them.
  for (let columnIndex = 0; columnIndex < MATRIX_RAIN_COLUMN_COUNT; columnIndex++) {
    const columnSeed = seededRandom(columnIndex * 5.77 + 19.3);
    for (let rowIndex = 0; rowIndex < MATRIX_RAIN_ROW_COUNT; rowIndex++) {
      const index = columnIndex * MATRIX_RAIN_ROW_COUNT + rowIndex;
      gridPositions[index * 2] = columnIndex;
      gridPositions[index * 2 + 1] = rowIndex;
      columnSeeds[index] = columnSeed;
      glyphSeeds[index] = seededRandom(columnIndex * 23.9 + rowIndex * 17.23 + 1.2);
      sizes[index] = 0.78 + seededRandom(columnIndex * 3.43 + rowIndex * 8.8) * 0.44;
    }
  }

  geometry.setAttribute("instanceGridPosition", new InstancedBufferAttribute(gridPositions, 2));
  geometry.setAttribute("instanceColumnSeed", new InstancedBufferAttribute(columnSeeds, 1));
  geometry.setAttribute("instanceGlyphSeed", new InstancedBufferAttribute(glyphSeeds, 1));
  geometry.setAttribute("instanceSize", new InstancedBufferAttribute(sizes, 1));
  return geometry;
}

function seededRandom(value: number): number {
  return fract(Math.sin(value * 12.9898) * 43758.5453);
}

function fract(value: number): number {
  return value - Math.floor(value);
}

function setUniformValue(uniforms: ShaderMaterial["uniforms"], key: string, value: number) {
  const uniform = uniforms[key];
  if (uniform) {
    uniform.value = value;
  }
}

const MATRIX_RAIN_VERTEX_SHADER = `
  #define PI 3.14159265359
  #define SQRT_2 1.41421356237
  #define SQRT_5 2.2360679775

  attribute vec2 instanceGridPosition;
  attribute float instanceColumnSeed;
  attribute float instanceGlyphSeed;
  attribute float instanceSize;

  uniform float uColumnCount;
  uniform float uCoverageRadius;
  uniform float uFallSpeed;
  uniform float uGlyphDensity;
  uniform float uGlyphSequenceLength;
  uniform float uRaindropLength;
  uniform float uRowCount;
  uniform float uTime;

  varying vec2 vUv;
  varying float vCursor;
  varying float vGlyph;
  varying float vGlyphBrightness;
  varying float vColumnSeed;

  highp float randomFloat(vec2 uv) {
    const highp float a = 12.9898;
    const highp float b = 78.233;
    const highp float c = 43758.5453;
    highp float dt = dot(uv.xy, vec2(a, b));
    highp float sn = mod(dt, PI);
    return fract(sin(sn) * c);
  }

  float wobble(float x) {
    return x + 0.3 * sin(SQRT_2 * x) + 0.2 * sin(SQRT_5 * x);
  }

  float getRainBrightness(float simTime, float columnIndex, float rowIndex) {
    float columnTimeOffset = randomFloat(vec2(columnIndex, 0.0)) * 1000.0;
    float columnSpeedOffset = randomFloat(vec2(columnIndex + 0.1, 0.0)) * 0.5 + 0.5;
    float speedControl = max(uFallSpeed, 0.0);
    float fallSpeed = speedControl <= 0.001
      ? 0.0
      : mix(0.28, 1.45, clamp(speedControl / 4.5, 0.0, 1.0));
    float columnTime = columnTimeOffset + simTime * fallSpeed * columnSpeedOffset;
    float rainTime = (rowIndex * 0.01 + columnTime) / max(uRaindropLength, 0.05);
    return 1.0 - fract(wobble(rainTime));
  }

  void main() {
    float radius = clamp(uCoverageRadius, 8.0, 1000.0);
    float density = max(abs(uGlyphDensity), 0.35);
    float columnIndex = instanceGridPosition.x;
    float rowIndex = instanceGridPosition.y;
    float normalizedColumn = columnIndex / max(uColumnCount - 1.0, 1.0);
    float normalizedRow = rowIndex / max(uRowCount - 1.0, 1.0);
    float columnVisible = step(
      instanceColumnSeed,
      mix(0.42, 1.0, clamp(density / 3.0, 0.0, 1.0))
    );

    float brightness = getRainBrightness(uTime, columnIndex, rowIndex);
    float brightnessBelow = getRainBrightness(uTime, columnIndex, rowIndex - 1.0);
    float cursor = step(brightnessBelow + 0.015, brightness);
    float previousBrightness = getRainBrightness(uTime - 0.035, columnIndex, rowIndex);
    brightness = mix(previousBrightness, brightness, 0.72);

    float x = (normalizedColumn - 0.5) * radius * 1.65;
    float zBand = floor(columnIndex / 2.0);
    float z = (randomFloat(vec2(zBand, 4.2)) - 0.5) * radius * 0.9;
    float y = mix(-radius * 0.68, radius * 0.68, normalizedRow);
    vec3 center = vec3(x, y, z);

    float distantColumn = step(0.975, instanceColumnSeed);
    float scaleBoost = mix(0.68, 1.45, distantColumn);
    float glyphSize = clamp(radius / max(uRowCount, 1.0) * 0.58, 0.08, 1.1) *
      instanceSize *
      scaleBoost;
    vec3 cameraRight = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]);
    vec3 cameraUp = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
    vec3 billboard = center + cameraRight * position.x * glyphSize + cameraUp * position.y * glyphSize * 1.35;

    vUv = uv;
    vColumnSeed = instanceColumnSeed;
    vCursor = cursor * columnVisible;
    vGlyph = mod(
      floor(instanceGlyphSeed * uGlyphSequenceLength) +
        floor(uTime * mix(0.8, 4.8, instanceColumnSeed) + rowIndex * 0.07),
      uGlyphSequenceLength
    );
    vGlyphBrightness = clamp(brightness * columnVisible, 0.0, 1.0);
    gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(billboard, 1.0);
  }
`;

const MATRIX_RAIN_FRAGMENT_SHADER = `
  uniform sampler2D uAtlas;
  uniform float uAtlasGrid;
  uniform float uBrightness;

  varying vec2 vUv;
  varying float vCursor;
  varying float vGlyph;
  varying float vGlyphBrightness;
  varying float vColumnSeed;

  float median(float r, float g, float b) {
    return max(min(r, g), min(max(r, g), b));
  }

  void main() {
    float atlasX = mod(vGlyph, uAtlasGrid);
    float atlasY = uAtlasGrid - floor(vGlyph / uAtlasGrid) - 1.0;
    vec2 atlasUv = (vec2(atlasX, atlasY) + vUv) / uAtlasGrid;
    vec3 msdf = texture2D(uAtlas, atlasUv).rgb;
    float signedDistance = median(msdf.r, msdf.g, msdf.b) - 0.5;
    float alpha = smoothstep(-0.014, 0.014, signedDistance);
    float glow = smoothstep(-0.08, 0.01, signedDistance) * 0.05;
    float visibleRain = smoothstep(0.22, 0.98, vGlyphBrightness);
    float cursorGlow = vCursor * smoothstep(0.35, 1.0, vGlyphBrightness);
    vec3 baseGreen = mix(vec3(0.0, 0.035, 0.003), vec3(0.08, 0.92, 0.04), visibleRain);
    vec3 cursorWhite = vec3(0.86, 1.0, 0.78) * cursorGlow * 1.85;
    vec3 amberGlint = vec3(1.0, 0.5, 0.04) * step(0.94, vColumnSeed) * visibleRain * 0.62;
    float opacity = (alpha * 0.96 + glow) * uBrightness * (0.015 + visibleRain * 0.86 + cursorGlow * 0.95);
    if (opacity < 0.004) {
      discard;
    }
    gl_FragColor = vec4((baseGreen + cursorWhite + amberGlint) * opacity, opacity);
  }
`;
