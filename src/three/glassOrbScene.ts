import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { RectAreaLightUniformsLib } from 'three/examples/jsm/lights/RectAreaLightUniformsLib.js';
import type {
  NebulaStyle,
  OrbGlassProfile,
  OrbShape,
  OrbTheme,
} from '../types/pondering';
import {
  buildMoteSeeds,
  computeOrbTapImpulse,
  isTapGesture,
} from '../utils/orbPhysics';
import {
  createLiquidGlassVfx,
  type LiquidGlassVfxHandle,
  type LiquidGlassVfxState,
} from './liquidGlassVfx';

export interface GlassOrbOptions {
  orbTheme: OrbTheme;
  orbShape?: OrbShape;
  nebulaStyle?: NebulaStyle;
  glassProfile?: OrbGlassProfile;
  tapCount: number;
  liquidGlassEnabled: boolean;
  animationsEnabled: boolean;
  isDark: boolean;
}

const DEFAULT_GLASS_PROFILE: OrbGlassProfile = {
  ior: 1.54,
  dispersion: 3.8,
  roughness: 0.015,
  refractionStrength: 1.0,
  frostAmount: 0.0,
};

const NEBULA_STYLE_INDEX: Record<NebulaStyle, number> = {
  'cosmic-swirl': 0,
  'aurora-ribbons': 1,
  'stardust-lattice': 2,
  'solar-plasma': 3,
  'vortex-ring': 4,
};

interface ShapeGeometryBundle {
  nebulaGeo: THREE.BufferGeometry;
  glassGeo: THREE.BufferGeometry;
  rimGeo: THREE.BufferGeometry;
  hitGeo: THREE.BufferGeometry;
  volumeDepth: number;
  isTorus: number;
}

function makeOctagonPrismGeometry(
  outerRadius: number,
  depth: number,
  bevelSize: number,
  bevelThickness: number
): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  const sides = 8;
  for (let i = 0; i < sides; i++) {
    const angle = (i * Math.PI * 2) / sides + Math.PI / 8;
    const x = Math.cos(angle) * outerRadius;
    const y = Math.sin(angle) * outerRadius;
    if (i === 0) {
      shape.moveTo(x, y);
    } else {
      shape.lineTo(x, y);
    }
  }
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelSegments: 3,
    steps: 1,
    bevelSize,
    bevelThickness,
  });
  geo.center();
  return geo;
}

function makeHeartGeometry(
  scale: number,
  depth: number,
  bevelSize: number,
  bevelThickness: number
): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  const s = scale;
  shape.moveTo(0, 0.36 * s);
  shape.bezierCurveTo(
    0.12 * s,
    0.84 * s,
    0.94 * s,
    0.84 * s,
    0.94 * s,
    0.22 * s
  );
  shape.bezierCurveTo(
    0.94 * s,
    -0.24 * s,
    0.44 * s,
    -0.58 * s,
    0,
    -0.88 * s
  );
  shape.bezierCurveTo(
    -0.44 * s,
    -0.58 * s,
    -0.94 * s,
    -0.24 * s,
    -0.94 * s,
    0.22 * s
  );
  shape.bezierCurveTo(
    -0.94 * s,
    0.84 * s,
    -0.12 * s,
    0.84 * s,
    0,
    0.36 * s
  );

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelSegments: 10,
    curveSegments: 32,
    steps: 1,
    bevelSize,
    bevelThickness,
  });
  geo.center();
  return geo;
}

function buildShapeGeometries(shape: OrbShape): ShapeGeometryBundle {
  switch (shape) {
    case 'cube':
      return {
        nebulaGeo: new RoundedBoxGeometry(1.24, 1.24, 1.24, 6, 0.18),
        glassGeo: new RoundedBoxGeometry(1.36, 1.36, 1.36, 8, 0.2),
        rimGeo: new RoundedBoxGeometry(1.375, 1.375, 1.375, 8, 0.205),
        hitGeo: new THREE.SphereGeometry(1.05, 20, 20),
        volumeDepth: 1.45,
        isTorus: 0,
      };
    case 'octahedron':
      return {
        nebulaGeo: new THREE.OctahedronGeometry(0.94, 0),
        glassGeo: new THREE.OctahedronGeometry(1.04, 0),
        rimGeo: new THREE.OctahedronGeometry(1.052, 0),
        hitGeo: new THREE.SphereGeometry(1.05, 20, 20),
        volumeDepth: 1.6,
        isTorus: 0,
      };
    case 'dodecahedron':
      return {
        nebulaGeo: new THREE.DodecahedronGeometry(0.92, 0),
        glassGeo: new THREE.DodecahedronGeometry(1.01, 0),
        rimGeo: new THREE.DodecahedronGeometry(1.022, 0),
        hitGeo: new THREE.SphereGeometry(1.05, 20, 20),
        volumeDepth: 1.7,
        isTorus: 0,
      };
    case 'icosahedron':
      return {
        nebulaGeo: new THREE.IcosahedronGeometry(0.93, 0),
        glassGeo: new THREE.IcosahedronGeometry(1.01, 0),
        rimGeo: new THREE.IcosahedronGeometry(1.022, 0),
        hitGeo: new THREE.SphereGeometry(1.05, 20, 20),
        volumeDepth: 1.75,
        isTorus: 0,
      };
    case 'heart':
      return {
        nebulaGeo: makeHeartGeometry(0.77, 0.14, 0.11, 0.17),
        glassGeo: makeHeartGeometry(0.86, 0.22, 0.14, 0.22),
        rimGeo: makeHeartGeometry(0.872, 0.225, 0.144, 0.225),
        hitGeo: new THREE.SphereGeometry(1.05, 20, 20),
        volumeDepth: 1.05,
        isTorus: 0,
      };
    case 'torus':
      return {
        nebulaGeo: new THREE.TorusGeometry(0.68, 0.26, 36, 72),
        glassGeo: new THREE.TorusGeometry(0.68, 0.315, 48, 96),
        rimGeo: new THREE.TorusGeometry(0.68, 0.323, 40, 84),
        hitGeo: new THREE.TorusGeometry(0.68, 0.36, 20, 40),
        volumeDepth: 0.62,
        isTorus: 1,
      };
    case 'octagon':
      return {
        nebulaGeo: makeOctagonPrismGeometry(0.76, 0.34, 0.11, 0.11),
        glassGeo: makeOctagonPrismGeometry(0.84, 0.42, 0.14, 0.14),
        rimGeo: makeOctagonPrismGeometry(0.852, 0.435, 0.144, 0.144),
        hitGeo: new THREE.SphereGeometry(1.05, 20, 20),
        volumeDepth: 0.85,
        isTorus: 0,
      };
    case 'stellated':
      return {
        nebulaGeo: new THREE.TorusKnotGeometry(0.57, 0.16, 110, 24, 2, 3),
        glassGeo: new THREE.TorusKnotGeometry(0.57, 0.205, 140, 28, 2, 3),
        rimGeo: new THREE.TorusKnotGeometry(0.57, 0.213, 120, 24, 2, 3),
        hitGeo: new THREE.SphereGeometry(1.05, 20, 20),
        volumeDepth: 0.54,
        isTorus: 1,
      };
    case 'sphere':
    default:
      return {
        nebulaGeo: new THREE.SphereGeometry(0.945, 64, 64),
        glassGeo: new THREE.SphereGeometry(1.0, 96, 96),
        rimGeo: new THREE.SphereGeometry(1.006, 80, 80),
        hitGeo: new THREE.SphereGeometry(1.04, 24, 24),
        volumeDepth: 1.89,
        isTorus: 0,
      };
  }
}

export interface GlassOrbController {
  updateOptions: (next: GlassOrbOptions) => void;
  triggerTap: () => void;
  resize: () => void;
  dispose: () => void;
}

interface GlassOrbCallbacks {
  onTapOrb: () => void;
  onContextLost?: () => void;
  onContextRestored?: () => void;
  onFatalError?: () => void;
}

const HERO_STAR_COUNT = 16;
const CAMERA_BASE_Z = 3.55;
const BASE_LENS_SCALE = 0.855;

// Pre-allocated scratch objects to keep render loop allocation-free.
const _invMat4 = new THREE.Matrix4();
const _localCam = new THREE.Vector3();
const _raycaster = new THREE.Raycaster();
const _pointerNdc = new THREE.Vector2();
const _worldXAxis = new THREE.Vector3(1, 0, 0);
const _worldYAxis = new THREE.Vector3(0, 1, 0);
const _deltaQuatX = new THREE.Quaternion();
const _deltaQuatY = new THREE.Quaternion();
const _targetAccent = new THREE.Color();
const _targetSecondary = new THREE.Color();
const _targetCore = new THREE.Color();
const _targetMid = new THREE.Color();
const _targetEdge = new THREE.Color();
const _attenuationTarget = new THREE.Color();
const _whiteColor = new THREE.Color(0xffffff);

