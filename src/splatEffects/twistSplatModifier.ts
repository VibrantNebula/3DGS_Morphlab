import { type GsplatModifier, dyno } from "@sparkjsdev/spark";
import { Vector3 } from "three";
import { LOCAL_EFFECT_RADIUS_DEFAULT_METERS } from "../config/effectScale";
import type { WebcamHandFieldSettings } from "../handTracking/handTrackingTypes";
import { axisToIndex } from "./splatEffectMath";
import type { SplatEffectSettings } from "./splatEffectTypes";

export interface TwistModifierControls {
  readonly modifier: GsplatModifier;
  readonly update: (
    settings: SplatEffectSettings,
    webcamHandField?: WebcamHandFieldSettings,
    runtimeSeconds?: number,
  ) => void;
}

export function createTwistModifierControls(): TwistModifierControls {
  const modeUniform = dyno.dynoInt(0);
  const twistAxisUniform = dyno.dynoInt(1);
  const twistEmitterCountUniform = dyno.dynoFloat(1);
  const twistEmitterRadiusUniform = dyno.dynoFloat(1);
  const twistFalloffUniform = dyno.dynoFloat(2);
  const twistInfluenceRadiusUniform = dyno.dynoFloat(0.75);
  const twistStrengthUniform = dyno.dynoFloat(0);
  const twistCenterUniform = dyno.dynoVec3(new Vector3());
  const debugVisualsUniform = dyno.dynoFloat(0);
  const debugOpacityUniform = dyno.dynoFloat(0.5);
  const debugColorUniform = dyno.dynoVec3(new Vector3(0.15, 0.95, 1));
  const fractalCenterUniform = dyno.dynoVec3(new Vector3());
  const fractalColorIntensityUniform = dyno.dynoFloat(0.7);
  const fractalDebugFieldUniform = dyno.dynoFloat(0);
  const fractalDisplacementUniform = dyno.dynoFloat(0.18);
  const fractalFrequencyUniform = dyno.dynoFloat(1.8);
  const fractalProgressUniform = dyno.dynoFloat(1);
  const fractalRadiusUniform = dyno.dynoFloat(2.5);
  const fractalTimeUniform = dyno.dynoFloat(0);
  const matrixRainActiveAlphaUniform = dyno.dynoFloat(0.82);
  const matrixRainActiveScaleUniform = dyno.dynoFloat(0.72);
  const matrixRainCrawlStrengthUniform = dyno.dynoFloat(0.65);
  const matrixRainDormantAlphaUniform = dyno.dynoFloat(0.08);
  const matrixRainDormantScaleUniform = dyno.dynoFloat(0.18);
  const matrixRainRevealBoostUniform = dyno.dynoFloat(2.2);
  const matrixRainSnowSuppressionUniform = dyno.dynoFloat(0.55);
  const webcamHandCenterUniform = dyno.dynoVec3(new Vector3());
  const webcamHandConfidenceUniform = dyno.dynoFloat(0);
  const webcamHandDisplacementUniform = dyno.dynoFloat(0);
  const webcamHandEnabledUniform = dyno.dynoFloat(0);
  const webcamHandFractalModeUniform = dyno.dynoInt(4);
  const webcamHandGestureInfluenceUniform = dyno.dynoFloat(1);
  const webcamHandOpennessUniform = dyno.dynoFloat(0);
  const webcamHandPinchStrengthUniform = dyno.dynoFloat(0);
  const webcamHandRadiusUniform = dyno.dynoFloat(2.5);
  const webcamHandSecondaryCenterUniform = dyno.dynoVec3(new Vector3());
  const webcamHandSecondaryConfidenceUniform = dyno.dynoFloat(0);
  const webcamHandSecondaryOpennessUniform = dyno.dynoFloat(0);
  const webcamHandSecondaryPinchStrengthUniform = dyno.dynoFloat(0);
  const webcamHandTimeUniform = dyno.dynoFloat(0);

  const modifier = dyno.dynoBlock(
    { gsplat: dyno.Gsplat },
    { gsplat: dyno.Gsplat },
    ({ gsplat }) => {
      if (!gsplat) {
        throw new Error("Spark did not provide a gsplat input for the twist modifier.");
      }

      const deformDyno = new dyno.Dyno({
        globals: () => [
          dyno.unindent(`
            vec2 morphLabTwistPlane(vec2 plane, float longitudinal, float strength) {
              float radius = length(plane);
              if (radius <= 0.00001) {
                return plane;
              }

              float theta = atan(plane.y, plane.x);
              theta = theta + longitudinal * strength * 6.28318530718;
              return vec2(cos(theta), sin(theta)) * radius;
            }

            float morphLabTwistFalloff(vec3 center, vec3 pivot, float influenceRadius, float falloffPower) {
              float safeRadius = max(influenceRadius, 0.0001);
              float distanceToPivot = distance(center, pivot);
              float normalizedDistance = distanceToPivot / safeRadius;
              float softFalloff = 1.0 / (1.0 + pow(normalizedDistance, max(falloffPower, 0.0001)));
              return clamp(softFalloff, 0.0, 1.0);
            }

            vec3 morphLabApplySingleAxisTwist(vec3 center, vec3 pivot, int axis, float strength, float influenceRadius, float falloffPower) {
              float fieldWeight = morphLabTwistFalloff(center, pivot, influenceRadius, falloffPower);
              if (abs(strength) <= 0.00001) {
                return center;
              }

              vec3 p = center - pivot;
              float weightedStrength = strength * fieldWeight;
              if (axis == 0) {
                p.yz = morphLabTwistPlane(p.yz, p.x, weightedStrength);
              } else if (axis == 1) {
                p.xz = morphLabTwistPlane(p.xz, p.y, weightedStrength);
              } else {
                p.xy = morphLabTwistPlane(p.xy, p.z, weightedStrength);
              }
              return p + pivot;
            }

            vec3 morphLabApplyAxisTwist(vec3 center, vec3 pivot, int axis, float strength, float influenceRadius, float falloffPower) {
              if (axis == 3) {
                vec3 p = morphLabApplySingleAxisTwist(center, pivot, 0, strength * 0.32, influenceRadius, falloffPower);
                p = morphLabApplySingleAxisTwist(p, pivot, 1, strength * 0.32, influenceRadius, falloffPower);
                return morphLabApplySingleAxisTwist(p, pivot, 2, strength * 0.32, influenceRadius, falloffPower);
              }
              return morphLabApplySingleAxisTwist(center, pivot, axis, strength, influenceRadius, falloffPower);
            }

            vec3 morphLabEmitterOffset(int axis, float index, float count, float radius) {
              if (count <= 1.0 || radius <= 0.00001) {
                return vec3(0.0);
              }

              float angle = 6.28318530718 * index / count;
              vec2 offset = vec2(cos(angle), sin(angle)) * radius;
              if (axis == 0) {
                return vec3(0.0, offset.x, offset.y);
              }
              if (axis == 1) {
                return vec3(offset.x, 0.0, offset.y);
              }
              return vec3(offset.x, offset.y, 0.0);
            }

            vec3 morphLabNearestEmitterPivot(vec3 center, vec3 pivot, int axis, float count, float radius) {
              vec3 nearestPivot = pivot;
              float nearestDistance = 340282346638528859811704183484516925440.0;

              for (int index = 0; index < 6; index++) {
                if (float(index) >= count) {
                  break;
                }
                vec3 candidate = pivot + morphLabEmitterOffset(axis, float(index), count, radius);
                float distanceToCandidate = distance(center, candidate);
                if (distanceToCandidate < nearestDistance) {
                  nearestDistance = distanceToCandidate;
                  nearestPivot = candidate;
                }
              }
              return nearestPivot;
            }

            vec3 morphLabPalette(float t) {
              vec3 a = vec3(0.5);
              vec3 b = vec3(0.5);
              vec3 c = vec3(1.0);
              vec3 d = vec3(0.263, 0.416, 0.557);
              return a + b * cos(6.28318530718 * (c * t + d));
            }

            float morphLabFractalBreathField(vec3 p, float time, float frequency) {
              vec3 q = p * frequency;
              float total = 0.0;
              float amplitude = 0.58;

              for (int index = 0; index < 4; index++) {
                q = fract(q * 1.55) - 0.5;
                float d = length(q) * exp(-length(p) * 0.18);
                d = abs(sin(d * 8.0 + time));
                total += pow(0.018 / max(d, 0.025), 1.08) * amplitude;
                amplitude *= 0.48;
              }

              return clamp(total, 0.0, 1.0);
            }

            float morphLabFractalFireField(vec3 p, float phase, float frequency) {
              float radius = max(length(p), 0.0001);
              vec3 q = p * max(abs(frequency), 0.15);
              float shell = abs(radius - 0.42);
              float ring = 1.0 - smoothstep(0.035, 0.19, shell);
              float plume = 1.0 - smoothstep(0.18, 0.95, radius);
              float breath = morphLabFractalBreathField(q * 1.45, phase * 0.85, 2.25);
              float turbulence = 0.5 + 0.5 * sin(
                q.x * 8.0 +
                sin(q.y * 5.0 + phase * 1.7) +
                cos(q.z * 6.0 - phase * 1.13)
              );
              float emberBands = 1.0 - smoothstep(
                0.08,
                0.32,
                abs(sin((radius * 10.0 - phase * 1.8) + breath * 2.0))
              );
              return clamp(max(ring * (0.55 + breath * 0.7), plume * turbulence * emberBands * 0.62), 0.0, 1.0);
            }

            vec3 morphLabCurlNoiseVector(vec3 p, float phase, float frequency) {
              vec3 q = p * max(abs(frequency), 0.15);
              vec3 flow = vec3(
                sin(q.y * 2.1 + phase) - cos(q.z * 1.7 - phase * 0.73),
                sin(q.z * 2.0 + phase * 1.11) - cos(q.x * 1.9 + phase * 0.67),
                sin(q.x * 2.2 - phase * 0.83) - cos(q.y * 1.8 + phase)
              );
              vec3 curl = vec3(
                flow.z - flow.y,
                flow.x - flow.z,
                flow.y - flow.x
              );
              return normalize(curl + vec3(0.0001, 0.0002, 0.0003));
            }

            float morphLabPassiveCurlField(vec3 p, float phase, float frequency) {
              float radius = length(p);
              float breath = morphLabFractalBreathField(p * 1.2, phase * 0.62, max(abs(frequency), 0.25));
              float bands = 0.5 + 0.5 * sin(radius * 9.0 + phase * 1.4 + breath * 2.2);
              return clamp(0.35 + 0.65 * bands * (0.45 + 0.55 * breath), 0.0, 1.0);
            }

            float morphLabHash21(vec2 p) {
              return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
            }

            float morphLabValueNoise(vec2 p) {
              vec2 i = floor(p);
              vec2 f = smoothstep(vec2(0.0), vec2(1.0), fract(p));
              float a = morphLabHash21(i);
              float b = morphLabHash21(i + vec2(1.0, 0.0));
              float c = morphLabHash21(i + vec2(0.0, 1.0));
              float d = morphLabHash21(i + vec2(1.0, 1.0));
              return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
            }

            float morphLabFbm2(vec2 p) {
              float total = 0.0;
              float amplitude = 0.55;
              for (int index = 0; index < 4; index++) {
                total += morphLabValueNoise(p) * amplitude;
                p = p * 1.92 + vec2(2.73, -1.87);
                amplitude *= 0.48;
              }
              return total;
            }

            float morphLabMatrixRainWobble(float x) {
              return x + 0.3 * sin(1.41421356237 * x) + 0.2 * sin(2.2360679775 * x);
            }

            float morphLabMatrixRainField(vec3 p, float phase, float frequency) {
              float density = max(abs(frequency), 0.35);
              float columnIndex = floor(p.x * density);
              float rowIndex = floor(p.y * density * 2.8);
              float columnSeed = morphLabHash21(vec2(columnIndex, 0.0));
              float columnVisible = step(0.24, columnSeed);
              float columnSpeed = mix(0.5, 1.0, morphLabHash21(vec2(columnIndex + 0.1, 0.0)));
              float rainTime = (rowIndex * 0.01 + columnSeed * 1000.0 + phase * columnSpeed) / 0.75;
              float brightness = 1.0 - fract(morphLabMatrixRainWobble(rainTime));
              float brightnessBelow = 1.0 - fract(morphLabMatrixRainWobble(((rowIndex - 1.0) * 0.01 + columnSeed * 1000.0 + phase * columnSpeed) / 0.75));
              float cursor = step(brightnessBelow + 0.015, brightness);
              float trail = smoothstep(0.56, 1.0, brightness);
              float cellStripe = 1.0 - smoothstep(0.08, 0.22, abs(fract(p.x * density) - 0.5));
              float depthFade = mix(0.5, 1.0, step(0.52, morphLabHash21(vec2(columnIndex, floor(p.z * density)))));
              return clamp(columnVisible * cellStripe * depthFade * max(cursor, trail * 0.48), 0.0, 1.0);
            }

            float morphLabMatrixHorizontalCrawlField(vec3 p, float phase, float frequency) {
              float density = max(abs(frequency), 0.35);
              float floorBand = smoothstep(-3.0, -0.35, p.y) *
                (1.0 - smoothstep(0.8, 4.2, p.y));
              float scanCoord = p.z * density * 0.28 + p.x * density * 0.08 - phase * 0.22;
              float crawl = 1.0 - fract(morphLabMatrixRainWobble(scanCoord));
              float head = smoothstep(0.9, 1.0, crawl);
              float trail = smoothstep(0.32, 1.0, crawl) * 0.38;
              float rowStripe = 1.0 - smoothstep(
                0.04,
                0.2,
                abs(fract((p.x + p.z * 0.24) * density * 0.82) - 0.5)
              );
              return clamp(floorBand * (head + trail) * mix(0.42, 1.0, rowStripe), 0.0, 1.0);
            }

            vec3 morphLabMatrixRainColor(vec3 sceneColor, float field, float phase, vec3 p) {
              float luminance = dot(sceneColor, vec3(0.2126, 0.7152, 0.0722));
              float warmCode = step(0.88, morphLabHash21(floor(p.xz * 2.1) + floor(p.y + phase)));
              float hotHead = smoothstep(0.72, 1.0, field);
              vec3 greenTrail = mix(vec3(0.0, 0.055, 0.008), vec3(0.12, 0.95, 0.09), field);
              vec3 amberScene = vec3(1.0, 0.52, 0.02) * warmCode * luminance;
              vec3 whiteHead = vec3(0.86, 1.0, 0.82) * hotHead;
              return (greenTrail + amberScene + whiteHead) * (0.4 + luminance * 1.25);
            }

            vec3 morphLabFractalBreathOffset(vec3 p, float field, float phase, float displacement, float frequency) {
              vec3 radialDirection = normalize(p + vec3(0.0001, 0.0002, 0.0003));
              float breath = sin(phase);
              vec3 ripple = vec3(
                sin(p.y * frequency * 2.7 + phase),
                sin(p.z * frequency * 2.1 + phase * 1.17),
                sin(p.x * frequency * 2.4 - phase * 0.91)
              );
              return (radialDirection * breath + ripple * 0.38) * displacement * field;
            }

            vec2 morphLabFoldSquare(vec2 p) {
              for (int index = 0; index < 3; index++) {
                p = abs(fract(p * 1.42) - 0.5);
                p = p.yx * vec2(1.0, -1.0) + vec2(0.08);
              }
              return p;
            }

            vec2 morphLabFoldHex(vec2 p) {
              const vec2 k = vec2(-0.8660254, 0.5);
              for (int index = 0; index < 3; index++) {
                p = abs(fract(p * 1.36) - 0.5);
                p -= 2.0 * min(dot(k, p), 0.0) * k;
                p -= 2.0 * min(p.x, 0.0) * vec2(1.0, 0.0);
              }
              return p;
            }

            float morphLabTruchetField(vec3 p, float phase, float frequency) {
              vec2 cell = floor(p.xz * frequency);
              vec2 uv = fract(p.xz * frequency) - 0.5;
              float flip = step(0.5, fract(sin(dot(cell, vec2(12.9898, 78.233))) * 43758.5453));
              uv.x *= mix(1.0, -1.0, flip);
              float arcA = abs(length(uv + vec2(0.5, 0.5)) - 0.5);
              float arcB = abs(length(uv - vec2(0.5, 0.5)) - 0.5);
              float maze = 1.0 - smoothstep(0.025, 0.12, min(arcA, arcB));
              return clamp(maze + 0.25 * sin(p.y * frequency * 2.0 + phase), 0.0, 1.0);
            }

            float morphLabDomainWarpField(vec3 p, float phase, float frequency) {
              vec3 q = p * frequency;
              for (int index = 0; index < 3; index++) {
                q += 0.45 * sin(q.yzx * 1.7 + phase + float(index));
              }
              return 0.5 + 0.5 * sin(q.x + sin(q.y) + cos(q.z) + phase);
            }

            float morphLabTunnelField(vec3 p, float phase, float frequency) {
              float radius = max(length(p.xz), 0.0001);
              float angle = atan(p.z, p.x);
              vec2 tunnel = vec2(log(radius) * frequency - phase * 0.22, angle * 3.0 + p.y * 0.35);
              vec2 cell = abs(fract(tunnel) - 0.5);
              float rings = 1.0 - smoothstep(0.08, 0.24, min(cell.x, cell.y));
              return clamp(rings, 0.0, 1.0);
            }

            float morphLabCircleStroke(vec2 p, vec2 center, float radius, float width) {
              return 1.0 - smoothstep(width, width * 2.2, abs(length(p - center) - radius));
            }

            float morphLabBoxStroke(vec2 p, vec2 halfSize, float width) {
              vec2 d = abs(p) - halfSize;
              float outsideDistance = length(max(d, 0.0));
              float insideDistance = min(max(d.x, d.y), 0.0);
              return 1.0 - smoothstep(width, width * 2.2, abs(outsideDistance + insideDistance));
            }

            float morphLabFlowerOfLifeField(vec3 p, float phase, float frequency) {
              vec2 q = fract(p.xz * frequency + 0.5) - 0.5;
              float field = morphLabCircleStroke(q, vec2(0.0), 0.31, 0.025);
              for (int index = 0; index < 6; index++) {
                float angle = 6.28318530718 * float(index) / 6.0 + phase * 0.04;
                vec2 center = vec2(cos(angle), sin(angle)) * 0.31;
                field = max(field, morphLabCircleStroke(q, center, 0.31, 0.02));
                field = max(field, 0.62 * morphLabCircleStroke(q, center * 0.5, 0.155, 0.016));
              }
              return clamp(field + 0.18 * sin(p.y * frequency * 1.7 + phase), 0.0, 1.0);
            }

            float morphLabSierpinskiField(vec3 p, float phase, float frequency) {
              vec2 q = p.xz * frequency;
              q.x += 0.35 * p.y;
              for (int index = 0; index < 5; index++) {
                q = abs(fract(q) - 0.5) * 2.0;
                if (q.x + q.y > 1.0) {
                  q = 1.0 - q.yx;
                }
                q *= 1.55;
              }
              float mirror = abs(sin(atan(p.z, p.x) * 6.0 + phase * 0.35));
              return clamp((1.0 - length(q - 0.5) * 1.7) * mirror, 0.0, 1.0);
            }

            float morphLabApollonianField(vec3 p, float phase, float frequency) {
              vec2 q = fract(p.xz * frequency + 0.5) - 0.5;
              float field = morphLabCircleStroke(q, vec2(0.0), 0.38, 0.018);
              float scale = 0.5;
              for (int index = 0; index < 4; index++) {
                vec2 offset = vec2(cos(float(index) * 1.57079632679), sin(float(index) * 1.57079632679)) * 0.19;
                field = max(field, morphLabCircleStroke(q, offset, 0.19 * scale + 0.06, 0.014));
                scale *= 0.62;
              }
              field = max(field, morphLabCircleStroke(q, vec2(0.0), 0.12 + 0.02 * sin(phase), 0.012));
              return clamp(field, 0.0, 1.0);
            }

            float morphLabKochHexField(vec3 p, float phase, float frequency) {
              vec2 q = morphLabFoldHex(p.xz * frequency + phase * 0.03);
              float edgeA = abs(q.y - 0.29);
              float edgeB = abs(q.x * 0.8660254 + q.y * 0.5 - 0.29);
              float edgeC = abs(q.x * 0.8660254 - q.y * 0.5 - 0.12);
              float snow = 1.0 - smoothstep(0.015, 0.07, min(edgeA, min(edgeB, edgeC)));
              return clamp(snow + 0.35 * morphLabFractalBreathField(vec3(q, p.y * 0.1), phase, 2.0), 0.0, 1.0);
            }

            float morphLabSquareTempleField(vec3 p, float phase, float frequency) {
              vec2 q = fract(p.xz * frequency + 0.5) - 0.5;
              float field = 0.0;
              float scale = 0.42;
              for (int index = 0; index < 5; index++) {
                vec2 rotated = vec2(q.x + q.y, q.x - q.y) * 0.70710678;
                field = max(field, morphLabBoxStroke(mix(q, rotated, mod(float(index), 2.0)), vec2(scale), 0.012));
                q = abs(q) * 1.45 - 0.23;
                scale *= 0.68;
              }
              return clamp(field + 0.18 * sin((p.x + p.y + p.z) * frequency + phase), 0.0, 1.0);
            }

            float morphLabApollonianFlowerField(vec3 p, float phase, float frequency) {
              float flower = morphLabFlowerOfLifeField(p, phase, frequency);
              float apollonian = morphLabApollonianField(p * 1.18, phase, frequency * 1.35);
              return clamp(max(flower, apollonian * 0.9), 0.0, 1.0);
            }

            float morphLabOvalNetField(vec3 p, float phase, float frequency) {
              vec2 q = fract(p.xz * frequency + 0.5) - 0.5;
              float breath = 0.08 * sin(phase + length(p) * 3.0);
              float eye = 1.0 - smoothstep(0.035, 0.09, abs(length(q / vec2(1.0, 0.48 + breath)) - 0.28));
              float pupil = 1.0 - smoothstep(0.035, 0.1, length(q));
              float veins = 1.0 - smoothstep(0.015, 0.055, abs(sin((q.x + q.y) * 28.0 + phase)));
              float nodes = 1.0 - smoothstep(0.02, 0.075, length(abs(q) - vec2(0.28, 0.12)));
              return clamp(max(max(eye, pupil * 0.8), max(veins * 0.35, nodes)), 0.0, 1.0);
            }

            float morphLabRadialBloomField(vec3 p, float phase, float frequency) {
              float radius = max(length(p.xz), 0.0001);
              float angle = atan(p.z, p.x);
              float zoom = log(radius + 0.02) * frequency - phase * 0.22;
              float petals = abs(sin(angle * 18.0 + sin(zoom * 2.0) + phase));
              float rings = abs(sin(zoom * 8.0 + phase));
              return clamp(pow(1.0 - petals * rings, 2.2), 0.0, 1.0);
            }

            float morphLabRibbonLatticeField(vec3 p, float phase, float frequency) {
              vec2 q = morphLabFoldHex(p.xz * frequency + phase * 0.04);
              float ribbon = 1.0 - smoothstep(0.035, 0.12, abs(q.y - 0.16 * sin(q.x * 18.0 + phase)));
              float scales = 1.0 - smoothstep(0.025, 0.08, abs(sin((q.x + q.y) * 20.0 - phase)));
              float vines = 1.0 - smoothstep(0.025, 0.11, abs(q.x + 0.22 * sin(q.y * 12.0 + phase)));
              return clamp(max(ribbon, max(scales * 0.45, vines * 0.55)), 0.0, 1.0);
            }

            float morphLabPersianCarpetField(vec3 p, float phase, float frequency) {
              vec2 q = p.xz * frequency;
              q += 0.16 * sin(q.yx * 2.7 + phase);
              vec2 tile = abs(fract(q + 0.5) - 0.5);
              float border = 1.0 - smoothstep(0.015, 0.075, min(tile.x, tile.y));
              float medallion = morphLabCircleStroke(tile, vec2(0.25), 0.19 + 0.03 * sin(phase), 0.018);
              float arabesque = 1.0 - smoothstep(0.025, 0.08, abs(sin((tile.x * tile.y) * 95.0 + phase)));
              return clamp(max(border, max(medallion, arabesque * 0.55)), 0.0, 1.0);
            }

            float morphLabGeometricGlyphField(vec3 p, float phase, float frequency) {
              vec2 q = abs(fract(p.xz * frequency + 0.5) - 0.5);
              float mask = morphLabBoxStroke(q - vec2(0.18, 0.05), vec2(0.18, 0.28), 0.02);
              float eyes = morphLabCircleStroke(q, vec2(0.16, 0.12), 0.07, 0.018);
              float halo = morphLabCircleStroke(q, vec2(0.0, 0.0), 0.42, 0.018);
              float glyph = 1.0 - smoothstep(0.02, 0.08, abs(q.x - 0.28 * sin(q.y * 9.0 + phase)));
              return clamp(max(max(mask, eyes), max(halo * 0.7, glyph * 0.55)), 0.0, 1.0);
            }

            float morphLabRadialRibbonCarpetField(vec3 p, float phase, float frequency) {
              float radialBloom = morphLabRadialBloomField(p, phase, frequency);
              float ribbon = morphLabRibbonLatticeField(p * 1.18, phase, frequency * 1.15);
              float carpet = morphLabPersianCarpetField(p * 0.9, phase, frequency * 0.85);
              return clamp(max(radialBloom * 0.85, max(ribbon * 0.75, carpet * 0.7)), 0.0, 1.0);
            }

            float morphLabRegularPolygonStroke(vec2 p, int sides, float radius, float width, float rotation) {
              float angle = atan(p.y, p.x) + rotation;
              float sector = 6.28318530718 / float(sides);
              float distanceToEdge = cos(floor(0.5 + angle / sector) * sector - angle) * length(p);
              return 1.0 - smoothstep(width, width * 2.2, abs(distanceToEdge - radius));
            }

            float morphLabRhombusStroke(vec2 p, float width) {
              p = abs(p);
              float edgeA = abs(p.x * 0.80901699 + p.y * 0.58778525 - 0.34);
              float edgeB = abs(p.x * 0.80901699 - p.y * 0.58778525 - 0.1);
              return 1.0 - smoothstep(width, width * 2.2, min(edgeA, edgeB));
            }

            float morphLabBowTieStroke(vec2 p, float width) {
              vec2 q = abs(p);
              float crossingA = abs(q.y - q.x * 0.72);
              float crossingB = abs(q.y + q.x * 0.72 - 0.38);
              float waist = morphLabCircleStroke(q, vec2(0.0), 0.14, width);
              return clamp(max(1.0 - smoothstep(width, width * 2.2, min(crossingA, crossingB)), waist), 0.0, 1.0);
            }

            float morphLabElongatedHexStroke(vec2 p, float width) {
              p.x *= 0.72;
              float hex = morphLabRegularPolygonStroke(p, 6, 0.34, width, 0.52359878);
              float spine = 1.0 - smoothstep(width, width * 2.2, abs(p.y));
              return clamp(max(hex, spine * 0.42), 0.0, 1.0);
            }

            float morphLabGirihField(int mode, vec3 p, float phase, float frequency) {
              vec2 q = fract(p.xz * frequency + 0.5) - 0.5;
              q += 0.08 * sin(q.yx * 5.0 + phase);
              float line = 0.018;
              if (mode == 22) {
                return morphLabRegularPolygonStroke(q, 10, 0.38, line, phase * 0.03);
              }
              if (mode == 23) {
                return morphLabRegularPolygonStroke(q, 5, 0.34, line, phase * 0.05);
              }
              if (mode == 24) {
                return morphLabRhombusStroke(q, line);
              }
              if (mode == 25) {
                return morphLabBowTieStroke(q, line);
              }
              if (mode == 26) {
                return morphLabElongatedHexStroke(q, line);
              }
              float selector = mod(floor((p.x + p.z) * frequency), 5.0);
              float decagon = morphLabRegularPolygonStroke(q, 10, 0.38, line, phase * 0.03);
              float pentagon = morphLabRegularPolygonStroke(q, 5, 0.34, line, phase * 0.05);
              float rhombus = morphLabRhombusStroke(q, line);
              float bowTie = morphLabBowTieStroke(q, line);
              float elongatedHex = morphLabElongatedHexStroke(q, line);
              return selector < 1.0 ? decagon : selector < 2.0 ? pentagon : selector < 3.0 ? rhombus : selector < 4.0 ? bowTie : elongatedHex;
            }

            float morphLabWallpaperField(int mode, vec3 p, float phase, float frequency) {
              vec2 q = p.xz * frequency;
              vec2 cell = fract(q + 0.5) - 0.5;
              vec2 mirrorCell = abs(cell);
              float line = 0.018;

              float p4m = max(
                morphLabBoxStroke(mirrorCell, vec2(0.34), line),
                1.0 - smoothstep(line, line * 2.2, min(abs(mirrorCell.x - mirrorCell.y), abs(mirrorCell.x + mirrorCell.y - 0.5)))
              );
              float p6m = max(
                morphLabRegularPolygonStroke(morphLabFoldHex(q * 0.58 + phase * 0.02), 6, 0.32, line, 0.52359878),
                morphLabFlowerOfLifeField(p * 0.78, phase, frequency)
              );
              float pmm = max(
                1.0 - smoothstep(line, line * 2.2, min(abs(cell.x), abs(cell.y))),
                morphLabBoxStroke(cell, vec2(0.42, 0.24), line)
              );
              float cmm = max(
                morphLabRhombusStroke(vec2(cell.x + cell.y, cell.x - cell.y) * 0.70710678, line),
                morphLabCircleStroke(mirrorCell, vec2(0.25), 0.18, line)
              );
              float p4g = max(
                morphLabBoxStroke(cell + 0.12 * sin(cell.yx * 8.0 + phase), vec2(0.36), line),
                1.0 - smoothstep(line, line * 2.2, abs(cell.x + cell.y + 0.22 * sin(phase)))
              );
              float p3m1 = max(
                morphLabSierpinskiField(p * 0.95, phase, frequency),
                morphLabRegularPolygonStroke(morphLabFoldHex(q * 0.5), 3, 0.31, line, phase * 0.03)
              );

              if (mode == 28) {
                return clamp(p4m, 0.0, 1.0);
              }
              if (mode == 29) {
                return clamp(p6m, 0.0, 1.0);
              }
              if (mode == 30) {
                return clamp(pmm, 0.0, 1.0);
              }
              if (mode == 31) {
                return clamp(cmm, 0.0, 1.0);
              }
              if (mode == 32) {
                return clamp(p4g, 0.0, 1.0);
              }
              if (mode == 33) {
                return clamp(p3m1, 0.0, 1.0);
              }
              return clamp(max(p6m * 0.85, max(p4m * 0.75, max(cmm * 0.65, p3m1 * 0.55))), 0.0, 1.0);
            }

            float morphLabArabicStarField(int mode, vec3 p, float phase, float frequency) {
              vec2 q = fract(p.xz * frequency + 0.5) - 0.5;
              float radius = max(length(q), 0.0001);
              float angle = atan(q.y, q.x);
              float points = 8.0;
              if (mode == 36) {
                points = 10.0;
              } else if (mode == 37) {
                points = 12.0;
              } else if (mode == 38) {
                points = 16.0;
              }

              float starRadius = 0.27 + 0.11 * abs(cos(angle * points * 0.5 + phase * 0.06));
              float star = 1.0 - smoothstep(0.018, 0.06, abs(radius - starRadius));
              float rosette = morphLabCircleStroke(q, vec2(0.0), 0.36, 0.018);
              float spokes = 1.0 - smoothstep(0.018, 0.07, abs(sin(angle * points + phase * 0.08)) * radius);
              float polygon = morphLabRegularPolygonStroke(q, int(points), 0.33, 0.016, phase * 0.02);
              float recursive = morphLabRegularPolygonStroke(q * 1.75, int(points * 0.5), 0.33, 0.014, -phase * 0.025);

              if (mode == 39) {
                vec2 qTwelve = fract(p.xz * frequency * 0.92 + 0.5) - 0.5;
                float radiusTwelve = max(length(qTwelve), 0.0001);
                float angleTwelve = atan(qTwelve.y, qTwelve.x);
                float twelve = max(
                  1.0 - smoothstep(0.018, 0.06, abs(radiusTwelve - (0.27 + 0.11 * abs(cos(angleTwelve * 6.0 + phase * 0.06))))),
                  morphLabRegularPolygonStroke(qTwelve, 12, 0.33, 0.016, phase * 0.02)
                );

                vec2 qSixteen = fract(p.xz * frequency * 1.18 + 0.5) - 0.5;
                float radiusSixteen = max(length(qSixteen), 0.0001);
                float angleSixteen = atan(qSixteen.y, qSixteen.x);
                float sixteen = max(
                  1.0 - smoothstep(0.018, 0.06, abs(radiusSixteen - (0.27 + 0.11 * abs(cos(angleSixteen * 8.0 + phase * 0.06))))),
                  morphLabRegularPolygonStroke(qSixteen, 16, 0.33, 0.016, phase * 0.02)
                );

                float eight = max(max(star, rosette * 0.7), max(spokes * 0.5, polygon));
                return clamp(max(eight * 0.72, max(twelve * 0.85, sixteen * 0.62)), 0.0, 1.0);
              }
              return clamp(max(max(star, rosette * 0.7), max(spokes * 0.5, max(polygon, recursive * 0.5))), 0.0, 1.0);
            }

            float morphLabDeepFractalSplatField(int mode, vec3 p, float phase, float frequency) {
              float f = max(abs(frequency), 0.15);
              vec3 q3 = p * (1.35 + f * 0.18);
              vec2 q = q3.xz;
              float radius = max(length(q3), 0.0001);
              float planarRadius = max(length(q), 0.0001);
              float angle = atan(q.y, q.x);
              float field = 0.0;

              if (mode == 43) {
                vec3 z = q3;
                float orbit = 8.0;
                for (int index = 0; index < 4; index++) {
                  orbit = min(orbit, length(z));
                  z = abs(z) / max(dot(z, z), 0.08) - vec3(0.6, 0.48, 0.72);
                }
                field = 1.0 - smoothstep(0.1, 1.2, orbit);
              } else if (mode == 44) {
                vec3 z = abs(fract(q3 * 0.72 + 0.5) - 0.5);
                for (int index = 0; index < 4; index++) {
                  z = abs(z) * 2.35 - vec3(0.62);
                }
                field = 1.0 - smoothstep(0.035, 0.38, min(min(abs(z.x), abs(z.y)), abs(z.z)));
              } else if (mode == 45) {
                vec2 z = q * 0.74;
                float trap = 6.0;
                for (int index = 0; index < 6; index++) {
                  z = vec2(z.x * z.x - z.y * z.y, 2.0 * z.x * z.y) + vec2(-0.72 + 0.1 * sin(phase), 0.29);
                  trap = min(trap, abs(length(z) - 0.74));
                }
                field = 1.0 - smoothstep(0.01, 0.18, trap);
              } else if (mode == 46) {
                field = 0.5 + 0.5 * sin((q.x / planarRadius + q.y / (abs(q3.y) + 0.35)) * 8.0 + phase + radius * 4.0);
              } else if (mode == 47) {
                field = max(max(
                  1.0 - smoothstep(0.08, 0.22, abs(sin(q3.x * 5.0 + phase))),
                  1.0 - smoothstep(0.08, 0.22, abs(sin(q3.y * 5.0 - phase)))
                ), 1.0 - smoothstep(0.08, 0.22, abs(sin(q3.z * 5.0 + phase * 0.7))));
              } else if (mode == 48) {
                vec2 z = vec2(0.1, 0.0);
                for (int index = 0; index < 5; index++) {
                  z = vec2(sin(z.y * 2.2 + q.x), cos(z.x * 1.9 - q.y)) + q * 0.18;
                }
                field = 0.5 + 0.5 * sin(length(z) * 7.0 + phase);
              } else if (mode == 49) {
                float a = 3.72 + sin(q.x + phase) * 0.3;
                float b = 2.91 + cos(q.y - phase) * 0.4;
                float x = fract(sin(q.x * a) * 437.3);
                field = 0.5 + 0.5 * sin((x * b + q3.y) * 12.0);
              } else if (mode == 50) {
                vec2 cell = floor(q * 3.0);
                vec2 local = fract(q * 3.0) - 0.5;
                float nearest = 8.0;
                for (int x = -1; x <= 1; x++) {
                  for (int y = -1; y <= 1; y++) {
                    vec2 offset = vec2(float(x), float(y));
                    vec2 point = offset + vec2(
                      morphLabHash21(cell + offset),
                      morphLabHash21(cell + offset + 11.3)
                    ) - local;
                    nearest = min(nearest, length(point));
                  }
                }
                field = 1.0 - smoothstep(0.08, 0.48, nearest);
              } else if (mode == 51) {
                float ridges = 1.0 - abs(2.0 * morphLabFbm2(q * 1.8 + phase * 0.08) - 1.0);
                field = pow(ridges, 2.25);
              } else if (mode == 52) {
                vec2 warp = vec2(
                  morphLabFbm2(q + phase * 0.15),
                  morphLabFbm2(q.yx - phase * 0.12)
                );
                field = 0.5 + 0.5 * sin((q.x + warp.x * 2.0) * 5.0 + (q.y + warp.y * 2.0) * 4.0);
              } else if (mode == 53) {
                field = 0.5 + 0.5 * cos(radius * 8.0 + sin(angle * 4.0 + phase) * 3.0 + q3.y * 2.0);
              } else if (mode == 54) {
                float torus = abs(length(q) - (0.55 + 0.12 * sin(q3.y * 3.0 + phase)));
                field = 1.0 - smoothstep(0.03, 0.18, abs(sin(torus * 24.0 + angle * 5.0)));
              } else if (mode == 55) {
                field = 0.5 + 0.5 * sin(q.x * 7.0 + morphLabFbm2(q * 2.0 + phase * 0.1) * 5.0 + q3.y * 2.0);
              } else if (mode == 56) {
                vec2 c = abs(fract(q * 4.0 + phase * 0.03) - 0.5);
                field = 1.0 - smoothstep(0.03, 0.25, max(c.x, c.y));
              } else if (mode == 57) {
                field = 0.5 + 0.5 * sin(q.x * 9.0 + phase) * cos(q.y * 11.0 - phase * 1.2);
              } else if (mode == 58) {
                float n = floor(planarRadius * 18.0 + phase * 2.0);
                float golden = n * 2.399963;
                field = 1.0 - smoothstep(0.015, 0.14, abs(sin(angle - golden) * planarRadius));
              } else if (mode == 59) {
                vec2 c = fract(q * 3.0);
                field = step(0.66, max(c.x, c.y)) * (1.0 - smoothstep(0.0, 1.8, radius));
              } else if (mode == 60) {
                vec2 z = q;
                for (int index = 0; index < 5; index++) {
                  z = abs(z) / max(dot(z, z), 0.22) - vec2(0.76, 0.54);
                }
                field = 0.5 + 0.5 * sin(length(z) * 4.0 + phase);
              } else if (mode == 61) {
                field = 0.5 + 0.5 * sin(sin(q.x * 3.0 + phase) * 5.0 + cos(q.y * 4.0 - phase) * 4.0 + q3.y);
              } else if (mode == 62) {
                vec2 a = vec2(morphLabFbm2(q + phase * 0.07), morphLabFbm2(q.yx - phase * 0.09));
                vec2 b = vec2(morphLabFbm2(q * 1.7 - a), morphLabFbm2(q.yx * 1.7 + a));
                field = smoothstep(0.25, 0.85, length(a - b));
              } else if (mode == 63) {
                vec2 c = fract(q * 5.0) - 0.5;
                field = 1.0 - smoothstep(0.08, 0.18, abs(min(abs(c.x), abs(c.y)) - 0.12 * morphLabFbm2(q * 2.0)));
              } else if (mode == 64) {
                field = smoothstep(0.18, 0.95, morphLabFbm2(q * 2.5 + vec2(phase * 0.08, -phase * 0.05)));
              } else if (mode == 65) {
                field = 0.5 + 0.5 * sin(log(radius + 0.04) * 11.0 + angle * 9.0 + phase * 1.6);
              } else if (mode == 66) {
                vec2 folded = abs(fract(q * 2.0 + 0.5) - 0.5);
                field = max(
                  morphLabCircleStroke(folded, vec2(0.0), 0.28, 0.035),
                  0.5 + 0.5 * sin(morphLabFbm2(folded * 8.0) * 9.0 + phase)
                );
              } else if (mode == 67) {
                vec2 z = q * 0.6;
                float trap = 7.0;
                for (int index = 0; index < 5; index++) {
                  z = abs(z) / max(dot(z, z), 0.18) - vec2(0.54 + 0.1 * sin(phase), 0.48);
                  trap = min(trap, abs(length(z) - 0.42));
                }
                field = 1.0 - smoothstep(0.02, 0.22, trap);
              }
              return clamp(field, 0.0, 1.0);
            }

            float morphLabTessellationField(int mode, vec3 p, float phase, float frequency) {
              if (mode == 5) {
                vec2 folded = morphLabFoldSquare(p.xz * frequency + phase * 0.08);
                return clamp(1.0 - length(folded) * 2.1 + 0.25 * sin(p.y * frequency + phase), 0.0, 1.0);
              }
              if (mode == 6) {
                vec2 folded = morphLabFoldHex(p.xz * frequency + phase * 0.07);
                return clamp(1.0 - length(folded) * 2.4 + 0.22 * cos(p.y * frequency - phase), 0.0, 1.0);
              }
              if (mode == 7) {
                return morphLabTruchetField(p, phase, frequency);
              }
              if (mode == 8) {
                return morphLabDomainWarpField(p, phase, frequency);
              }
              if (mode == 9) {
                return morphLabTunnelField(p, phase, frequency);
              }
              if (mode == 10) {
                return morphLabFlowerOfLifeField(p, phase, frequency);
              }
              if (mode == 11) {
                return morphLabSierpinskiField(p, phase, frequency);
              }
              if (mode == 12) {
                return morphLabApollonianField(p, phase, frequency);
              }
              if (mode == 13) {
                return morphLabKochHexField(p, phase, frequency);
              }
              if (mode == 14) {
                return morphLabSquareTempleField(p, phase, frequency);
              }
              if (mode == 15) {
                return morphLabApollonianFlowerField(p, phase, frequency);
              }
              if (mode == 16) {
                return morphLabOvalNetField(p, phase, frequency);
              }
              if (mode == 17) {
                return morphLabRadialBloomField(p, phase, frequency);
              }
              if (mode == 18) {
                return morphLabRibbonLatticeField(p, phase, frequency);
              }
              if (mode == 19) {
                return morphLabPersianCarpetField(p, phase, frequency);
              }
              if (mode == 20) {
                return morphLabGeometricGlyphField(p, phase, frequency);
              }
              if (mode == 21) {
                return morphLabRadialRibbonCarpetField(p, phase, frequency);
              }
              if (mode >= 22 && mode <= 27) {
                return morphLabGirihField(mode, p, phase, frequency);
              }
              if (mode >= 28 && mode <= 34) {
                return morphLabWallpaperField(mode, p, phase, frequency);
              }
              if (mode >= 35 && mode <= 39) {
                return morphLabArabicStarField(mode, p, phase, frequency);
              }
              if (mode == 40) {
                return morphLabFractalFireField(p, phase, frequency);
              }
              if (mode == 41) {
                return morphLabPassiveCurlField(p, phase, frequency);
              }
              if (mode == 42) {
                return morphLabMatrixRainField(p, phase, frequency);
              }
              if (mode >= 43 && mode <= 67) {
                return morphLabDeepFractalSplatField(mode, p, phase, frequency);
              }
              return morphLabTunnelField(p, phase, frequency);
            }

            vec3 morphLabTessellationOffset(vec3 p, float field, float phase, float displacement, float frequency) {
              vec3 direction = normalize(vec3(
                sin(p.y * frequency + phase),
                cos(p.z * frequency * 1.3 - phase),
                sin(p.x * frequency * 1.1 + phase * 0.7)
              ) + normalize(p + vec3(0.0001)) * 0.7);
              return direction * displacement * field;
            }
          `),
        ],
        inTypes: {
          debugColor: "vec3",
          debugOpacity: "float",
          debugVisuals: "float",
          fractalCenter: "vec3",
          fractalColorIntensity: "float",
          fractalDebugField: "float",
          fractalDisplacement: "float",
          fractalFrequency: "float",
          fractalProgress: "float",
          fractalRadius: "float",
          fractalTime: "float",
          gsplat: dyno.Gsplat,
          matrixRainActiveAlpha: "float",
          matrixRainActiveScale: "float",
          matrixRainCrawlStrength: "float",
          matrixRainDormantAlpha: "float",
          matrixRainDormantScale: "float",
          matrixRainRevealBoost: "float",
          matrixRainSnowSuppression: "float",
          mode: "int",
          twistAxis: "int",
          twistCenter: "vec3",
          twistEmitterCount: "float",
          twistEmitterRadius: "float",
          twistFalloff: "float",
          twistInfluenceRadius: "float",
          twistStrength: "float",
          webcamHandCenter: "vec3",
          webcamHandConfidence: "float",
          webcamHandDisplacement: "float",
          webcamHandEnabled: "float",
          webcamHandFractalMode: "int",
          webcamHandGestureInfluence: "float",
          webcamHandOpenness: "float",
          webcamHandPinchStrength: "float",
          webcamHandRadius: "float",
          webcamHandSecondaryCenter: "vec3",
          webcamHandSecondaryConfidence: "float",
          webcamHandSecondaryOpenness: "float",
          webcamHandSecondaryPinchStrength: "float",
          webcamHandTime: "float",
        },
        outTypes: { gsplat: dyno.Gsplat },
        statements: ({ inputs, outputs }) =>
          dyno.unindentLines(`
          ${outputs.gsplat} = ${inputs.gsplat};

          if (${inputs.mode} == 1) {
            vec3 originalColor = ${inputs.gsplat}.rgba.rgb;
            vec3 twistPivot = morphLabNearestEmitterPivot(
              ${inputs.gsplat}.center,
              ${inputs.twistCenter},
              ${inputs.twistAxis},
              ${inputs.twistEmitterCount},
              ${inputs.twistEmitterRadius}
            );
            float fieldWeight = morphLabTwistFalloff(
              ${inputs.gsplat}.center,
              twistPivot,
              ${inputs.twistInfluenceRadius},
              ${inputs.twistFalloff}
            );
            ${outputs.gsplat}.center = morphLabApplyAxisTwist(
              ${inputs.gsplat}.center,
              twistPivot,
              ${inputs.twistAxis},
              ${inputs.twistStrength},
              ${inputs.twistInfluenceRadius},
              ${inputs.twistFalloff}
            );

            ${outputs.gsplat}.rgba.rgb = mix(
              originalColor,
              ${inputs.debugColor},
              ${inputs.debugVisuals} * ${inputs.debugOpacity} * 0.85 * fieldWeight
            );
            ${outputs.gsplat}.rgba.a = mix(
              ${inputs.gsplat}.rgba.a,
              ${inputs.gsplat}.rgba.a * 0.45,
              ${inputs.debugVisuals} * ${inputs.debugOpacity} * 0.6 * fieldWeight
            );
          } else if (${inputs.mode} == 4) {
            vec3 p = ${inputs.gsplat}.center - ${inputs.fractalCenter};
            float safeRadius = max(${inputs.fractalRadius}, 0.0001);
            float radialFalloff = 1.0 - smoothstep(safeRadius * 0.35, safeRadius, length(p));
            float phase = ${inputs.fractalProgress} * 6.28318530718 + ${inputs.fractalTime} * 0.45;
            float field = morphLabFractalBreathField(p / safeRadius, phase, ${inputs.fractalFrequency});
            float weightedField = field * radialFalloff;

            ${outputs.gsplat}.center = ${inputs.gsplat}.center + morphLabFractalBreathOffset(
              p,
              weightedField,
              phase,
              ${inputs.fractalDisplacement},
              ${inputs.fractalFrequency}
            );

            vec3 fractalColor = morphLabPalette(
              field + length(p) * 0.13 + ${inputs.fractalProgress} * 0.75
            );
            ${outputs.gsplat}.rgba.rgb = mix(
              ${inputs.gsplat}.rgba.rgb,
              fractalColor,
              ${inputs.fractalColorIntensity} * weightedField
            );

            ${outputs.gsplat}.rgba.rgb = mix(
              ${outputs.gsplat}.rgba.rgb,
              vec3(0.1, 1.0, 0.75),
              ${inputs.fractalDebugField} * 0.45 * radialFalloff
            );
          } else if (${inputs.mode} == 42) {
            vec3 p = ${inputs.gsplat}.center - ${inputs.fractalCenter};
            float safeRadius = max(${inputs.fractalRadius}, 0.0001);
            float radialFalloff = 1.0 - smoothstep(safeRadius * 0.72, safeRadius, length(p));
            float phase = ${inputs.fractalProgress} * 6.28318530718 + ${inputs.fractalTime} * 0.92;
            float verticalField = morphLabMatrixRainField(p, phase, ${inputs.fractalFrequency});
            float crawlField = morphLabMatrixHorizontalCrawlField(
              p,
              phase,
              ${inputs.fractalFrequency}
            ) * ${inputs.matrixRainCrawlStrength};
            float field = max(verticalField, crawlField);
            float weightedField = field * radialFalloff;
            float matrixIntensity = max(${inputs.fractalColorIntensity}, 0.18);
            float visibleCode = clamp(weightedField * matrixIntensity * ${inputs.matrixRainRevealBoost}, 0.0, 1.0);
            float codeReveal = smoothstep(0.1, 0.78, visibleCode);
            float codeAfterglow = smoothstep(0.025, 0.38, visibleCode) * 0.2;
            float materialize = clamp(codeReveal + codeAfterglow, 0.0, 1.0);
            materialize = mix(
              materialize,
              pow(materialize, 1.0 + ${inputs.matrixRainSnowSuppression} * 2.4),
              ${inputs.matrixRainSnowSuppression}
            );
            float density = max(abs(${inputs.fractalFrequency}), 0.35);
            float columnCenterX = (floor(p.x * density) + 0.5) / density;
            float columnSnap = clamp(${inputs.fractalDisplacement} * 0.1, 0.0, 0.22);
            vec3 rainCenter = vec3(columnCenterX, p.y, p.z) + ${inputs.fractalCenter};

            ${outputs.gsplat}.center = mix(
              ${inputs.gsplat}.center,
              rainCenter,
              columnSnap * radialFalloff
            );
            ${outputs.gsplat}.scales = max(
              ${inputs.gsplat}.scales * mix(
                ${inputs.matrixRainDormantScale},
                ${inputs.matrixRainActiveScale},
                materialize
              ),
              vec3(0.00001)
            );
            vec3 codeColor = morphLabMatrixRainColor(${inputs.gsplat}.rgba.rgb, field, phase, p);
            float sceneLuminance = dot(${inputs.gsplat}.rgba.rgb, vec3(0.2126, 0.7152, 0.0722));
            vec3 dormantCode = vec3(sceneLuminance * 0.004, sceneLuminance * 0.022, sceneLuminance * 0.006);
            vec3 sceneSilhouette = vec3(sceneLuminance * 0.025, sceneLuminance * 0.18, sceneLuminance * 0.035);
            vec3 rainLitScene = mix(sceneSilhouette, codeColor, codeReveal * 0.86);
            ${outputs.gsplat}.rgba.rgb = mix(
              dormantCode,
              rainLitScene,
              materialize
            );
            ${outputs.gsplat}.rgba.a = ${inputs.gsplat}.rgba.a * mix(
              ${inputs.matrixRainDormantAlpha} * radialFalloff,
              ${inputs.matrixRainActiveAlpha},
              materialize
            );
            ${outputs.gsplat}.rgba.rgb = mix(
              ${outputs.gsplat}.rgba.rgb,
              vec3(1.0, 0.2, 0.85),
              ${inputs.fractalDebugField} * 0.45 * radialFalloff
            );
          } else if (${inputs.mode} >= 5 && ${inputs.mode} <= 67) {
            vec3 p = ${inputs.gsplat}.center - ${inputs.fractalCenter};
            float safeRadius = max(${inputs.fractalRadius}, 0.0001);
            float radialFalloff = 1.0 - smoothstep(safeRadius * 0.45, safeRadius, length(p));
            float phase = ${inputs.fractalProgress} * 6.28318530718 + ${inputs.fractalTime} * 0.35;
            float field = morphLabTessellationField(
              ${inputs.mode},
              p / safeRadius,
              phase,
              ${inputs.fractalFrequency}
            );
            float weightedField = field * radialFalloff;

            ${outputs.gsplat}.center = ${inputs.gsplat}.center + (
              ${inputs.mode} == 41
                ? morphLabCurlNoiseVector(p / safeRadius, phase, ${inputs.fractalFrequency}) *
                  ${inputs.fractalDisplacement} * weightedField
                : morphLabTessellationOffset(
                    p,
                    weightedField,
                    phase,
                    ${inputs.fractalDisplacement},
                    ${inputs.fractalFrequency}
                  )
            );
            ${outputs.gsplat}.rgba.rgb = mix(
              ${inputs.gsplat}.rgba.rgb,
              ${inputs.mode} == 40
                ? mix(vec3(0.75, 0.05, 0.015), vec3(1.0, 0.72, 0.16), field)
                : ${inputs.mode} == 41
                  ? mix(vec3(0.08, 0.35, 0.78), vec3(0.55, 1.0, 0.82), field)
                : morphLabPalette(field + ${inputs.fractalProgress} + float(${inputs.mode}) * 0.11),
              ${inputs.fractalColorIntensity} * weightedField
            );
            ${outputs.gsplat}.rgba.rgb = mix(
              ${outputs.gsplat}.rgba.rgb,
              vec3(1.0, 0.2, 0.85),
              ${inputs.fractalDebugField} * 0.45 * radialFalloff
            );
          }

          if (${inputs.webcamHandEnabled} > 0.5 && ${inputs.webcamHandConfidence} > 0.002) {
            vec3 handP = ${outputs.gsplat}.center - ${inputs.webcamHandCenter};
            float handIntent = clamp(${inputs.webcamHandGestureInfluence}, 0.0, 2.0);
            float pinchFocus = mix(
              1.0,
              0.42,
              clamp(${inputs.webcamHandPinchStrength} * handIntent, 0.0, 1.0)
            );
            float opennessBoost = 1.0 + clamp(${inputs.webcamHandOpenness} * handIntent, 0.0, 1.8) * 0.85;
            float safeHandRadius = max(${inputs.webcamHandRadius} * pinchFocus, 0.0001);
            float handFalloff = 1.0 - smoothstep(safeHandRadius * 0.35, safeHandRadius, length(handP));
            float handPhase = ${inputs.webcamHandTime} * 0.85 + ${inputs.fractalProgress} * 6.28318530718;
            float handField = ${inputs.webcamHandFractalMode} == 4
              ? morphLabFractalBreathField(
                  handP / safeHandRadius,
                  handPhase,
                  ${inputs.fractalFrequency}
                )
              : morphLabTessellationField(
                  ${inputs.webcamHandFractalMode},
                  handP / safeHandRadius,
                  handPhase,
                  ${inputs.fractalFrequency}
                );
            float handWeight = handField * handFalloff * ${inputs.webcamHandConfidence};
            vec3 handCurl = morphLabCurlNoiseVector(
              handP / safeHandRadius,
              handPhase,
              ${inputs.fractalFrequency}
            );
            vec3 handRadial = normalize(handP + vec3(0.0001, 0.0002, 0.0003));
            vec3 handOffset = normalize(handCurl + handRadial * 0.45) *
              ${inputs.webcamHandDisplacement} *
              handWeight *
              opennessBoost;

            ${outputs.gsplat}.center = ${outputs.gsplat}.center + handOffset;
            ${outputs.gsplat}.rgba.rgb = mix(
              ${outputs.gsplat}.rgba.rgb,
              morphLabPalette(handField + ${inputs.fractalTime} * 0.12),
              clamp(handWeight * (0.45 + ${inputs.webcamHandOpenness} * 0.35), 0.0, 0.75)
            );
          }

          if (${inputs.webcamHandEnabled} > 0.5 && ${inputs.webcamHandSecondaryConfidence} > 0.002) {
            vec3 secondaryHandP = ${outputs.gsplat}.center - ${inputs.webcamHandSecondaryCenter};
            float secondaryHandIntent = clamp(${inputs.webcamHandGestureInfluence}, 0.0, 2.0);
            float secondaryPinchFocus = mix(
              1.0,
              0.42,
              clamp(${inputs.webcamHandSecondaryPinchStrength} * secondaryHandIntent, 0.0, 1.0)
            );
            float secondaryOpennessBoost = 1.0 + clamp(${inputs.webcamHandSecondaryOpenness} * secondaryHandIntent, 0.0, 1.8) * 0.85;
            float safeSecondaryHandRadius = max(${inputs.webcamHandRadius} * secondaryPinchFocus, 0.0001);
            float secondaryHandFalloff = 1.0 - smoothstep(
              safeSecondaryHandRadius * 0.35,
              safeSecondaryHandRadius,
              length(secondaryHandP)
            );
            float secondaryHandPhase = ${inputs.webcamHandTime} * 0.85 + ${inputs.fractalProgress} * 6.28318530718 + 1.57079632679;
            float secondaryHandField = ${inputs.webcamHandFractalMode} == 4
              ? morphLabFractalBreathField(
                  secondaryHandP / safeSecondaryHandRadius,
                  secondaryHandPhase,
                  ${inputs.fractalFrequency}
                )
              : morphLabTessellationField(
                  ${inputs.webcamHandFractalMode},
                  secondaryHandP / safeSecondaryHandRadius,
                  secondaryHandPhase,
                  ${inputs.fractalFrequency}
                );
            float secondaryHandWeight =
              secondaryHandField * secondaryHandFalloff * ${inputs.webcamHandSecondaryConfidence};
            vec3 secondaryHandCurl = morphLabCurlNoiseVector(
              secondaryHandP / safeSecondaryHandRadius,
              secondaryHandPhase,
              ${inputs.fractalFrequency}
            );
            vec3 secondaryHandRadial = normalize(secondaryHandP + vec3(0.0001, 0.0002, 0.0003));
            vec3 secondaryHandOffset = normalize(secondaryHandCurl + secondaryHandRadial * 0.45) *
              ${inputs.webcamHandDisplacement} *
              secondaryHandWeight *
              secondaryOpennessBoost;

            ${outputs.gsplat}.center = ${outputs.gsplat}.center + secondaryHandOffset;
            ${outputs.gsplat}.rgba.rgb = mix(
              ${outputs.gsplat}.rgba.rgb,
              morphLabPalette(secondaryHandField + ${inputs.fractalTime} * 0.12 + 0.23),
              clamp(
                secondaryHandWeight * (0.45 + ${inputs.webcamHandSecondaryOpenness} * 0.35),
                0.0,
                0.75
              )
            );
          }
        `),
      });

      return deformDyno.apply({
        debugColor: debugColorUniform,
        debugOpacity: debugOpacityUniform,
        debugVisuals: debugVisualsUniform,
        fractalCenter: fractalCenterUniform,
        fractalColorIntensity: fractalColorIntensityUniform,
        fractalDebugField: fractalDebugFieldUniform,
        fractalDisplacement: fractalDisplacementUniform,
        fractalFrequency: fractalFrequencyUniform,
        fractalProgress: fractalProgressUniform,
        fractalRadius: fractalRadiusUniform,
        fractalTime: fractalTimeUniform,
        gsplat,
        matrixRainActiveAlpha: matrixRainActiveAlphaUniform,
        matrixRainActiveScale: matrixRainActiveScaleUniform,
        matrixRainCrawlStrength: matrixRainCrawlStrengthUniform,
        matrixRainDormantAlpha: matrixRainDormantAlphaUniform,
        matrixRainDormantScale: matrixRainDormantScaleUniform,
        matrixRainRevealBoost: matrixRainRevealBoostUniform,
        matrixRainSnowSuppression: matrixRainSnowSuppressionUniform,
        mode: modeUniform,
        twistAxis: twistAxisUniform,
        twistCenter: twistCenterUniform,
        twistEmitterCount: twistEmitterCountUniform,
        twistEmitterRadius: twistEmitterRadiusUniform,
        twistFalloff: twistFalloffUniform,
        twistInfluenceRadius: twistInfluenceRadiusUniform,
        twistStrength: twistStrengthUniform,
        webcamHandCenter: webcamHandCenterUniform,
        webcamHandConfidence: webcamHandConfidenceUniform,
        webcamHandDisplacement: webcamHandDisplacementUniform,
        webcamHandEnabled: webcamHandEnabledUniform,
        webcamHandFractalMode: webcamHandFractalModeUniform,
        webcamHandGestureInfluence: webcamHandGestureInfluenceUniform,
        webcamHandOpenness: webcamHandOpennessUniform,
        webcamHandPinchStrength: webcamHandPinchStrengthUniform,
        webcamHandRadius: webcamHandRadiusUniform,
        webcamHandSecondaryCenter: webcamHandSecondaryCenterUniform,
        webcamHandSecondaryConfidence: webcamHandSecondaryConfidenceUniform,
        webcamHandSecondaryOpenness: webcamHandSecondaryOpennessUniform,
        webcamHandSecondaryPinchStrength: webcamHandSecondaryPinchStrengthUniform,
        webcamHandTime: webcamHandTimeUniform,
      });
    },
  );

  return {
    modifier,
    update: (settings, webcamHandField, runtimeSeconds = 0) => {
      const twist = settings.twist;
      const fractal = settings.fractalBreathing;
      const matrixRain = settings.matrixRain;
      modeUniform.value = readModifierMode(settings.mode);
      twistAxisUniform.value = axisToIndex(twist.axis);
      twistEmitterCountUniform.value = twist.emitterCount;
      twistEmitterRadiusUniform.value = twist.emitterRadius;
      twistFalloffUniform.value = twist.falloff;
      twistInfluenceRadiusUniform.value = twist.influenceRadius;
      twistStrengthUniform.value = twist.strengthEnd;
      twistCenterUniform.value.set(twist.centerX, twist.centerY, twist.centerZ);
      debugVisualsUniform.value = twist.debugTint ? 1 : 0;
      fractalCenterUniform.value.set(fractal.centerX, fractal.centerY, fractal.centerZ);
      fractalColorIntensityUniform.value = fractal.colorIntensity;
      fractalDebugFieldUniform.value = fractal.debugField ? 1 : 0;
      fractalDisplacementUniform.value = fractal.displacementMeters;
      fractalFrequencyUniform.value = fractal.frequency;
      fractalProgressUniform.value = settings.timeline.progress;
      fractalRadiusUniform.value = fractal.radiusMeters;
      fractalTimeUniform.value = settings.timeline.elapsedSeconds;
      matrixRainActiveAlphaUniform.value = matrixRain.activeAlpha;
      matrixRainActiveScaleUniform.value = matrixRain.activeScale;
      matrixRainCrawlStrengthUniform.value = matrixRain.crawlStrength;
      matrixRainDormantAlphaUniform.value = matrixRain.dormantAlpha;
      matrixRainDormantScaleUniform.value = matrixRain.dormantScale;
      matrixRainRevealBoostUniform.value = matrixRain.revealBoost;
      matrixRainSnowSuppressionUniform.value = matrixRain.snowSuppression;
      webcamHandCenterUniform.value.set(
        webcamHandField?.centerX ?? 0,
        webcamHandField?.centerY ?? 0,
        webcamHandField?.centerZ ?? 0,
      );
      webcamHandConfidenceUniform.value = webcamHandField?.confidence ?? 0;
      webcamHandDisplacementUniform.value = webcamHandField?.displacementMeters ?? 0;
      webcamHandEnabledUniform.value = webcamHandField?.enabled ? 1 : 0;
      webcamHandFractalModeUniform.value = webcamHandField
        ? readModifierMode(webcamHandField.fractalMode)
        : 4;
      webcamHandGestureInfluenceUniform.value = webcamHandField?.gestureInfluence ?? 0;
      webcamHandOpennessUniform.value = webcamHandField?.openness ?? 0;
      webcamHandPinchStrengthUniform.value = webcamHandField?.pinchStrength ?? 0;
      webcamHandRadiusUniform.value =
        webcamHandField?.radiusMeters ?? LOCAL_EFFECT_RADIUS_DEFAULT_METERS;
      webcamHandSecondaryCenterUniform.value.set(
        webcamHandField?.secondaryCenterX ?? 0,
        webcamHandField?.secondaryCenterY ?? 0,
        webcamHandField?.secondaryCenterZ ?? 0,
      );
      webcamHandSecondaryConfidenceUniform.value = webcamHandField?.secondaryConfidence ?? 0;
      webcamHandSecondaryOpennessUniform.value = webcamHandField?.secondaryOpenness ?? 0;
      webcamHandSecondaryPinchStrengthUniform.value = webcamHandField?.secondaryPinchStrength ?? 0;
      webcamHandTimeUniform.value = runtimeSeconds;
    },
  };
}