const BG_STARFIELD_VERT = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vWorldPos;

  void main() {
    vUv = uv;
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldPos = wp.xyz;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const BG_STARFIELD_FRAG = /* glsl */ `
  uniform float uTime;
  uniform float uPulse;
  uniform float uIsDark;
  uniform vec3 uAccentColor;
  uniform vec3 uSecondaryColor;
  uniform vec3 uEdgeColor;

  varying vec2 vUv;
  varying vec3 vWorldPos;

  vec2 hash22(vec2 p) {
    p = vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)));
    return fract(sin(p) * 43758.5453);
  }

  vec3 starLayer(vec2 coord, float scale, float densityThreshold, float speed) {
    vec2 gv = fract(coord * scale) - 0.5;
    vec2 id = floor(coord * scale);
    vec2 rnd = hash22(id);
    vec2 offset = (rnd - 0.5) * 0.68;
    float d = length(gv - offset);

    float activeStar = step(densityThreshold, rnd.x);
    float twinkle = 0.62 + 0.38 * sin(uTime * speed + rnd.y * 6.2831);
    float core = smoothstep(0.11, 0.012, d);
    float halo = exp(-d * 18.0) * 0.28;
    float intensity = (core + halo) * activeStar * twinkle;

    vec3 tint = mix(
      vec3(0.95, 0.97, 1.0),
      mix(uAccentColor, uSecondaryColor, rnd.y),
      0.48
    );
    return tint * intensity;
  }

  void main() {
    vec2 p = vWorldPos.xy * 0.68;
    float radial = length(p);

    // Rich deep cosmic backdrop in Dark mode; luminous pearl-indigo crystal tone in Light mode
    vec3 darkBase = mix(
      vec3(0.016, 0.022, 0.052),
      uEdgeColor * 0.32,
      smoothstep(1.35, 0.25, radial) * 0.58
    );
    vec3 lightBase = mix(
      vec3(0.70, 0.75, 0.88),
      mix(uEdgeColor, uSecondaryColor, 0.45),
      smoothstep(1.4, 0.2, radial) * 0.38
    );
    vec3 bg = mix(lightBase, darkBase, uIsDark);

    // Gentle moving cosmic shimmer behind the crystal sphere
    float wash = sin(p.x * 2.4 + uTime * 0.14) * cos(p.y * 2.1 - uTime * 0.11);
    bg += mix(uEdgeColor, uAccentColor, 0.5) * (0.045 + 0.025 * wash + uPulse * 0.06) * mix(0.45, 1.0, uIsDark);

    // Three parallax-ready background star layers for refraction around the crystal rim
    vec2 driftA = vec2(uTime * 0.012, -uTime * 0.008);
    vec2 driftB = vec2(-uTime * 0.007, uTime * 0.01);
    vec3 stars = vec3(0.0);
    stars += starLayer(p + driftA, 4.4, 0.58, 1.9) * 1.15;
    stars += starLayer(p + driftB, 8.6, 0.52, 2.6) * 0.85;
    stars += starLayer(p * 1.15 - driftA * 0.5, 14.5, 0.48, 3.2) * 0.58;

    float starGain = mix(0.72, 1.18, uIsDark) * (1.0 + uPulse * 0.35);
    gl_FragColor = vec4(bg + stars * starGain, 1.0);
  }
`;

const NEBULA_VOLUME_VERT = /* glsl */ `
  varying vec3 vLocalPos;

  void main() {
    vLocalPos = position;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const NEBULA_VOLUME_FRAG = /* glsl */ `
  uniform float uTime;
  uniform float uPulse;
  uniform float uIsDark;
  uniform float uNebulaStyle;
  uniform float uVolumeDepth;
  uniform float uIsTorus;
  uniform vec3 uLocalCamPos;
  uniform vec3 uCoreColor;
  uniform vec3 uMidColor;
  uniform vec3 uEdgeColor;
  uniform vec3 uSecondaryColor;
  uniform vec4 uHeroStars[${HERO_STAR_COUNT}];

  varying vec3 vLocalPos;

  const float VOL_RADIUS = 0.945;

  float hash31(vec3 p) {
    p = fract(p * 0.1031);
    p += dot(p, p.yzx + 33.33);
    return fract((p.x + p.y) * p.z);
  }

  vec3 hash33(vec3 p) {
    p = fract(p * vec3(0.1031, 0.1030, 0.0973));
    p += dot(p, p.yxz + 33.33);
    return fract((p.xxy + p.yxx) * p.zyx);
  }

  float noise3(vec3 x) {
    vec3 i = floor(x);
    vec3 f = fract(x);
    f = f * f * (3.0 - 2.0 * f);

    float n000 = hash31(i + vec3(0.0, 0.0, 0.0));
    float n100 = hash31(i + vec3(1.0, 0.0, 0.0));
    float n010 = hash31(i + vec3(0.0, 1.0, 0.0));
    float n110 = hash31(i + vec3(1.0, 1.0, 0.0));
    float n001 = hash31(i + vec3(0.0, 0.0, 1.0));
    float n101 = hash31(i + vec3(1.0, 0.0, 1.0));
    float n011 = hash31(i + vec3(0.0, 1.0, 1.0));
    float n111 = hash31(i + vec3(1.0, 1.0, 1.0));

    float nx00 = mix(n000, n100, f.x);
    float nx10 = mix(n010, n110, f.x);
    float nx01 = mix(n001, n101, f.x);
    float nx11 = mix(n011, n111, f.x);

    float nxy0 = mix(nx00, nx10, f.y);
    float nxy1 = mix(nx01, nx11, f.y);
    return mix(nxy0, nxy1, f.z);
  }

  float fbm3(vec3 p) {
    float val = 0.0;
    float amp = 0.52;
    for (int i = 0; i < 3; i++) {
      val += amp * noise3(p);
      p = p * 2.07 + vec3(1.7, 9.2, 4.3);
      amp *= 0.48;
    }
    return val;
  }

  vec3 sampleStardustLayer(vec3 p, float gridScale, float timeOffset) {
    vec3 gp = p * gridScale;
    vec3 cell = floor(gp);
    vec3 f = fract(gp) - 0.5;
    vec3 rnd = hash33(cell);
    vec3 offset = (rnd - 0.5) * 0.58;
    float d = length(f - offset);

    float exists = step(0.56, rnd.z);
    float twinkle = 0.62 + 0.38 * sin(uTime * (1.7 + rnd.x * 2.4) + rnd.y * 6.2831 + timeOffset);
    float point = smoothstep(0.115, 0.008, d) * exists * twinkle;

    vec3 tint = mix(vec3(0.92, 0.96, 1.0), mix(uSecondaryColor, uCoreColor, rnd.x), 0.65);
    return tint * point;
  }

  vec3 sampleBackdropStars(vec3 dir) {
    vec2 skyUv = dir.xy / max(0.35, 1.0 + dir.z * 0.35);
    vec3 cellCoord = vec3(skyUv * 7.8 + vec2(uTime * 0.015, -uTime * 0.01), 0.0);
    vec3 id = floor(cellCoord);
    vec3 f = fract(cellCoord) - 0.5;
    vec3 rnd = hash33(id);
    float exists = step(0.62, rnd.z);
    float d = length(f.xy - (rnd.xy - 0.5) * 0.65);
    float twinkle = 0.65 + 0.35 * sin(uTime * (1.8 + rnd.x * 2.2) + rnd.y * 6.2831);
    float pt = smoothstep(0.10, 0.012, d) * exists * twinkle;
    return mix(vec3(0.95, 0.97, 1.0), uSecondaryColor, 0.4) * pt * 1.1;
  }

  void main() {
    vec3 ro = vLocalPos;
    vec3 rd = normalize(vLocalPos - uLocalCamPos);

    // Chord length adapted for spheres as well as non-spherical crystal volumes
    float b = dot(ro, rd);
    float rawChord = -2.0 * b;
    float tMax = uVolumeDepth > 1.75
      ? clamp(rawChord, 0.0, uVolumeDepth)
      : clamp(max(rawChord, uVolumeDepth * 0.45), uVolumeDepth * 0.35, uVolumeDepth);

    // Interleaved gradient noise dither to eliminate volumetric banding
    float jitter = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));

    const int STEPS = 26;
    float stepSize = tMax / float(STEPS);

    vec3 accumCol = vec3(0.0);
    float transmittance = 1.0;

    for (int i = 0; i < STEPS; i++) {
      if (transmittance < 0.015) break;

      float t = (float(i) + jitter) * stepSize;
      vec3 pos = ro + rd * t;
      float radialNorm = clamp(length(pos) / VOL_RADIUS, 0.0, 1.0);
      float torusTubeDist = length(vec2(length(pos.xy) - 0.64, pos.z));
      float rNorm = uIsTorus > 0.5
        ? clamp(mix(radialNorm, torusTubeDist / 0.34, 0.68), 0.0, 1.0)
        : radialNorm;

      // Differential 3D swirl (boosted rotational flow for Vortex Ring)
      float swirlBoost = (uNebulaStyle > 3.5) ? 2.1 : 1.0;
      float swirlAng = (uTime * 0.16 * swirlBoost) + (1.0 - rNorm) * (0.95 + uPulse * 0.35);
      float cs = cos(swirlAng);
      float sn = sin(swirlAng);
      vec3 p = pos;
      p.xz = mat2(cs, -sn, sn, cs) * p.xz;

      if (uNebulaStyle > 3.5) {
        float ringAng = atan(pos.y, pos.x) * 2.0 - uTime * 0.7;
        float rc = cos(ringAng * 0.25);
        float rs = sin(ringAng * 0.25);
        p.xy = mat2(rc, -rs, rs, rc) * p.xy;
      }

      float tiltAng = uTime * 0.08 + p.x * 0.72;
      float ct = cos(tiltAng);
      float st = sin(tiltAng);
      p.yz = mat2(ct, -st, st, ct) * p.yz;

      vec3 warp = vec3(
        fbm3(p * 2.3 + vec3(0.0, uTime * 0.075, -uTime * 0.05)),
        fbm3(p * 2.3 + vec3(5.2, -uTime * 0.065, 1.4)),
        fbm3(p * 2.3 + vec3(-2.3, 3.6, uTime * 0.055))
      );
      float n = fbm3(p * 2.75 + 1.38 * warp + vec3(uTime * 0.045, -uTime * 0.035, 0.0));

      float sphereFade = smoothstep(0.98, 0.22, rNorm);
      float coreGlow = exp(-rNorm * rNorm * 5.6);
      float cloud = smoothstep(0.31, 0.84, n) * sphereFade;
      float filament = pow(clamp(1.0 - abs(n * 2.0 - 1.0), 0.0, 1.0), 3.6) * sphereFade;
      float dustLane = smoothstep(0.48, 0.85, warp.y) * sphereFade * 0.62;

      // Style 1: Aurora Ribbons
      if (uNebulaStyle > 0.5 && uNebulaStyle < 1.5) {
        float curtain = pow(max(0.0, sin(p.x * 5.2 + warp.y * 4.4 + uTime * 0.55)), 2.4) * sphereFade;
        cloud = mix(cloud, curtain * 0.92, 0.62);
        filament += curtain * 0.55;
      }
      // Style 2: Stardust Lattice
      else if (uNebulaStyle >= 1.5 && uNebulaStyle < 2.5) {
        float facetRidge = pow(clamp(1.0 - abs(n * 2.0 - 1.0), 0.0, 1.0), 2.4) * sphereFade;
        filament = mix(filament, facetRidge * 1.15, 0.65);
        cloud *= 0.82;
      }
      // Style 3: Solar Plasma
      else if (uNebulaStyle >= 2.5 && uNebulaStyle < 3.5) {
        float cellRidge = pow(clamp(1.0 - abs(warp.x * 2.0 - 1.0), 0.0, 1.0), 2.2) * sphereFade;
        coreGlow *= 1.42;
        filament += cellRidge * 0.72;
      }
      // Style 4: Vortex Ring
      else if (uNebulaStyle >= 3.5) {
        float vortexArm = 0.5 + 0.5 * sin(atan(pos.y, pos.x) * 3.0 + length(pos.xy) * 6.5 - uTime * 1.15 + warp.z * 3.0);
        cloud = mix(cloud, cloud * (0.55 + 0.85 * vortexArm), 0.72);
        filament += pow(vortexArm, 3.0) * sphereFade * 0.55;
      }

      vec3 gasCol = mix(uEdgeColor, uMidColor, smoothstep(0.18, 0.74, n));
      gasCol = mix(gasCol, uSecondaryColor, smoothstep(0.38, 0.84, warp.x) * 0.76);
      gasCol += mix(uSecondaryColor, uCoreColor, 0.58) * filament * (0.92 + uPulse * 0.75);
      gasCol += uCoreColor * coreGlow * (0.58 + uPulse * 0.72);
      gasCol *= mix(1.0, 0.42, dustLane);

      // Embedded 3D cellular stardust shells (extra density in Stardust Lattice)
      vec3 dustSparks = vec3(0.0);
      bool sampleDust = (i == 5 || i == 11 || i == 17 || i == 22) ||
        (uNebulaStyle >= 1.5 && uNebulaStyle < 2.5 && (i == 3 || i == 8 || i == 14 || i == 20));
      if (sampleDust) {
        float scale = (i < 12) ? 9.5 : 13.5;
        float dustBoost = (uNebulaStyle >= 1.5 && uNebulaStyle < 2.5) ? 1.75 : 1.15;
        dustSparks = sampleStardustLayer(p, scale, float(i) * 0.7) * sphereFade * dustBoost;
      }

      float stepDensity = (cloud * 0.46 + filament * 0.26 + coreGlow * 0.2) * stepSize * 2.65;
      accumCol += transmittance * (gasCol * stepDensity * (1.24 + uPulse * 0.34) + dustSparks * 0.55);
      transmittance *= exp(-stepDensity * (0.92 + dustLane * 0.82));
    }

    vec3 heroGlow = vec3(0.0);
    float invTMax = 1.0 / max(tMax, 0.001);
    for (int j = 0; j < ${HERO_STAR_COUNT}; j++) {
      vec4 starData = uHeroStars[j];
      vec3 starPos = starData.xyz;
      float brightness = starData.w;
      float tProj = clamp(dot(starPos - ro, rd), 0.0, tMax);
      vec3 closest = ro + rd * tProj;
      float dist = length(closest - starPos);

      float pinpoint = exp(-dist * dist * 2200.0);
      float halo = exp(-dist * 52.0) * 0.18;
      float depthOcc = mix(0.95, max(transmittance, 0.18), clamp(tProj * invTMax, 0.0, 1.0));
      vec3 starCol = mix(uSecondaryColor, vec3(1.0), 0.72);
      heroGlow += starCol * (pinpoint * 1.45 + halo) * brightness * depthOcc * (1.0 + uPulse * 0.45);
    }

    vec3 deepSpace = mix(
      vec3(0.012, 0.016, 0.036),
      uEdgeColor * mix(0.24, 0.14, uIsDark),
      0.56
    ) + sampleBackdropStars(rd);
    vec3 finalCol = accumCol + heroGlow + transmittance * deepSpace;

    gl_FragColor = vec4(finalCol, 1.0);
  }
`;

const FRESNEL_RIM_VERT = /* glsl */ `
  varying vec3 vWorldNormal;
  varying vec3 vViewDir;

  void main() {
    vec4 worldPos = modelMatrix * vec4(position, 1.0);
    vWorldNormal = normalize(mat3(modelMatrix) * normal);
    vViewDir = normalize(cameraPosition - worldPos.xyz);
    gl_Position = projectionMatrix * viewMatrix * worldPos;
  }
`;

const FRESNEL_RIM_FRAG = /* glsl */ `
  uniform float uTime;
  uniform float uPulse;
  uniform float uGlassStrength;
  uniform float uIsDark;
  uniform vec3 uPrimaryColor;
  uniform vec3 uSecondaryColor;

  varying vec3 vWorldNormal;
  varying vec3 vViewDir;

  void main() {
    vec3 N = normalize(vWorldNormal);
    vec3 V = normalize(vViewDir);
    float ndotv = clamp(dot(N, V), 0.0, 1.0);

    float fresnel = pow(1.0 - ndotv, 3.1);
    float crispRim = pow(1.0 - ndotv, 6.4);

    float anglePhase = atan(N.y, N.x) * 2.0 + N.z * 3.2 + uTime * 0.35;
    vec3 rainbow = 0.5 + 0.5 * cos(anglePhase + vec3(0.0, 2.094, 4.188));
    vec3 prismRim = mix(mix(uPrimaryColor, uSecondaryColor, 0.5), rainbow, 0.62);

    vec3 keySpecDir = normalize(vec3(-0.46, 0.58, 0.67));
    float meniscus = smoothstep(0.89, 0.992, dot(N, keySpecDir)) * 0.52;

    vec3 secondarySpecDir = normalize(vec3(0.55, 0.42, 0.72));
    float sideSheen = smoothstep(0.88, 0.99, dot(N, secondarySpecDir)) * 0.24;

    vec3 causticDir = normalize(vec3(0.42, -0.68, 0.58));
    float causticBounce = smoothstep(0.62, 0.95, dot(N, causticDir)) * 0.36;

    vec3 rimCol = mix(prismRim, vec3(1.0), crispRim * 0.62 + meniscus * 0.92 + sideSheen * 0.85);
    rimCol += mix(uSecondaryColor, rainbow, 0.35) * causticBounce * 0.68;

    float darkBoost = mix(0.68, 1.05, uIsDark);
    float alpha = (
      fresnel * 0.32 +
      crispRim * 0.54 +
      meniscus * 0.44 +
      sideSheen * 0.28 +
      causticBounce * 0.38
    ) * uGlassStrength * darkBoost;

    alpha += uPulse * (pow(1.0 - ndotv, 5.0) * 0.18 + crispRim * 0.22);

    gl_FragColor = vec4(rimCol, clamp(alpha, 0.0, 0.88));
  }