function readModifierMode(mode: SplatEffectSettings["mode"]): number {
  switch (mode) {
    case "twist":
      return 1;
    case "fractalBreathing":
      return 4;
    case "squareKaleidoscopicIfs":
      return 5;
    case "hexKaleidoscopicIfs":
      return 6;
    case "fractalTruchetMaze":
      return 7;
    case "periodicDomainWarpedTessellation":
      return 8;
    case "polarLogRadialTunnel":
      return 9;
    case "flowerOfLifeLattice":
      return 10;
    case "sierpinskiMirrorMandala":
      return 11;
    case "apollonianCirclePackingTessellation":
      return 12;
    case "kochSnowflakeHexTiling":
      return 13;
    case "recursiveSquareTempleTessellation":
      return 14;
    case "apollonianFlowerOfLife":
      return 15;
    case "breathingOvalNet":
      return 16;
    case "radialBloomTunnel":
      return 17;
    case "flowingRibbonLattice":
      return 18;
    case "ornamentalCarpetWarp":
      return 19;
    case "geometricGlyphCathedral":
      return 20;
    case "radialRibbonCarpetHybrid":
      return 21;
    case "girihDecagon":
      return 22;
    case "girihPentagon":
      return 23;
    case "girihRhombus":
      return 24;
    case "girihBowTie":
      return 25;
    case "girihElongatedHexagon":
      return 26;
    case "girihTileSet":
      return 27;
    case "wallpaperP4m":
      return 28;
    case "wallpaperP6m":
      return 29;
    case "wallpaperPmm":
      return 30;
    case "wallpaperCmm":
      return 31;
    case "wallpaperP4g":
      return 32;
    case "wallpaperP3m1":
      return 33;
    case "wallpaperMosqueHybrid":
      return 34;
    case "arabicStarEight":
      return 35;
    case "arabicStarTen":
      return 36;
    case "arabicStarTwelve":
      return 37;
    case "arabicStarSixteen":
      return 38;
    case "arabicRosetteCeiling":
      return 39;
    case "fractalFireRing":
      return 40;
    case "passiveCurlNoise":
      return 41;
    case "matrixRain":
      return 42;
    case "mandelbulbBloom":
      return 43;
    case "mengerTunnel":
      return 44;
    case "juliaOrbitWeb":
      return 45;
    case "kleinBottleFlow":
      return 46;
    case "hypercubeLattice":
      return 47;
    case "strangeAttractorFog":
      return 48;
    case "lyapunovGarden":
      return 49;
    case "voronoiNebula":
      return 50;
    case "ridgedNoiseTemple":
      return 51;
    case "curlStorm":
      return 52;
    case "quaternionRose":
      return 53;
    case "recursiveTorusKnots":
      return 54;
    case "perlinMarbleVeins":
      return 55;
    case "cellularPulseField":
      return 56;
    case "interferenceMoire":
      return 57;
    case "phyllotaxisVortex":
      return 58;
    case "cantorDustVeil":
      return 59;
    case "dragonCurveLattice":
      return 60;
    case "lissajousKnotField":
      return 61;
    case "reactionDiffusionSkin":
      return 62;
    case "worleyCrackleShells":
      return 63;
    case "simplexAurora":
      return 64;
    case "logarithmicShellCascade":
      return 65;
    case "kaleidoNoiseCathedral":
      return 66;
    case "orbitTrapMandala":
      return 67;
    case "off":
    case "screenKaleidoscope":
    case "volumetricKaleidoscope":
      return 0;
  }
}