`;

const SHOCK_RING_VERT = /* glsl */ `
  varying vec2 vUv;

  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const SHOCK_RING_FRAG = /* glsl */ `
  uniform float uTapWave;
  uniform float uPulse;
  uniform float uIsDark;
  uniform vec3 uAccentColor;
  uniform vec3 uSecondaryColor;

  varying vec2 vUv;

  void main() {
    vec2 p = (vUv - 0.5) * 2.35;
    float r = length(p);
    float outerBounds = smoothstep(1.16, 0.94, r);

    float energyRing = 0.0;
    if (uTapWave < 0.995) {
      float waveRadius = 0.62 + uTapWave * 0.52;
      float ringDist = r - waveRadius;
      float waveFade = 1.0 - smoothstep(0.45, 1.0, uTapWave);
      energyRing = exp(-ringDist * ringDist * 52.0) * waveFade * outerBounds;
    }

    float softAura = exp(-max(r - 0.80, 0.0) * 6.2) * uPulse * 0.14 * outerBounds * mix(0.65, 1.0, uIsDark);
    float alpha = clamp(energyRing * 0.5 + softAura, 0.0, 0.68);
    if (alpha < 0.002) discard;

    vec3 col = mix(mix(uAccentColor, uSecondaryColor, 0.45), vec3(1.0), 0.32);
    gl_FragColor = vec4(col, alpha);
  }
`;

function createStudioEnvironment(renderer: THREE.WebGLRenderer): THREE.Texture {
  const studioScene = new THREE.Scene();
  studioScene.background = new THREE.Color(0x060913);

  const domeGeo = new THREE.SphereGeometry(18, 24, 16);
  const domeMat = new THREE.MeshBasicMaterial({
    color: 0x10172b,
    side: THREE.BackSide,
  });
  const domeMesh = new THREE.Mesh(domeGeo, domeMat);
  studioScene.add(domeMesh);

  const keyPanelGeo = new THREE.PlaneGeometry(4.2, 6.2);
  const keyPanelMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color().setRGB(5.8, 5.5, 5.1),
    side: THREE.DoubleSide,
  });
  const keyPanel = new THREE.Mesh(keyPanelGeo, keyPanelMat);
  keyPanel.position.set(-4.8, 4.4, 4.6);
  keyPanel.lookAt(0, 0, 0);
  studioScene.add(keyPanel);

  const rimPanelGeo = new THREE.PlaneGeometry(2.6, 5.4);
  const rimPanelMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color().setRGB(3.1, 4.1, 5.9),
    side: THREE.DoubleSide,
  });
  const rimPanel = new THREE.Mesh(rimPanelGeo, rimPanelMat);
  rimPanel.position.set(5.4, 2.2, 2.8);
  rimPanel.lookAt(0, 0, 0);
  studioScene.add(rimPanel);

  const topStripGeo = new THREE.PlaneGeometry(5.8, 1.5);
  const topStripMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color().setRGB(4.2, 4.4, 4.9),
    side: THREE.DoubleSide,
  });
  const topStrip = new THREE.Mesh(topStripGeo, topStripMat);
  topStrip.position.set(0.4, 6.8, -1.2);
  topStrip.lookAt(0, 0, 0);
  studioScene.add(topStrip);

  const bounceGeo = new THREE.PlaneGeometry(5.0, 2.4);
  const bounceMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color().setRGB(1.4, 1.6, 2.4),
    side: THREE.DoubleSide,
  });
  const bouncePanel = new THREE.Mesh(bounceGeo, bounceMat);
  bouncePanel.position.set(1.2, -5.6, 2.2);
  bouncePanel.lookAt(0, 0, 0);
  studioScene.add(bouncePanel);

  const pmremGenerator = new THREE.PMREMGenerator(renderer);
  const envTarget = pmremGenerator.fromScene(studioScene, 0.018);

  domeGeo.dispose();
  domeMat.dispose();
  keyPanelGeo.dispose();
  keyPanelMat.dispose();
  rimPanelGeo.dispose();
  rimPanelMat.dispose();
  topStripGeo.dispose();
  topStripMat.dispose();
  bounceGeo.dispose();
  bounceMat.dispose();
  pmremGenerator.dispose();

  return envTarget.texture;
}

function detectSoftwareWebGL(): boolean {
  if (typeof document === 'undefined') return false;
  try {
    const probeCanvas = document.createElement('canvas');
    const gl =
      probeCanvas.getContext('webgl2') ||
      (probeCanvas.getContext('webgl') as WebGLRenderingContext | null);
    if (!gl) return true;
    const dbg = gl.getExtension('WEBGL_debug_renderer_info');
    const rendererStr = dbg
      ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) ?? '')
      : '';
    const isSw = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(
      rendererStr
    );
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return isSw;
  } catch {
    return false;
  }
}

export function createGlassOrbScene(
  container: HTMLElement,
  initialOptions: GlassOrbOptions,
  callbacks: GlassOrbCallbacks
): GlassOrbController {
  const isSoftwareGl = detectSoftwareWebGL();
  let options: GlassOrbOptions = { ...initialOptions };
  let disposed = false;
  let contextLost = false;
  let rafId = 0;
  let syncTimeoutId = 0;
  let renderRequested = false;

  const width = Math.max(container.clientWidth || 280, 160);
  const height = Math.max(container.clientHeight || 280, 160);

  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      alpha: true,
      // preserveDrawingBuffer is required for @vfx-js/core to capture live Three.js frames
      preserveDrawingBuffer: true,
      powerPreference: 'high-performance',
    });
  } catch {
    callbacks.onFatalError?.();
    return {
      updateOptions: () => {},
      triggerTap: () => {},
      resize: () => {},
      dispose: () => {},
    };
  }

  const pixelRatio = isSoftwareGl
    ? 1
    : Math.min(window.devicePixelRatio || 1, 2);

  renderer.setClearColor(0x000000, 0);
  renderer.setPixelRatio(pixelRatio);
  renderer.setSize(width, height, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  renderer.shadowMap.enabled = !isSoftwareGl;

  const canvas = renderer.domElement;
  canvas.style.width = '100%';
  canvas.style.height = '100%';
  canvas.style.display = 'block';
  canvas.style.touchAction = 'none';
  canvas.style.cursor = 'grab';
  container.appendChild(canvas);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 40);
  camera.position.set(0, 0, CAMERA_BASE_Z);
  camera.lookAt(0, 0, 0);

  // Studio softbox environment reflections for reduced-motion / non-VFX fallback
  const envTexture = createStudioEnvironment(renderer);
  scene.environment = envTexture;

  const hemiLight = new THREE.HemisphereLight(
    0xdbeafe,
    0x1e1b4b,
    options.isDark ? 1.05 : 1.35
  );
  scene.add(hemiLight);

  const keyLight = new THREE.DirectionalLight(0xfff5e4, 2.3);
  keyLight.position.set(3.2, 4.0, 3.5);
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight(0x93c5fd, 1.5);
  rimLight.position.set(-3.4, -1.5, -3.0);
  scene.add(rimLight);

  const innerCoreLight = new THREE.PointLight(
    options.orbTheme.accentHex,
    2.4,
    5.2,
    1.6
  );
  innerCoreLight.position.set(0, 0, 0.12);
  scene.add(innerCoreLight);

  let rectLight: THREE.RectAreaLight | null = null;
  if (!isSoftwareGl) {
    RectAreaLightUniformsLib.init();
    rectLight = new THREE.RectAreaLight(0xffffff, 3.6, 2.5, 1.2);
    rectLight.position.set(-2.2, 2.4, 2.6);
    rectLight.lookAt(0, 0, 0);
    scene.add(rectLight);
  }

  // 0. 3D Background Starfield Plane behind the nebula sphere (refracted by VFX-JS Liquid Glass)
  const bgStarfieldGeo = new THREE.PlaneGeometry(5.2, 5.2);
  const bgStarfieldUniforms = {
    uTime: { value: 0 },
    uPulse: { value: 0 },
    uIsDark: { value: options.isDark ? 1.0 : 0.0 },
    uAccentColor: { value: new THREE.Color(options.orbTheme.accentHex) },
    uSecondaryColor: {
      value: new THREE.Color(options.orbTheme.nebulaSecondary),
    },
    uEdgeColor: { value: new THREE.Color(options.orbTheme.orbEdge) },
  };
  const bgStarfieldMat = new THREE.ShaderMaterial({
    uniforms: bgStarfieldUniforms,
    vertexShader: BG_STARFIELD_VERT,
    fragmentShader: BG_STARFIELD_FRAG,
    transparent: false,
    depthWrite: false,
  });
  const bgStarfieldMesh = new THREE.Mesh(bgStarfieldGeo, bgStarfieldMat);
  bgStarfieldMesh.position.set(0, 0, -1.55);
  bgStarfieldMesh.renderOrder = 0;
  bgStarfieldMesh.visible = false;
  scene.add(bgStarfieldMesh);

  // Root composite 3D pure crystal orb group (no rings)
  const orbGroup = new THREE.Group();
  scene.add(orbGroup);

  const moteSeeds = buildMoteSeeds(HERO_STAR_COUNT, 7919);
  const heroStarUniforms: THREE.Vector4[] = Array.from(
    { length: HERO_STAR_COUNT },
    () => new THREE.Vector4(0, 0, 0, 1)
  );

  let activeShape: OrbShape = options.orbShape ?? 'sphere';
  let activeNebulaStyle: NebulaStyle = options.nebulaStyle ?? 'cosmic-swirl';
  let activeGlassProfile: OrbGlassProfile =
    options.glassProfile ?? DEFAULT_GLASS_PROFILE;

  let shapeBundle = buildShapeGeometries(activeShape);
  if (activeShape !== 'sphere') {
    orbGroup.rotation.set(0.22, 0.42, 0.04);
  }

  // 1. Opaque 3D Volumetric Raymarched Nebula & Stardust Core
  const nebulaUniforms = {
    uTime: { value: 0 },
    uPulse: { value: 0 },
    uIsDark: { value: options.isDark ? 1.0 : 0.0 },
    uNebulaStyle: { value: NEBULA_STYLE_INDEX[activeNebulaStyle] },
    uVolumeDepth: { value: shapeBundle.volumeDepth },
    uIsTorus: { value: shapeBundle.isTorus },
    uLocalCamPos: { value: new THREE.Vector3(0, 0, CAMERA_BASE_Z) },
    uCoreColor: { value: new THREE.Color(options.orbTheme.orbCore) },
    uMidColor: { value: new THREE.Color(options.orbTheme.orbMid) },
    uEdgeColor: { value: new THREE.Color(options.orbTheme.orbEdge) },
    uSecondaryColor: {
      value: new THREE.Color(options.orbTheme.nebulaSecondary),
    },
    uHeroStars: { value: heroStarUniforms },
  };
  const nebulaMat = new THREE.ShaderMaterial({
    uniforms: nebulaUniforms,
    vertexShader: NEBULA_VOLUME_VERT,
    fragmentShader: NEBULA_VOLUME_FRAG,
    transparent: false,
    depthWrite: true,
  });
  const nebulaMesh = new THREE.Mesh(shapeBundle.nebulaGeo, nebulaMat);
  nebulaMesh.renderOrder = 1;
  orbGroup.add(nebulaMesh);

  // 2. Outer Crystal Lens Shell (active for non-spherical 3D forms and reduced-motion/non-VFX fallback)
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(0xffffff),
    metalness: 0.0,
    roughness: options.liquidGlassEnabled ? activeGlassProfile.roughness : 0.22,
    ior: activeGlassProfile.ior,
    thickness: 2.1,
    transmission: isSoftwareGl ? 0.0 : options.liquidGlassEnabled ? 1.0 : 0.72,
    dispersion: options.liquidGlassEnabled ? activeGlassProfile.dispersion : 0.8,
    attenuationColor: new THREE.Color(options.orbTheme.orbCore).lerp(
      _whiteColor,
      0.82
    ),
    attenuationDistance: 4.5,
    clearcoat: options.liquidGlassEnabled ? 1.0 : 0.28,
    clearcoatRoughness: options.liquidGlassEnabled
      ? Math.max(0.01, activeGlassProfile.roughness)
      : 0.22,
    iridescence: options.liquidGlassEnabled ? 0.24 : 0.0,
    iridescenceIOR: 1.32,
    iridescenceThicknessMinimum: 140,
    iridescenceThicknessMaximum: 420,
    specularIntensity: 1.0,
    specularColor: new THREE.Color(0xffffff),
    envMapIntensity: options.liquidGlassEnabled ? 2.45 : 1.05,
    transparent: isSoftwareGl,
    opacity: isSoftwareGl ? 0.28 : 1.0,
    depthWrite: !isSoftwareGl,
  });
  const glassMesh = new THREE.Mesh(shapeBundle.glassGeo, glassMat);
  glassMesh.renderOrder = 10;
  orbGroup.add(glassMesh);

  // 3. Prismatic Fresnel Rim Shell
  const rimUniforms = {
    uTime: { value: 0 },
    uPulse: { value: 0 },
    uGlassStrength: { value: options.liquidGlassEnabled ? 1.0 : 0.3 },
    uIsDark: { value: options.isDark ? 1.0 : 0.0 },
    uPrimaryColor: { value: new THREE.Color(options.orbTheme.accentHex) },
    uSecondaryColor: {
      value: new THREE.Color(options.orbTheme.nebulaSecondary),
    },
  };
  const rimMat = new THREE.ShaderMaterial({
    uniforms: rimUniforms,
    vertexShader: FRESNEL_RIM_VERT,
    fragmentShader: FRESNEL_RIM_FRAG,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const rimMesh = new THREE.Mesh(shapeBundle.rimGeo, rimMat);
  rimMesh.renderOrder = 12;
  orbGroup.add(rimMesh);

  // 4. Camera-aligned Smooth Radial Energy Ring (fallback only when VFX-JS is inactive)
  const shockRingGeo = new THREE.PlaneGeometry(2.75, 2.75);
  const shockRingUniforms = {
    uTapWave: { value: 1.0 },
    uPulse: { value: 0.0 },
    uIsDark: { value: options.isDark ? 1.0 : 0.0 },
    uAccentColor: { value: new THREE.Color(options.orbTheme.accentHex) },
    uSecondaryColor: {
      value: new THREE.Color(options.orbTheme.nebulaSecondary),
    },
  };
  const shockRingMat = new THREE.ShaderMaterial({
    uniforms: shockRingUniforms,
    vertexShader: SHOCK_RING_VERT,
    fragmentShader: SHOCK_RING_FRAG,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const shockRingMesh = new THREE.Mesh(shockRingGeo, shockRingMat);
  shockRingMesh.position.set(0, 0, -0.04);
  shockRingMesh.renderOrder = 14;
  shockRingMesh.visible = false;
  scene.add(shockRingMesh);

  // 5. Invisible Raycast Hit Proxy covering the relic
  const hitMat = new THREE.MeshBasicMaterial({ visible: false });
  const hitMesh = new THREE.Mesh(shapeBundle.hitGeo, hitMat);
  orbGroup.add(hitMesh);

  // Animation, pointer hover liquid ripple, quaternion drag-spin & tap shockwave state
  let simTime = 0;
  let pulse = 0;
  let shockProgress = 1; // >= 1 means idle
  let pointerDownX = 0;
  let pointerDownY = 0;
  let dragPrevX = 0;
  let dragPrevY = 0;
  let dragPrevTime = 0;
  let pointerActive = false;
  let isDragging = false;
  let angVelX = 0;
  let angVelY = 0;

  let pointerTargetX = 0;
  let pointerTargetY = 0;
  let pointerX = 0;
  let pointerY = 0;
  let pointerVelX = 0;
  let pointerVelY = 0;
  let hoverTarget = 0;
  let hoverStrength = 0;
  let rippleEnergy = 0;
  let orbScale = 1;

  const applyRotationIncrement = (rx: number, ry: number) => {
    if (Math.abs(ry) > 1e-6) {
      _deltaQuatY.setFromAxisAngle(_worldYAxis, ry);
      orbGroup.quaternion.premultiply(_deltaQuatY);
    }
    if (Math.abs(rx) > 1e-6) {
      _deltaQuatX.setFromAxisAngle(_worldXAxis, rx);
      orbGroup.quaternion.premultiply(_deltaQuatX);
    }
    orbGroup.quaternion.normalize();
  };

  const vfxState: LiquidGlassVfxState = {
    pointerX: 0,
    pointerY: 0,
    pointerVelX: 0,
    pointerVelY: 0,
    hoverStrength: 0,
    rippleEnergy: 0,
    tapWave: 1,
    pulse: 0,
    lensScale: BASE_LENS_SCALE,
    shapeMode: activeShape === 'sphere' ? 0 : 1,
    refractionStrength: activeGlassProfile.refractionStrength,
    frostAmount: activeGlassProfile.frostAmount,
    simTime: 0,
    liquidGlassEnabled: options.liquidGlassEnabled,
    isDark: options.isDark,
    accentRgb: [
      _targetAccent.set(options.orbTheme.accentHex).r,
      _targetAccent.g,
      _targetAccent.b,
    ],
    secondaryRgb: [
      _targetSecondary.set(options.orbTheme.nebulaSecondary).r,
      _targetSecondary.g,
      _targetSecondary.b,
    ],
  };

  let vfxHandle: LiquidGlassVfxHandle = {
    isActive: () => false,
    isReady: () => false,
    render: () => {},
    dispose: () => {},
  };

  const updateHeroStarPositions = (t: number, boost: number) => {
    for (let i = 0; i < HERO_STAR_COUNT; i++) {
      const m = moteSeeds[i];
      const theta = m.theta + t * m.speedTheta * 0.45 * (1 + boost * 0.4);
      const phi = m.phi + Math.sin(t * m.speedPhi * 0.6 + m.phase) * 0.18;
      const r = m.radius * 0.78 * (1 + Math.sin(t * 0.7 + m.phase) * 0.03);
      const sinPhi = Math.sin(phi);
      const twinkle = 0.7 + 0.35 * Math.sin(t * 2.2 + m.phase);

      heroStarUniforms[i].set(
        r * sinPhi * Math.cos(theta),
        r * Math.cos(phi),
        r * sinPhi * Math.sin(theta),
        twinkle
      );
    }
  };

  const syncLocalCameraUniform = () => {
    orbGroup.updateMatrixWorld(true);
    _invMat4.copy(nebulaMesh.matrixWorld).invert();
    _localCam.copy(camera.position).applyMatrix4(_invMat4);
    nebulaUniforms.uLocalCamPos.value.copy(_localCam);
  };

  updateHeroStarPositions(0, 0);
  syncLocalCameraUniform();

  const syncThemeColorsImmediate = () => {
    nebulaUniforms.uCoreColor.value.set(options.orbTheme.orbCore);
    nebulaUniforms.uMidColor.value.set(options.orbTheme.orbMid);
    nebulaUniforms.uEdgeColor.value.set(options.orbTheme.orbEdge);
    nebulaUniforms.uSecondaryColor.value.set(options.orbTheme.nebulaSecondary);
    nebulaUniforms.uIsDark.value = options.isDark ? 1.0 : 0.0;

    bgStarfieldUniforms.uAccentColor.value.set(options.orbTheme.accentHex);
    bgStarfieldUniforms.uSecondaryColor.value.set(
      options.orbTheme.nebulaSecondary
    );
    bgStarfieldUniforms.uEdgeColor.value.set(options.orbTheme.orbEdge);
    bgStarfieldUniforms.uIsDark.value = options.isDark ? 1.0 : 0.0;

    rimUniforms.uPrimaryColor.value.set(options.orbTheme.accentHex);
    rimUniforms.uSecondaryColor.value.set(options.orbTheme.nebulaSecondary);
    rimUniforms.uIsDark.value = options.isDark ? 1.0 : 0.0;

    innerCoreLight.color.set(options.orbTheme.accentHex);
    glassMat.attenuationColor
      .set(options.orbTheme.orbCore)
      .lerp(_whiteColor, 0.82);
    shockRingUniforms.uAccentColor.value.set(options.orbTheme.accentHex);
    shockRingUniforms.uSecondaryColor.value.set(
      options.orbTheme.nebulaSecondary
    );
    shockRingUniforms.uIsDark.value = options.isDark ? 1.0 : 0.0;
    hemiLight.intensity = options.isDark ? 1.05 : 1.35;

    vfxState.accentRgb[0] = rimUniforms.uPrimaryColor.value.r;
    vfxState.accentRgb[1] = rimUniforms.uPrimaryColor.value.g;
    vfxState.accentRgb[2] = rimUniforms.uPrimaryColor.value.b;
    vfxState.secondaryRgb[0] = rimUniforms.uSecondaryColor.value.r;
    vfxState.secondaryRgb[1] = rimUniforms.uSecondaryColor.value.g;
    vfxState.secondaryRgb[2] = rimUniforms.uSecondaryColor.value.b;
    vfxState.isDark = options.isDark;
    vfxState.liquidGlassEnabled = options.liquidGlassEnabled;
  };

  const applyGlassMaterialSettings = () => {
    const g = options.liquidGlassEnabled;
    const p = activeGlassProfile;
    glassMat.roughness = g ? p.roughness : 0.22;
    glassMat.ior = p.ior;
    glassMat.transmission = isSoftwareGl ? 0.0 : g ? 1.0 : 0.72;
    glassMat.dispersion = g ? p.dispersion : 0.8;
    glassMat.clearcoat = g ? 1.0 : 0.28;
    glassMat.clearcoatRoughness = g ? Math.max(0.01, p.roughness) : 0.22;
    glassMat.iridescence = g ? 0.24 : 0.0;
    glassMat.envMapIntensity = g ? 2.45 : 1.05;
    glassMat.transparent = isSoftwareGl;
    glassMat.opacity = isSoftwareGl ? 0.28 : 1.0;
    glassMat.depthWrite = !isSoftwareGl;
    glassMat.needsUpdate = true;

    rimUniforms.uGlassStrength.value = g ? 1.0 : 0.3;
    vfxState.liquidGlassEnabled = g;
    vfxState.refractionStrength = p.refractionStrength;
    vfxState.frostAmount = p.frostAmount;
  };

  const swapShapeGeometries = (nextShape: OrbShape) => {
    const nextBundle = buildShapeGeometries(nextShape);
    nebulaMesh.geometry = nextBundle.nebulaGeo;
    glassMesh.geometry = nextBundle.glassGeo;
    rimMesh.geometry = nextBundle.rimGeo;
    hitMesh.geometry = nextBundle.hitGeo;

    shapeBundle.nebulaGeo.dispose();
    shapeBundle.glassGeo.dispose();
    shapeBundle.rimGeo.dispose();
    shapeBundle.hitGeo.dispose();
    shapeBundle = nextBundle;

    nebulaUniforms.uVolumeDepth.value = nextBundle.volumeDepth;
    nebulaUniforms.uIsTorus.value = nextBundle.isTorus;

    angVelX = 0;
    angVelY = 0;
    if (nextShape === 'sphere') {
      orbGroup.rotation.set(0, 0, 0);
    } else if (nextShape === 'heart') {
      orbGroup.rotation.set(0.12, 0.28, 0.02);
    } else {
      orbGroup.rotation.set(0.22, 0.42, 0.04);
    }
  };

  const renderFrame = () => {
    if (disposed || contextLost) return;

    const vfxReady = vfxHandle.isReady();
    const isSphere = activeShape === 'sphere';

    // Sphere hides Three.js outer glass when VFX-JS runs spherical SDF refraction;
    // non-spherical 3D forms keep Three.js crystal facets visible and pass through VFX-JS silhouette + radial energy ring.
    glassMesh.visible = !isSphere || !vfxReady;
    rimMesh.visible = !isSphere || !vfxReady;
    shockRingMesh.visible = !vfxReady && (shockProgress < 0.995 || pulse > 0.01);
    bgStarfieldMesh.visible = isSphere && vfxReady;

    shockRingUniforms.uTapWave.value = shockProgress;
    shockRingUniforms.uPulse.value = pulse;

    vfxState.pointerX = pointerX;
    vfxState.pointerY = pointerY;
    vfxState.pointerVelX = pointerVelX;
    vfxState.pointerVelY = pointerVelY;
    vfxState.hoverStrength = hoverStrength;
    vfxState.rippleEnergy = rippleEnergy;
    vfxState.tapWave = shockProgress;
    vfxState.pulse = pulse;
    vfxState.lensScale = BASE_LENS_SCALE * orbScale;
    vfxState.shapeMode = isSphere ? 0 : 1;
    vfxState.refractionStrength = activeGlassProfile.refractionStrength;
    vfxState.frostAmount = activeGlassProfile.frostAmount;
    vfxState.simTime = simTime;
    vfxState.isDark = options.isDark;
    vfxState.liquidGlassEnabled = options.liquidGlassEnabled;

    syncLocalCameraUniform();
    renderer.render(scene, camera);

    if (vfxReady) {
      vfxHandle.render();
    }
  };

  const requestRender = () => {
    if (disposed || contextLost || options.animationsEnabled || renderRequested) {
      return;
    }
    renderRequested = true;
    rafId = window.requestAnimationFrame(() => {
      renderRequested = false;
      renderFrame();
    });
  };

  // Initialize VFX-JS Liquid Glass post-effect pipeline (gracefully falls back when reduced-motion)
  vfxHandle = createLiquidGlassVfx(
    canvas,
    pixelRatio,
    () => vfxState,
    () => {
      if (disposed || contextLost) return;
      if (options.animationsEnabled) {
        renderFrame();
      } else {
        requestRender();
      }
    }
  );

  // Software WebGL GPU-fence pacing helper
  const afterDraw = (cb: () => void) => {
    const gl = renderer.getContext() as WebGL2RenderingContext;
    const sync =
      typeof gl.fenceSync === 'function'
        ? gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0)
        : null;
    if (!sync) {
      syncTimeoutId = window.setTimeout(cb, 80);
      return;
    }
    gl.flush();
    const check = () => {
      if (disposed || contextLost) {
        gl.deleteSync(sync);
        return;
      }
      const status = gl.clientWaitSync(sync, 0, 0);
      if (status === gl.TIMEOUT_EXPIRED) {
        syncTimeoutId = window.setTimeout(check, 8);
      } else {
        gl.deleteSync(sync);
        syncTimeoutId = window.setTimeout(cb, 80);
      }
    };
    check();
  };

  let lastTime = performance.now();

  const stepAndRender = (now: number) => {
    if (disposed || contextLost) return;

    const dt = Math.min((now - lastTime) / 1000, 0.05);
    lastTime = now;

    if (options.animationsEnabled) {
      simTime += dt;
      pulse = THREE.MathUtils.damp(pulse, 0, 4.4, dt);

      // Smooth pointer hover damping + viscous liquid wake decay
      const prevPtrX = pointerX;
      const prevPtrY = pointerY;
      pointerX = THREE.MathUtils.damp(pointerX, pointerTargetX, 11.0, dt);
      pointerY = THREE.MathUtils.damp(pointerY, pointerTargetY, 11.0, dt);

      const safeDt = Math.max(dt, 0.004);
      const instVx = (pointerX - prevPtrX) / safeDt;
      const instVy = (pointerY - prevPtrY) / safeDt;
      pointerVelX = THREE.MathUtils.damp(
        pointerVelX,
        THREE.MathUtils.clamp(instVx, -2.5, 2.5),
        10.0,
        dt
      );
      pointerVelY = THREE.MathUtils.damp(
        pointerVelY,
        THREE.MathUtils.clamp(instVy, -2.5, 2.5),
        10.0,
        dt
      );

      hoverStrength = THREE.MathUtils.damp(hoverStrength, hoverTarget, 6.5, dt);
      rippleEnergy = THREE.MathUtils.damp(rippleEnergy, 0, 3.2, dt);

      // Subtle 3D camera parallax driven by pointer hover while keeping orb centered
      const parallaxX = THREE.MathUtils.clamp(pointerX * hoverStrength, -1, 1) * 0.34;
      const parallaxY = THREE.MathUtils.clamp(pointerY * hoverStrength, -1, 1) * 0.34;
      camera.position.x = THREE.MathUtils.damp(camera.position.x, parallaxX, 6.0, dt);
      camera.position.y = THREE.MathUtils.damp(camera.position.y, parallaxY, 6.0, dt);
      camera.position.z = CAMERA_BASE_Z;
      camera.lookAt(0, 0, 0);

      // Gentle breathing + scale impulse on tap + momentum & gentle idle 3D rotation for all shapes
      const breathe = 1 + Math.sin(simTime * 1.35) * 0.014;
      orbScale = breathe + pulse * 0.042;
      orbGroup.scale.setScalar(orbScale);
      orbGroup.position.y = Math.sin(simTime * 1.1) * 0.022;

      if (isDragging) {
        if (now - dragPrevTime > 45) {
          angVelX = THREE.MathUtils.damp(angVelX, 0, 12, dt);
          angVelY = THREE.MathUtils.damp(angVelY, 0, 12, dt);
        }
      } else {
        const idleSpinY =
          (activeShape === 'sphere' ? 0.09 : 0.28) +
          pulse * (activeShape === 'sphere' ? 0.2 : 0.36);
        angVelY = THREE.MathUtils.damp(angVelY, idleSpinY, 2.6, dt);
        angVelX = THREE.MathUtils.damp(angVelX, 0, 2.8, dt);
        applyRotationIncrement(angVelX * dt, angVelY * dt);
      }

      nebulaUniforms.uTime.value = simTime;
      nebulaUniforms.uPulse.value = pulse;
      bgStarfieldUniforms.uTime.value = simTime;
      bgStarfieldUniforms.uPulse.value = pulse;
      rimUniforms.uTime.value = simTime;
      rimUniforms.uPulse.value = pulse;

      // Smoothly damp theme colors so taps feel fluid and chromatic
      _targetCore.set(options.orbTheme.orbCore);
      _targetMid.set(options.orbTheme.orbMid);
      _targetEdge.set(options.orbTheme.orbEdge);
      _targetAccent.set(options.orbTheme.accentHex);
      _targetSecondary.set(options.orbTheme.nebulaSecondary);

      const dampRate = 5.2;
      const alpha = 1 - Math.exp(-dampRate * dt);

      nebulaUniforms.uCoreColor.value.lerp(_targetCore, alpha);
      nebulaUniforms.uMidColor.value.lerp(_targetMid, alpha);
      nebulaUniforms.uEdgeColor.value.lerp(_targetEdge, alpha);
      nebulaUniforms.uSecondaryColor.value.lerp(_targetSecondary, alpha);
      nebulaUniforms.uIsDark.value = THREE.MathUtils.damp(
        nebulaUniforms.uIsDark.value,
        options.isDark ? 1.0 : 0.0,
        dampRate,
        dt
      );

      bgStarfieldUniforms.uAccentColor.value.lerp(_targetAccent, alpha);
      bgStarfieldUniforms.uSecondaryColor.value.lerp(_targetSecondary, alpha);
      bgStarfieldUniforms.uEdgeColor.value.lerp(_targetEdge, alpha);
      bgStarfieldUniforms.uIsDark.value = nebulaUniforms.uIsDark.value;

      rimUniforms.uPrimaryColor.value.lerp(_targetAccent, alpha);
      rimUniforms.uSecondaryColor.value.lerp(_targetSecondary, alpha);
      rimUniforms.uIsDark.value = nebulaUniforms.uIsDark.value;

      shockRingUniforms.uAccentColor.value.copy(rimUniforms.uPrimaryColor.value);
      shockRingUniforms.uSecondaryColor.value.copy(
        rimUniforms.uSecondaryColor.value
      );
      shockRingUniforms.uIsDark.value = nebulaUniforms.uIsDark.value;

      vfxState.accentRgb[0] = rimUniforms.uPrimaryColor.value.r;
      vfxState.accentRgb[1] = rimUniforms.uPrimaryColor.value.g;
      vfxState.accentRgb[2] = rimUniforms.uPrimaryColor.value.b;
      vfxState.secondaryRgb[0] = rimUniforms.uSecondaryColor.value.r;
      vfxState.secondaryRgb[1] = rimUniforms.uSecondaryColor.value.g;
      vfxState.secondaryRgb[2] = rimUniforms.uSecondaryColor.value.b;

      innerCoreLight.color.lerp(_targetAccent, alpha);
      innerCoreLight.intensity = 2.4 + pulse * 1.8;

      _attenuationTarget.copy(_targetCore).lerp(_whiteColor, 0.82);
      glassMat.attenuationColor.lerp(_attenuationTarget, alpha);

      updateHeroStarPositions(simTime, pulse);

      // Advance radial shockwave progress
      if (shockProgress < 1) {
        shockProgress = Math.min(1, shockProgress + dt * 1.5);
      }
    }

    renderFrame();
  };

  const loop = (now: number) => {
    if (disposed || contextLost || !options.animationsEnabled) return;
    stepAndRender(now);
    if (isSoftwareGl) {
      afterDraw(() => loop(performance.now()));
    } else {
      rafId = window.requestAnimationFrame(loop);
    }
  };

  const startLoop = () => {
    window.cancelAnimationFrame(rafId);
    window.clearTimeout(syncTimeoutId);
    if (disposed || contextLost) return;
    if (options.animationsEnabled) {
      lastTime = performance.now();
      if (isSoftwareGl) {
        loop(lastTime);
      } else {
        rafId = window.requestAnimationFrame(loop);
      }
    } else {
      syncThemeColorsImmediate();
      orbScale = 1;
      orbGroup.scale.setScalar(1);
      orbGroup.position.y = 0;
      camera.position.set(0, 0, CAMERA_BASE_Z);
      camera.lookAt(0, 0, 0);
      hoverStrength = 0;
      rippleEnergy = 0;
      angVelX = 0;
      angVelY = 0;
      shockProgress = 1;
      requestRender();
    }
  };

  if (!isSoftwareGl) {
    renderer.compile(scene, camera);
  }

  const updatePointerCoords = (e: PointerEvent) => {
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    const ndcX = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const ndcY = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    const localX = ndcX / BASE_LENS_SCALE;
    const localY = ndcY / BASE_LENS_SCALE;

    const distMoved = Math.hypot(localX - pointerTargetX, localY - pointerTargetY);
    pointerTargetX = THREE.MathUtils.clamp(localX, -1.1, 1.1);
    pointerTargetY = THREE.MathUtils.clamp(localY, -1.1, 1.1);

    const insideSphere = Math.hypot(localX, localY) <= 1.06;
    hoverTarget = insideSphere ? 1.0 : 0.25;
    if (insideSphere && options.animationsEnabled) {
      rippleEnergy = Math.min(1.45, rippleEnergy + distMoved * 1.9);
    }
  };

  const handlePointerEnter = (e: PointerEvent) => {
    updatePointerCoords(e);
    if (options.animationsEnabled) {
      rippleEnergy = Math.min(1.4, rippleEnergy + 0.52);
    }
  };

  const handlePointerMove = (e: PointerEvent) => {
    updatePointerCoords(e);
    if (!pointerActive) return;

    const now = performance.now();
    const dx = e.clientX - dragPrevX;
    const dy = e.clientY - dragPrevY;
    const dragDt = Math.max((now - dragPrevTime) / 1000, 0.006);
    dragPrevX = e.clientX;
    dragPrevY = e.clientY;
    dragPrevTime = now;

    if (!isDragging && !isTapGesture(pointerDownX, pointerDownY, e.clientX, e.clientY, 5)) {
      isDragging = true;
      canvas.style.cursor = 'grabbing';
    }

    const rect = canvas.getBoundingClientRect();
    const span = Math.max(Math.min(rect.width, rect.height), 160);
    const radPerPx = 3.2 / span;
    const rotY = dx * radPerPx;
    const rotX = dy * radPerPx;

    applyRotationIncrement(rotX, rotY);

    if (options.animationsEnabled) {
      const instVelY = THREE.MathUtils.clamp(rotY / dragDt, -9.0, 9.0);
      const instVelX = THREE.MathUtils.clamp(rotX / dragDt, -9.0, 9.0);
      angVelY = THREE.MathUtils.lerp(angVelY, instVelY, 0.55);
      angVelX = THREE.MathUtils.lerp(angVelX, instVelX, 0.55);
      rippleEnergy = Math.min(1.45, rippleEnergy + (Math.abs(dx) + Math.abs(dy)) * 0.012);
    } else {
      requestRender();
    }
  };

  const handlePointerLeave = () => {
    if (!pointerActive) {
      hoverTarget = 0;
      pointerTargetX = 0;
      pointerTargetY = 0;
    }
  };

  const handlePointerDown = (e: PointerEvent) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    pointerActive = true;
    isDragging = false;
    pointerDownX = e.clientX;
    pointerDownY = e.clientY;
    dragPrevX = e.clientX;
    dragPrevY = e.clientY;
    dragPrevTime = performance.now();
    try {
      canvas.setPointerCapture(e.pointerId);
    } catch {
      // Ignore capture errors on unsupported targets.
    }
    updatePointerCoords(e);
    if (options.animationsEnabled) {
      rippleEnergy = Math.min(1.45, rippleEnergy + 0.45);
    }
  };

  const handlePointerUp = (e: PointerEvent) => {
    if (!pointerActive) return;
    pointerActive = false;
    isDragging = false;
    canvas.style.cursor = 'grab';
    try {
      if (canvas.hasPointerCapture(e.pointerId)) {
        canvas.releasePointerCapture(e.pointerId);
      }
    } catch {
      // Ignore release errors.
    }

    const maxDist = e.pointerType === 'mouse' ? 10 : 12;
    if (!isTapGesture(pointerDownX, pointerDownY, e.clientX, e.clientY, maxDist)) {
      return;
    }

    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    _pointerNdc.set(
      ((e.clientX - rect.left) / rect.width) * 2 - 1,
      -((e.clientY - rect.top) / rect.height) * 2 + 1
    );
    _raycaster.setFromCamera(_pointerNdc, camera);
    const hits = _raycaster.intersectObject(hitMesh, false);
    if (hits.length > 0) {
      callbacks.onTapOrb();
    }
  };

  const handlePointerCancel = (e: PointerEvent) => {
    pointerActive = false;
    isDragging = false;
    hoverTarget = 0;
    canvas.style.cursor = 'grab';
    try {
      if (canvas.hasPointerCapture(e.pointerId)) {
        canvas.releasePointerCapture(e.pointerId);
      }
    } catch {
      // Ignore release errors.
    }
  };

  canvas.addEventListener('pointerenter', handlePointerEnter);
  canvas.addEventListener('pointermove', handlePointerMove);
  canvas.addEventListener('pointerleave', handlePointerLeave);
  canvas.addEventListener('pointerdown', handlePointerDown);
  canvas.addEventListener('pointerup', handlePointerUp);
  canvas.addEventListener('pointercancel', handlePointerCancel);

  const handleScroll = () => {
    if (!options.animationsEnabled) {
      requestRender();
    }
  };
  window.addEventListener('scroll', handleScroll, { passive: true });

  const handleContextLost = (e: Event) => {
    e.preventDefault();
    contextLost = true;
    window.cancelAnimationFrame(rafId);
    window.clearTimeout(syncTimeoutId);
    callbacks.onContextLost?.();
  };

  const handleContextRestored = () => {
    contextLost = false;
    callbacks.onContextRestored?.();
    startLoop();
  };

  canvas.addEventListener('webglcontextlost', handleContextLost);
  canvas.addEventListener('webglcontextrestored', handleContextRestored);

  const triggerTap = () => {
    if (!options.animationsEnabled) {
      syncThemeColorsImmediate();
      requestRender();
      return;
    }
    pulse = computeOrbTapImpulse(pulse, 0.95, 1.45);
    rippleEnergy = Math.min(1.5, rippleEnergy + 0.85);
    shockProgress = 0.001;
  };

  const resize = () => {
    if (disposed || contextLost) return;
    const w = Math.max(container.clientWidth || 280, 160);
    const h = Math.max(container.clientHeight || 280, 160);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
    renderFrame();
  };

  const updateOptions = (next: GlassOrbOptions) => {
    const prevAnimations = options.animationsEnabled;
    const prevGlass = options.liquidGlassEnabled;
    const prevDark = options.isDark;
    const prevTap = options.tapCount;
    const nextShape: OrbShape = next.orbShape ?? 'sphere';
    const nextNebula: NebulaStyle = next.nebulaStyle ?? 'cosmic-swirl';
    const nextProfile: OrbGlassProfile =
      next.glassProfile ?? DEFAULT_GLASS_PROFILE;

    const shapeChanged = nextShape !== activeShape;
    const nebulaChanged = nextNebula !== activeNebulaStyle;
    const profileChanged =
      nextProfile.ior !== activeGlassProfile.ior ||
      nextProfile.dispersion !== activeGlassProfile.dispersion ||
      nextProfile.roughness !== activeGlassProfile.roughness ||
      nextProfile.refractionStrength !== activeGlassProfile.refractionStrength ||
      nextProfile.frostAmount !== activeGlassProfile.frostAmount;

    options = { ...next };
    activeShape = nextShape;
    activeNebulaStyle = nextNebula;
    activeGlassProfile = nextProfile;

    if (shapeChanged) {
      swapShapeGeometries(nextShape);
      syncThemeColorsImmediate();
    }

    if (nebulaChanged) {
      nebulaUniforms.uNebulaStyle.value = NEBULA_STYLE_INDEX[nextNebula];
    }

    if (prevGlass !== next.liquidGlassEnabled || profileChanged) {
      applyGlassMaterialSettings();
    }

    if (prevDark !== next.isDark) {
      hemiLight.intensity = next.isDark ? 1.05 : 1.35;
      if (!next.animationsEnabled) {
        nebulaUniforms.uIsDark.value = next.isDark ? 1.0 : 0.0;
        bgStarfieldUniforms.uIsDark.value = next.isDark ? 1.0 : 0.0;
        rimUniforms.uIsDark.value = next.isDark ? 1.0 : 0.0;
      }
    }

    if (next.tapCount !== prevTap) {
      triggerTap();
    }

    if (prevAnimations !== next.animationsEnabled) {
      startLoop();
    } else if (!next.animationsEnabled || shapeChanged || nebulaChanged) {
      if (!next.animationsEnabled) {
        syncThemeColorsImmediate();
        requestRender();
      }
    }
  };

  const dispose = () => {
    if (disposed) return;
    disposed = true;
    window.cancelAnimationFrame(rafId);
    window.clearTimeout(syncTimeoutId);

    vfxHandle.dispose();

    window.removeEventListener('scroll', handleScroll);
    canvas.removeEventListener('pointerenter', handlePointerEnter);
    canvas.removeEventListener('pointermove', handlePointerMove);
    canvas.removeEventListener('pointerleave', handlePointerLeave);
    canvas.removeEventListener('pointerdown', handlePointerDown);
    canvas.removeEventListener('pointerup', handlePointerUp);
    canvas.removeEventListener('pointercancel', handlePointerCancel);
    canvas.removeEventListener('webglcontextlost', handleContextLost);
    canvas.removeEventListener('webglcontextrestored', handleContextRestored);

    bgStarfieldGeo.dispose();
    bgStarfieldMat.dispose();
    shapeBundle.nebulaGeo.dispose();
    nebulaMat.dispose();
    shapeBundle.glassGeo.dispose();
    glassMat.dispose();
    shapeBundle.rimGeo.dispose();
    rimMat.dispose();
    shockRingGeo.dispose();
    shockRingMat.dispose();
    shapeBundle.hitGeo.dispose();
    hitMat.dispose();
    envTexture.dispose();

    if (rectLight) {
      rectLight.dispose();
    }
    renderer.dispose();
    if (canvas.parentElement === container) {
      container.removeChild(canvas);
    }
  };

  startLoop();

  return {
    updateOptions,
    triggerTap,
    resize,
    dispose,
  };
}
