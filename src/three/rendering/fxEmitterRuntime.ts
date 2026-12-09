import * as THREE from 'three';
import { MeshBasicNodeMaterial } from 'three/webgpu';
import {
  Fn,
  If,
  attribute,
  cameraProjectionMatrix,
  clamp,
  cos,
  float,
  length,
  modelViewMatrix,
  positionGeometry,
  sin,
  texture,
  uniform,
  uv,
  varying,
  vec2,
  vec3,
  vec4,
} from 'three/tsl';
import { getFxPresetMeta } from '../../data/fxEmitterPresets';
import type { FxEmitterConfig, FxEmitterPresetId } from '../../types/maker';
import { ArcaneVfxController, isArcanePreset } from './arcaneVfxSystem';
import { getCachedAssetSync, loadCustomAssetToCache } from './gltfAssetManager';
import {
  polygonizeSdfToGeometry,
  SdfFieldEvaluator,
  type SdfPrimitive,
} from '../world/sdfMarchingCubes';

type SpriteKind =
  | 'puff'
  | 'flame'
  | 'spark'
  | 'star'
  | 'glow'
  | 'droplet'
  | 'snowflake'
  | 'steam'
  | 'fume'
  | 'cloud'
  | 'shard'
  | 'ring'
  | 'dust';

const spriteTextureCache = new Map<SpriteKind, THREE.CanvasTexture>();

function getSpriteTexture(kind: SpriteKind): THREE.CanvasTexture {
  const existing = spriteTextureCache.get(kind);
  if (existing) return existing;

  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const half = size / 2;

  ctx.clearRect(0, 0, size, size);

  if (kind === 'puff') {
    // Soft multi-lobe billowy cloud puff for smoke and volumetric mist cards
    const lobes: [number, number, number, number][] = [
      [0, 0, half * 0.92, 0.72],
      [-14, -8, half * 0.62, 0.42],
      [15, -6, half * 0.58, 0.38],
      [-8, 13, half * 0.54, 0.36],
      [12, 11, half * 0.52, 0.34],
    ];
    for (const [ox, oy, rad, alpha] of lobes) {
      const grad = ctx.createRadialGradient(half + ox, half + oy, 2, half + ox, half + oy, rad);
      grad.addColorStop(0, `rgba(255,255,255,${alpha})`);
      grad.addColorStop(0.5, `rgba(255,255,255,${alpha * 0.45})`);
      grad.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(half + ox, half + oy, rad, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (kind === 'steam') {
    // Airy curling translucent vapor curl for coffee/kettle/geyser steam
    const curls: [number, number, number, number][] = [
      [-6, -12, half * 0.62, 0.48],
      [10, -2, half * 0.54, 0.38],
      [-10, 12, half * 0.56, 0.34],
      [4, 2, half * 0.72, 0.32],
    ];
    for (const [ox, oy, rad, alpha] of curls) {
      const grad = ctx.createRadialGradient(half + ox, half + oy, 1, half + ox, half + oy, rad);
      grad.addColorStop(0, `rgba(255,255,255,${alpha})`);
      grad.addColorStop(0.45, `rgba(255,255,255,${alpha * 0.4})`);
      grad.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(half + ox, half + oy, rad, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (kind === 'fume') {
    // Swirling ethereal gaseous pockets for poison / bad-smell clouds
    const pockets: [number, number, number, number][] = [
      [0, -4, half * 0.84, 0.58],
      [-18, 6, half * 0.52, 0.46],
      [18, -10, half * 0.5, 0.44],
      [8, 16, half * 0.46, 0.4],
    ];
    for (const [ox, oy, rad, alpha] of pockets) {
      const grad = ctx.createRadialGradient(half + ox, half + oy, 4, half + ox, half + oy, rad);
      grad.addColorStop(0, `rgba(255,255,255,${alpha})`);
      grad.addColorStop(0.55, `rgba(255,255,255,${alpha * 0.32})`);
      grad.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(half + ox, half + oy, rad, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (kind === 'cloud') {
    // Fluffy cumulus cluster with sunlit crown and soft flat underside
    const puffs: [number, number, number, number][] = [
      [0, -10, half * 0.58, 0.86],
      [-24, 4, half * 0.46, 0.78],
      [24, 5, half * 0.46, 0.78],
      [0, 10, half * 0.64, 0.72],
    ];
    for (const [ox, oy, rad, alpha] of puffs) {
      const grad = ctx.createRadialGradient(half + ox, half + oy - 6, 4, half + ox, half + oy, rad);
      grad.addColorStop(0, `rgba(255,255,255,${alpha})`);
      grad.addColorStop(0.62, `rgba(245,250,255,${alpha * 0.55})`);
      grad.addColorStop(1, 'rgba(235,245,255,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(half + ox, half + oy, rad, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (kind === 'dust') {
    // Soft aerated earth/pollen cloudlet with suspended grit motes
    const main = ctx.createRadialGradient(half, half, 2, half, half, half * 0.88);
    main.addColorStop(0, 'rgba(255,255,255,0.68)');
    main.addColorStop(0.48, 'rgba(255,255,255,0.34)');
    main.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = main;
    ctx.beginPath();
    ctx.arc(half, half, half * 0.88, 0, Math.PI * 2);
    ctx.fill();
    const specs: [number, number, number][] = [
      [-18, -14, 4], [20, -10, 3.5], [-12, 18, 4], [15, 16, 3], [2, -24, 3],
    ];
    for (const [sx, sy, sr] of specs) {
      const g = ctx.createRadialGradient(half + sx, half + sy, 0, half + sx, half + sy, sr * 2.2);
      g.addColorStop(0, 'rgba(255,255,255,0.75)');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(half + sx, half + sy, sr * 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (kind === 'ring') {
    // Luminous radial healing / shockwave halo ring
    const ringGrad = ctx.createRadialGradient(half, half, half * 0.42, half, half, half * 0.94);
    ringGrad.addColorStop(0, 'rgba(255,255,255,0)');
    ringGrad.addColorStop(0.42, 'rgba(255,255,255,0.28)');
    ringGrad.addColorStop(0.68, 'rgba(255,255,255,0.98)');
    ringGrad.addColorStop(0.84, 'rgba(255,255,255,0.42)');
    ringGrad.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = ringGrad;
    ctx.beginPath();
    ctx.arc(half, half, half * 0.94, 0, Math.PI * 2);
    ctx.fill();
  } else if (kind === 'shard') {
    // Crisp diamond frost/crystal glint with radial halo
    const aura = ctx.createRadialGradient(half, half, 2, half, half, half * 0.85);
    aura.addColorStop(0, 'rgba(255,255,255,0.85)');
    aura.addColorStop(0.4, 'rgba(200,245,255,0.3)');
    aura.addColorStop(1, 'rgba(200,245,255,0)');
    ctx.fillStyle = aura;
    ctx.fillRect(0, 0, size, size);

    ctx.fillStyle = 'rgba(255,255,255,0.96)';
    ctx.beginPath();
    ctx.moveTo(half, half - half * 0.82);
    ctx.lineTo(half + half * 0.38, half);
    ctx.lineTo(half, half + half * 0.82);
    ctx.lineTo(half - half * 0.38, half);
    ctx.closePath();
    ctx.fill();
  } else if (kind === 'flame') {
    const grad = ctx.createRadialGradient(half, half * 1.05, 4, half, half, half * 0.96);
    grad.addColorStop(0, 'rgba(255,255,255,1)');
    grad.addColorStop(0.32, 'rgba(255,245,220,0.88)');
    grad.addColorStop(0.68, 'rgba(255,180,90,0.34)');
    grad.addColorStop(1, 'rgba(255,120,20,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(half, half, half * 0.96, 0, Math.PI * 2);
    ctx.fill();
  } else if (kind === 'spark') {
    const grad = ctx.createRadialGradient(half, half, 2, half, half, half * 0.95);
    grad.addColorStop(0, 'rgba(255,255,255,1)');
    grad.addColorStop(0.25, 'rgba(255,255,255,0.92)');
    grad.addColorStop(0.55, 'rgba(255,220,160,0.35)');
    grad.addColorStop(1, 'rgba(255,180,80,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  } else if (kind === 'star') {
    // Glowing core + crisp 4-point magic star glint
    const core = ctx.createRadialGradient(half, half, 2, half, half, half * 0.86);
    core.addColorStop(0, 'rgba(255,255,255,1)');
    core.addColorStop(0.22, 'rgba(255,255,255,0.85)');
    core.addColorStop(0.55, 'rgba(255,255,255,0.22)');
    core.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = core;
    ctx.fillRect(0, 0, size, size);

    ctx.save();
    ctx.translate(half, half);
    ctx.fillStyle = 'rgba(255,255,255,0.96)';
    for (let i = 0; i < 4; i++) {
      ctx.rotate(Math.PI / 2);
      ctx.beginPath();
      ctx.moveTo(0, -half * 0.94);
      ctx.quadraticCurveTo(6, -10, 12, 0);
      ctx.quadraticCurveTo(6, 10, 0, half * 0.94);
      ctx.quadraticCurveTo(-6, 10, -12, 0);
      ctx.quadraticCurveTo(-6, -10, 0, -half * 0.94);
      ctx.fill();
    }
    ctx.restore();
  } else if (kind === 'glow') {
    // Pure soft radial glowing light orb for fireflies (zero star spikes)
    const orb = ctx.createRadialGradient(half, half, 1, half, half, half * 0.92);
    orb.addColorStop(0, 'rgba(255,255,245,1)');
    orb.addColorStop(0.2, 'rgba(255,246,196,0.92)');
    orb.addColorStop(0.46, 'rgba(255,224,120,0.44)');
    orb.addColorStop(0.75, 'rgba(255,196,72,0.14)');
    orb.addColorStop(1, 'rgba(255,180,50,0)');
    ctx.fillStyle = orb;
    ctx.beginPath();
    ctx.arc(half, half, half * 0.92, 0, Math.PI * 2);
    ctx.fill();
  } else if (kind === 'droplet') {
    const grad = ctx.createRadialGradient(half - 6, half - 8, 4, half, half, half * 0.85);
    grad.addColorStop(0, 'rgba(255,255,255,1)');
    grad.addColorStop(0.45, 'rgba(235,250,255,0.86)');
    grad.addColorStop(0.8, 'rgba(180,230,255,0.28)');
    grad.addColorStop(1, 'rgba(160,220,255,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(half, half, half * 0.86, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Snowflake crystal
    ctx.save();
    ctx.translate(half, half);
    const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, half * 0.82);
    glow.addColorStop(0, 'rgba(255,255,255,0.95)');
    glow.addColorStop(0.45, 'rgba(255,255,255,0.35)');
    glow.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, half * 0.82, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = 'rgba(255,255,255,0.92)';
    ctx.lineWidth = 4.5;
    ctx.lineCap = 'round';
    for (let i = 0; i < 6; i++) {
      ctx.rotate(Math.PI / 3);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, -half * 0.72);
      ctx.moveTo(0, -half * 0.42);
      ctx.lineTo(10, -half * 0.56);
      ctx.moveTo(0, -half * 0.42);
      ctx.lineTo(-10, -half * 0.56);
      ctx.stroke();
    }
    ctx.restore();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  spriteTextureCache.set(kind, tex);
  return tex;
}

// Reusable procedural sculpted 3D leaf, petal, dandelion seed, and ice shard geometries
let cachedLeafGeo: THREE.BufferGeometry | null = null;
let cachedPetalGeo: THREE.BufferGeometry | null = null;
let cachedDandelionGeo: THREE.BufferGeometry | null = null;
let cachedIceShardGeo: THREE.BufferGeometry | null = null;

function getFallbackLeafGeometry(): THREE.BufferGeometry {
  if (cachedLeafGeo) return cachedLeafGeo;
  const shape = new THREE.Shape();
  shape.moveTo(0, -0.5);
  shape.quadraticCurveTo(0.36, -0.18, 0.3, 0.14);
  shape.quadraticCurveTo(0.18, 0.38, 0, 0.55);
  shape.quadraticCurveTo(-0.18, 0.38, -0.3, 0.14);
  shape.quadraticCurveTo(-0.36, -0.18, 0, -0.5);
  const geo = new THREE.ShapeGeometry(shape, 5);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const curl = Math.abs(x) * 0.18 - y * y * 0.12;
    pos.setZ(i, curl);
  }
  geo.computeVertexNormals();
  cachedLeafGeo = geo;
  return geo;
}

function getCherryBlossomPetalGeometry(): THREE.BufferGeometry {
  if (cachedPetalGeo) return cachedPetalGeo;
  const shape = new THREE.Shape();
  shape.moveTo(0, -0.34);
  shape.bezierCurveTo(0.32, -0.22, 0.38, 0.22, 0.16, 0.4);
  shape.lineTo(0, 0.28); // characteristic sakura tip notch
  shape.lineTo(-0.16, 0.4);
  shape.bezierCurveTo(-0.38, 0.22, -0.32, -0.22, 0, -0.34);
  const geo = new THREE.ShapeGeometry(shape, 5);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    pos.setZ(i, (x * x + y * y) * 0.26);
  }
  geo.computeVertexNormals();
  cachedPetalGeo = geo;
  return geo;
}

function getDandelionSeedGeometry(): THREE.BufferGeometry {
  if (cachedDandelionGeo) return cachedDandelionGeo;
  // Crossed delicate parachute tuft + slender downward seed stem
  const positions: number[] = [];
  const pushTri = (
    ax: number, ay: number, az: number,
    bx: number, by: number, bz: number,
    cx: number, cy: number, cz: number
  ) => {
    positions.push(ax, ay, az, bx, by, bz, cx, cy, cz);
  };
  // Stem
  pushTri(-0.025, -0.42, 0, 0.025, -0.42, 0, 0, 0.16, 0);
  pushTri(0, -0.42, -0.025, 0, -0.42, 0.025, 0, 0.16, 0);
  // Pappus filaments radiating upward like a parachute crown
  const spokes = 8;
  for (let i = 0; i < spokes; i++) {
    const a = (i / spokes) * Math.PI * 2;
    const tx = Math.cos(a) * 0.38;
    const tz = Math.sin(a) * 0.38;
    const px = -Math.sin(a) * 0.032;
    const pz = Math.cos(a) * 0.032;
    pushTri(0, 0.14, 0, tx - px, 0.36, tz - pz, tx + px, 0.36, tz + pz);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.computeVertexNormals();
  cachedDandelionGeo = geo;
  return geo;
}

function getIceCrystalShardGeometry(): THREE.BufferGeometry {
  if (cachedIceShardGeo) return cachedIceShardGeo;
  const geo = new THREE.OctahedronGeometry(0.45, 0);
  geo.scale(0.42, 1.15, 0.42);
  geo.computeVertexNormals();
  cachedIceShardGeo = geo;
  return geo;
}

function getCustomShapeGeometryForPreset(preset: FxEmitterPresetId): THREE.BufferGeometry {
  if (preset === 'cherryBlossoms') return getCherryBlossomPetalGeometry();
  if (preset === 'dandelionFluff') return getDandelionSeedGeometry();
  if (preset === 'iceShards') return getIceCrystalShardGeometry();
  return getFallbackLeafGeometry();
}

function isSharedCustomShapeGeo(geo: THREE.BufferGeometry): boolean {
  return (
    geo === cachedLeafGeo ||
    geo === cachedPetalGeo ||
    geo === cachedDandelionGeo ||
    geo === cachedIceShardGeo
  );
}

// Pre-allocated scratch math helpers (zero per-frame allocations)
const _dummy = new THREE.Object3D();
const _mat4 = new THREE.Matrix4();
const _quat = new THREE.Quaternion();
const _wingQuat = new THREE.Quaternion();
const _euler = new THREE.Euler();
const _vecA = new THREE.Vector3();
const _vecB = new THREE.Vector3();
const _vecC = new THREE.Vector3();
const _vecRight = new THREE.Vector3();
const _up = new THREE.Vector3(0, 1, 0);
const _fwd = new THREE.Vector3(0, 0, 1);
const _colStart = new THREE.Color();
const _colEnd = new THREE.Color();
const _colMix = new THREE.Color();
const _camPosLocal = new THREE.Vector3();
const _invRootMat = new THREE.Matrix4();
const _emitConeLocal = new THREE.Vector3();
const _emitConeWorld = new THREE.Vector3();
const _aimQuat = new THREE.Quaternion();
const _aimEuler = new THREE.Euler();

function spriteForPreset(preset: FxEmitterPresetId): SpriteKind {
  switch (preset) {
    case 'fire':
    case 'dragonFireBreath':
      return 'flame';
    case 'sparks':
    case 'combatSparks':
    case 'electricSpellCast':
    case 'plasmaRay':
    case 'swordTrail':
    case 'shootingStars':
      return 'spark';
    case 'magic':
    case 'magicSparkleDust':
    case 'starfield':
    case 'fireflies':
      return preset === 'fireflies' ? 'glow' : 'star';
    case 'waterSplash':
    case 'rain':
    case 'waterfall':
    case 'whirlpool':
    case 'waterSpellCast':
      return 'droplet';
    case 'snow':
      return 'snowflake';
    case 'coffeeSteam':
      return 'steam';
    case 'poisonBadSmellCloud':
      return 'fume';
    case 'clouds':
      return 'cloud';
    case 'iceSpellCast':
      return 'shard';
    case 'healGlowRing':
    case 'bloodMagicHit':
      return preset === 'healGlowRing' ? 'ring' : 'spark';
    case 'horseGallopDust':
    case 'walkingDust':
    case 'dust':
      return 'dust';
    case 'forestSpores':
      return 'glow';
    default:
      return 'puff';
  }
}

function isAdditivePreset(preset: FxEmitterPresetId): boolean {
  return (
    preset === 'fire' ||
    preset === 'dragonFireBreath' ||
    preset === 'sparks' ||
    preset === 'combatSparks' ||
    preset === 'magic' ||
    preset === 'magicSparkleDust' ||
    preset === 'electricSpellCast' ||
    preset === 'plasmaRay' ||
    preset === 'healGlowRing' ||
    preset === 'swordTrail' ||
    preset === 'bloodMagicHit' ||
    preset === 'iceSpellCast' ||
    preset === 'starfield' ||
    preset === 'shootingStars' ||
    preset === 'auroraWisps' ||
    preset === 'forestSpores'
  );
}

function stretchForPreset(preset: FxEmitterPresetId): number {
  switch (preset) {
    case 'shootingStars':
      return 1.15;
    case 'plasmaRay':
      return 0.85;
    case 'combatSparks':
    case 'electricSpellCast':
      return 0.72;
    case 'swordTrail':
      return 0.68;
    case 'rain':
      return 0.62;
    case 'sparks':
      return 0.55;
    case 'waterfall':
      return 0.42;
    default:
      return 0.0;
  }
}

interface BillboardMaterialHandle {
  material: MeshBasicNodeMaterial;
  emissiveBoostUniform: { value: number };
}

function createBillboardShaderMaterial(
  sprite: SpriteKind,
  additive: boolean,
  stretchFactor: number,
  emissiveBoost: number
): BillboardMaterialHandle {
  const spriteTex = getSpriteTexture(sprite);
  const uStretch = uniform(stretchFactor);
  const uEmissiveBoost = uniform(1 + Math.max(0, emissiveBoost) * 0.65);

  const vUv = varying(vec2());
  const vColor = varying(vec4());

  const mat = new MeshBasicNodeMaterial({
    transparent: true,
    depthWrite: false,
    blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
    side: THREE.DoubleSide,
    toneMapped: false,
    fog: false,
  });

  mat.vertexNode = Fn(() => {
    const aOffset = attribute('aOffset', 'vec3');
    const aScale = attribute('aScale', 'vec2');
    const aColor = attribute('aColor', 'vec4');
    const aRoll = attribute('aRoll', 'float');
    const aVel = attribute('aVel', 'vec3');

    vUv.assign(uv());
    vColor.assign(aColor);

    const clipOut = vec4(2.0, 2.0, 2.0, 1.0).toVar();
    const visibleCond = aColor.a.greaterThan(0.001).and(aScale.x.greaterThan(0.0001));

    If(visibleCond, () => {
      const mvCenter = modelViewMatrix.mul(vec4(aOffset, 1.0)).toVar();
      const localPos = positionGeometry.xy.mul(aScale);

      If(uStretch.greaterThan(0.01), () => {
        const mvVel = modelViewMatrix.mul(vec4(aVel, 0.0)).xyz;
        const speed2d = length(mvVel.xy);
        If(speed2d.greaterThan(0.05), () => {
          const dir = mvVel.xy.div(speed2d);
          const perp = vec2(dir.y.negate(), dir.x);
          const stretchLen = clamp(speed2d.mul(uStretch), 1.0, 6.5);
          const aligned = perp.mul(localPos.x).add(dir.mul(localPos.y.mul(stretchLen)));
          mvCenter.xy.addAssign(aligned);
        }).Else(() => {
          mvCenter.xy.addAssign(localPos);
        });
      }).Else(() => {
        const c = cos(aRoll);
        const s = sin(aRoll);
        mvCenter.xy.addAssign(
          vec2(localPos.x.mul(c).sub(localPos.y.mul(s)), localPos.x.mul(s).add(localPos.y.mul(c)))
        );
      });

      clipOut.assign(cameraProjectionMatrix.mul(mvCenter));
    });

    return clipOut;
  })();

  mat.colorNode = Fn(() => {
    const tex = texture(spriteTex, vUv);
    const alpha = tex.a.mul(vColor.a);
    alpha.lessThan(0.008).discard();
    const col = tex.rgb.mul(vColor.rgb).mul(uEmissiveBoost);
    return vec4(col, alpha);
  })();

  return { material: mat, emissiveBoostUniform: uEmissiveBoost };
}

function buildEditorBeacon(accentHex: string): THREE.Group {
  const marker = new THREE.Group();
  marker.name = 'FxEmitterBeacon';
  const color = new THREE.Color(accentHex);

  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(0.42, 0.032, 10, 28),
    new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0.78,
    })
  );
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.06;

  const core = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.24, 0),
    new THREE.MeshStandardMaterial({
      color,
      emissive: color,
      emissiveIntensity: 0.9,
      roughness: 0.25,
      metalness: 0.35,
      transparent: true,
      opacity: 0.88,
    })
  );
  core.position.y = 0.42;
  core.userData.floatSpin = true;

  // Hit cylinder so clicking anywhere on the beacon is easy in the 3D editor
  const hitProxy = new THREE.Mesh(
    new THREE.CylinderGeometry(0.55, 0.55, 1.0, 10),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  hitProxy.position.y = 0.5;

  marker.add(ring, core, hitProxy);
  return marker;
}

interface ClassicParticle {
  alive: boolean;
  age: number;
  life: number;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  roll: number;
  rollSpeed: number;
  seed: number;
  sizeMul: number;
}

interface LeafParticle {
  alive: boolean;
  age: number;
  life: number;
  x: number;
  y: number;
  z: number;
  rx: number;
  ry: number;
  rz: number;
  vrx: number;
  vry: number;
  vrz: number;
  scale: number;
  seed: number;
  colorMix: number;
}

interface CritterAgent {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  tx: number;
  ty: number;
  tz: number;
  phase: number;
  sizeMul: number;
  colorMix: number;
  glowPhase: number;
  // Bird & wing dynamics
  wingPhase: number;
  bankAngle: number;
  glideTimer: number;
  isGliding: boolean;
  birdState: 'flying' | 'descending' | 'landed' | 'takeoff';
  stateTimer: number;
  landCooldown: number;
  landX: number;
  landZ: number;
  orbitAngle: number;
  orbitAlt: number;
  headingYaw: number;
}

function getCategoryForPreset(
  preset: FxEmitterPresetId
): 'billboard' | 'customMesh' | 'lightning' | 'critter' | 'arcane' {
  if (isArcanePreset(preset)) return 'arcane';
  if (
    preset === 'fallingLeaves' ||
    preset === 'cherryBlossoms' ||
    preset === 'dandelionFluff' ||
    preset === 'iceShards'
  ) {
    return 'customMesh';
  }
  if (preset === 'lightning') return 'lightning';
  if (
    preset === 'bees' ||
    preset === 'beesHive' ||
    preset === 'beesChasing' ||
    preset === 'flies' ||
    preset === 'butterflies' ||
    preset === 'dragonflies' ||
    preset === 'moths' ||
    preset === 'fireflies' ||
    preset === 'birds'
  ) {
    return 'critter';
  }
  return 'billboard';
}

function mirrorGeometryX(src: THREE.BufferGeometry): THREE.BufferGeometry {
  const geo = src.clone();
  const pos = geo.getAttribute('position');
  for (let i = 0; i < pos.count; i++) {
    pos.setX(i, -pos.getX(i));
  }
  const idx = geo.getIndex();
  if (idx) {
    const arr = idx.array;
    for (let i = 0; i < arr.length; i += 3) {
      const tmp = arr[i + 1];
      (arr as Uint16Array | Uint32Array)[i + 1] = arr[i + 2];
      (arr as Uint16Array | Uint32Array)[i + 2] = tmp;
    }
    idx.needsUpdate = true;
  } else {
    for (let i = 0; i < pos.count; i += 3) {
      const x1 = pos.getX(i + 1);
      const y1 = pos.getY(i + 1);
      const z1 = pos.getZ(i + 1);
      pos.setXYZ(i + 1, pos.getX(i + 2), pos.getY(i + 2), pos.getZ(i + 2));
      pos.setXYZ(i + 2, x1, y1, z1);
    }
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

function buildSculptedBirdBodyGeometry(): THREE.BufferGeometry {
  // Organic SDF streamlined bird body facing +Z (beak at +Z, fanned tail at -Z)
  const white: [number, number, number] = [1, 1, 1];
  const prims: SdfPrimitive[] = [
    {
      kind: 'capsule',
      a: [0, 0.02, -0.32],
      b: [0, 0.05, 0.28],
      oval: [0.95, 1.02],
      startRadius: 0.1,
      midRadius: 0.185,
      endRadius: 0.135,
      curvature: 0.02,
      blendScale: 0.45,
      color: white,
      boneA: 0,
    },
    {
      kind: 'ellipsoid',
      a: [0, 0.09, 0.4],
      b: [0.125, 0.12, 0.14],
      startRadius: 0.12,
      midRadius: 0.12,
      endRadius: 0.12,
      curvature: 0,
      blendScale: 0.35,
      color: white,
      boneA: 0,
    },
    {
      kind: 'capsule',
      a: [0, 0.085, 0.48],
      b: [0, 0.075, 0.72],
      startRadius: 0.055,
      midRadius: 0.036,
      endRadius: 0.015,
      curvature: 0,
      blendScale: 0.2,
      color: white,
      boneA: 0,
    },
    {
      kind: 'capsule',
      a: [0, 0.02, -0.32],
      b: [-0.18, 0.05, -0.74],
      oval: [1.35, 0.32],
      startRadius: 0.07,
      midRadius: 0.08,
      endRadius: 0.032,
      curvature: 0,
      blendScale: 0.25,
      color: white,
      boneA: 0,
    },
    {
      kind: 'capsule',
      a: [0, 0.02, -0.32],
      b: [0.18, 0.05, -0.74],
      oval: [1.35, 0.32],
      startRadius: 0.07,
      midRadius: 0.08,
      endRadius: 0.032,
      curvature: 0,
      blendScale: 0.25,
      color: white,
      boneA: 0,
    },
  ];
  const geo = polygonizeSdfToGeometry(new SdfFieldEvaluator(prims, 0.055), 1, 22, false).geometry;
  geo.deleteAttribute('color');
  return geo;
}

function buildDragonflyBodyGeometry(): THREE.BufferGeometry {
  // Organic SDF dragonfly: compound-eye head (+Z) -> muscular thorax -> slender segmented abdomen (-Z)
  const headCol: [number, number, number] = [0.24, 0.3, 0.36];
  const thoraxCol: [number, number, number] = [0.88, 0.96, 1.0];
  const tailCol: [number, number, number] = [0.42, 0.56, 0.66];
  const prims: SdfPrimitive[] = [
    {
      kind: 'ellipsoid',
      a: [0, 0.015, 0.42],
      b: [0.09, 0.068, 0.075],
      startRadius: 0.075,
      midRadius: 0.075,
      endRadius: 0.075,
      curvature: 0,
      blendScale: 0.2,
      color: headCol,
      boneA: 0,
    },
    {
      kind: 'ellipsoid',
      a: [0, 0.02, 0.22],
      b: [0.096, 0.092, 0.135],
      startRadius: 0.095,
      midRadius: 0.095,
      endRadius: 0.095,
      curvature: 0,
      blendScale: 0.25,
      color: thoraxCol,
      boneA: 0,
    },
    {
      kind: 'capsule',
      a: [0, 0.005, 0.08],
      b: [0, -0.005, -0.88],
      startRadius: 0.052,
      midRadius: 0.032,
      endRadius: 0.022,
      curvature: 0,
      blendScale: 0.2,
      color: tailCol,
      boneA: 0,
    },
  ];
  return polygonizeSdfToGeometry(new SdfFieldEvaluator(prims, 0.04), 1, 24, false).geometry;
}

function buildButterflyBodyGeometry(): THREE.BufferGeometry {
  // Organic SDF velvety butterfly body + delicate clubbed antennae
  const darkVelvet: [number, number, number] = [0.24, 0.22, 0.26];
  const thoraxCol: [number, number, number] = [0.3, 0.27, 0.32];
  const prims: SdfPrimitive[] = [
    {
      kind: 'ellipsoid',
      a: [0, 0.02, 0.24],
      b: [0.046, 0.044, 0.05],
      startRadius: 0.045,
      midRadius: 0.045,
      endRadius: 0.045,
      curvature: 0,
      blendScale: 0.16,
      color: darkVelvet,
      boneA: 0,
    },
    {
      kind: 'ellipsoid',
      a: [0, 0.01, 0.08],
      b: [0.058, 0.056, 0.105],
      startRadius: 0.058,
      midRadius: 0.058,
      endRadius: 0.058,
      curvature: 0,
      blendScale: 0.2,
      color: thoraxCol,
      boneA: 0,
    },
    {
      kind: 'capsule',
      a: [0, 0.0, -0.02],
      b: [0, -0.01, -0.36],
      startRadius: 0.042,
      midRadius: 0.046,
      endRadius: 0.022,
      curvature: 0,
      blendScale: 0.18,
      color: darkVelvet,
      boneA: 0,
    },
  ];
  for (const side of [-1, 1] as const) {
    prims.push({
      kind: 'capsule',
      a: [side * 0.02, 0.045, 0.26],
      b: [side * 0.16, 0.2, 0.5],
      startRadius: 0.014,
      midRadius: 0.012,
      endRadius: 0.02,
      curvature: 0.04,
      blendScale: 0.1,
      color: darkVelvet,
      boneA: 0,
    });
  }
  return polygonizeSdfToGeometry(new SdfFieldEvaluator(prims, 0.035), 1, 22, false).geometry;
}

function buildFireflyBodyGeometry(): THREE.BufferGeometry {
  // Organic SDF firefly beetle: hooded pronotum -> elytra -> luminous golden-lime abdomen tip
  const darkHead: [number, number, number] = [0.24, 0.24, 0.28];
  const shellCol: [number, number, number] = [0.34, 0.28, 0.26];
  const lanternCol: [number, number, number] = [0.95, 1.0, 0.65];
  const prims: SdfPrimitive[] = [
    {
      kind: 'ellipsoid',
      a: [0, 0.012, 0.16],
      b: [0.068, 0.052, 0.085],
      startRadius: 0.06,
      midRadius: 0.06,
      endRadius: 0.06,
      curvature: 0,
      blendScale: 0.18,
      color: darkHead,
      boneA: 0,
    },
    {
      kind: 'capsule',
      a: [0, 0.01, 0.08],
      b: [0, 0.005, -0.14],
      oval: [1.1, 0.85],
      startRadius: 0.066,
      midRadius: 0.062,
      endRadius: 0.052,
      curvature: 0,
      blendScale: 0.18,
      color: shellCol,
      boneA: 0,
    },
    {
      kind: 'capsule',
      a: [0, 0.0, -0.14],
      b: [0, -0.006, -0.29],
      startRadius: 0.052,
      midRadius: 0.044,
      endRadius: 0.026,
      curvature: 0,
      blendScale: 0.14,
      color: lanternCol,
      boneA: 0,
    },
  ];
  return polygonizeSdfToGeometry(new SdfFieldEvaluator(prims, 0.032), 1, 22, false).geometry;
}

function buildBeeBodyGeometry(): THREE.BufferGeometry {
  // Organic SDF plump honeybee / hoverfly: compact head (+Z) -> fuzzy thorax -> striped rounded abdomen (-Z)
  const headCol: [number, number, number] = [0.16, 0.14, 0.14];
  const thoraxCol: [number, number, number] = [0.92, 0.68, 0.12];
  const bandCol: [number, number, number] = [0.18, 0.14, 0.12];
  const prims: SdfPrimitive[] = [
    {
      kind: 'ellipsoid',
      a: [0, 0.015, 0.16],
      b: [0.078, 0.068, 0.065],
      startRadius: 0.07,
      midRadius: 0.07,
      endRadius: 0.07,
      curvature: 0,
      blendScale: 0.2,
      color: headCol,
      boneA: 0,
    },
    {
      kind: 'ellipsoid',
      a: [0, 0.02, 0.03],
      b: [0.105, 0.095, 0.095],
      startRadius: 0.095,
      midRadius: 0.095,
      endRadius: 0.095,
      curvature: 0,
      blendScale: 0.25,
      color: thoraxCol,
      boneA: 0,
    },
    {
      kind: 'capsule',
      a: [0, 0.0, -0.07],
      b: [0, -0.015, -0.28],
      oval: [1.05, 0.96],
      startRadius: 0.1,
      midRadius: 0.115,
      endRadius: 0.032,
      curvature: -0.02,
      blendScale: 0.22,
      color: bandCol,
      boneA: 0,
    },
  ];
  return polygonizeSdfToGeometry(new SdfFieldEvaluator(prims, 0.034), 1, 20, false).geometry;
}

function buildButterflyRightWingGeometry(): THREE.BufferGeometry {
  // Two-lobed butterfly forewing (+Z) + scalloped hindwing (-Z) extending along +X, vertex-colored veins/margins
  const ws = new THREE.Shape();
  ws.moveTo(0, 0.16);
  ws.bezierCurveTo(0.22, 0.56, 0.76, 0.78, 1.08, 0.56); // graceful curved forewing costa -> apex
  ws.bezierCurveTo(1.2, 0.36, 1.0, 0.12, 0.66, -0.02); // outer forewing margin -> cleft
  ws.bezierCurveTo(0.92, -0.14, 0.94, -0.44, 0.68, -0.62); // rounded hindwing sweep
  ws.bezierCurveTo(0.46, -0.74, 0.24, -0.58, 0.08, -0.34); // inner margin -> scalloped tail notch
  ws.quadraticCurveTo(0.02, -0.2, 0, -0.14);
  ws.closePath();

  const geo = new THREE.ShapeGeometry(ws, 7);
  geo.rotateX(Math.PI / 2); // XY (+Y forward) -> XZ (-Y becomes +Z? Wait: rotateX(+PI/2) maps +Y -> +Z!)
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const cols = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    // Natural delicate membrane camber (arch gently upwards mid-span, slight downward feather at tip)
    const spanT = Math.min(1, Math.max(0, x / 1.15));
    const camber = Math.sin(spanT * Math.PI) * 0.065 + (z < -0.3 ? -0.03 : 0);
    pos.setY(i, camber);

    // Painterly wing venation & dark margin border multiplied seamlessly with instanceColor
    const radial = Math.hypot(x * 0.85, z);
    const isOuterMargin = radial > 0.86 || spanT > 0.84;
    const vein = Math.pow(Math.max(0, Math.sin((z / Math.max(0.18, x + 0.15)) * 12.0)), 6) * 0.24;
    const shade = isOuterMargin ? 0.32 : Math.max(0.45, 1.06 - spanT * 0.22 - vein);
    cols[i * 3] = shade;
    cols[i * 3 + 1] = shade;
    cols[i * 3 + 2] = Math.min(1, shade * (isOuterMargin ? 1.05 : 0.98));
  }
  geo.setAttribute('color', new THREE.BufferAttribute(cols, 3));
  geo.computeVertexNormals();
  return geo;
}

function buildDragonflyRightWingGeometry(): THREE.BufferGeometry {
  // Paired Forewing + Hindwing slender iridescent dragonfly wings extending cleanly along +X
  const fore = new THREE.Shape();
  fore.moveTo(0, 0.15);
  fore.bezierCurveTo(0.36, 0.25, 0.86, 0.26, 1.18, 0.17);
  fore.bezierCurveTo(1.24, 0.13, 1.15, 0.05, 0.78, 0.03);
  fore.bezierCurveTo(0.42, 0.01, 0.16, 0.06, 0, 0.09);
  fore.closePath();

  const hind = new THREE.Shape();
  hind.moveTo(0, 0.04);
  hind.bezierCurveTo(0.32, 0.06, 0.8, -0.02, 1.08, -0.08);
  hind.bezierCurveTo(1.13, -0.14, 0.92, -0.25, 0.56, -0.22);
  hind.bezierCurveTo(0.24, -0.19, 0.08, -0.08, 0, -0.03);
  hind.closePath();

  const foreGeo = new THREE.ShapeGeometry(fore, 5);
  foreGeo.rotateX(Math.PI / 2);
  const hindGeo = new THREE.ShapeGeometry(hind, 5);
  hindGeo.rotateX(Math.PI / 2);

  // Merge non-indexed fore & hind wings with slight dihedral angle & delicate iridescent/stigma vertex color
  const g1 = foreGeo.index ? foreGeo.toNonIndexed() : foreGeo;
  const g2 = hindGeo.index ? hindGeo.toNonIndexed() : hindGeo;
  foreGeo.dispose();
  hindGeo.dispose();

  const p1 = g1.attributes.position as THREE.BufferAttribute;
  const p2 = g2.attributes.position as THREE.BufferAttribute;
  const totalV = p1.count + p2.count;
  const posArr = new Float32Array(totalV * 3);
  const colArr = new Float32Array(totalV * 3);

  const writeWing = (src: THREE.BufferAttribute, offset: number, yLift: number, tiltZ: number) => {
    for (let i = 0; i < src.count; i++) {
      const x = src.getX(i);
      const z = src.getZ(i);
      const spanT = Math.min(1, x / 1.2);
      const y = yLift + x * tiltZ + Math.sin(spanT * Math.PI) * 0.025;
      const vi = offset + i;
      posArr[vi * 3] = x;
      posArr[vi * 3 + 1] = y;
      posArr[vi * 3 + 2] = z;

      // Subtle dark pterostigma cell near outer leading edge, luminous iridescent sheen inland
      const isPtero = x > 0.86 && x < 1.06 && z > 0.09;
      const sheen = isPtero ? 0.36 : 0.88 + spanT * 0.16;
      colArr[vi * 3] = sheen * (isPtero ? 0.9 : 0.94);
      colArr[vi * 3 + 1] = sheen;
      colArr[vi * 3 + 2] = sheen * 1.06;
    }
  };

  writeWing(p1, 0, 0.02, 0.045);
  writeWing(p2, p1.count, -0.01, -0.03);
  g1.dispose();
  g2.dispose();

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(posArr, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(colArr, 3));
  geo.computeVertexNormals();
  return geo;
}

export class FxEmitterRuntime {
  public readonly group: THREE.Group;
  private readonly fxRoot: THREE.Group;
  private readonly beacon: THREE.Group | null;
  private config: FxEmitterConfig;
  private readonly isEditor: boolean;
  private elapsed = 0;
  private spawnAccum = 0;
  private burstTimer = 0;
  private paused = false;

  // Pool A: Instanced billboard shader particles (Classic, Splash, Rain, Snow, Fog)
  private billboardMesh: THREE.Mesh | null = null;
  private billboardMat: MeshBasicNodeMaterial | null = null;
  private billboardEmissiveUniform: { value: number } | null = null;
  private aOffset: THREE.InstancedBufferAttribute | null = null;
  private aScale: THREE.InstancedBufferAttribute | null = null;
  private aColor: THREE.InstancedBufferAttribute | null = null;
  private aRoll: THREE.InstancedBufferAttribute | null = null;
  private aVel: THREE.InstancedBufferAttribute | null = null;
  private particles: ClassicParticle[] = [];

  // Pool B: Instanced 3D Custom-Object particles (Falling Leaves)
  private leafMesh: THREE.InstancedMesh | null = null;
  private leafCustomMatCloned = false;
  private leafParticles: LeafParticle[] = [];
  private loadedCustomAssetId: string | undefined = undefined;

  // Pool C: Dynamic jagged lightning ribbons
  private lightningCore: THREE.Mesh | null = null;
  private lightningGlow: THREE.Mesh | null = null;
  private lightningCorePos: Float32Array | null = null;
  private lightningGlowPos: Float32Array | null = null;
  private lightningLight: THREE.PointLight | null = null;
  private lightningFlickerTimer = 0;
  private lightningFlashIntensity = 1;
  private lightningSegments: [number, number, number, number, number, number, number][] = [];

  // Pool D: Living Critter Swarms & Birds (body + mirrored left/right flapping wings + optional glow)
  private critterBodyMesh: THREE.InstancedMesh | null = null;
  private critterLeftWingMesh: THREE.InstancedMesh | null = null;
  private critterRightWingMesh: THREE.InstancedMesh | null = null;
  private critterGlowMesh: THREE.Mesh | null = null;
  private critterGlowOffset: THREE.InstancedBufferAttribute | null = null;
  private critterGlowScale: THREE.InstancedBufferAttribute | null = null;
  private critterGlowColor: THREE.InstancedBufferAttribute | null = null;
  private critters: CritterAgent[] = [];
  private flockDirProgress = 0;

  // Pool E: Procedural TSL Arcane, Portal & Spell Ability VFX
  private arcaneController: ArcaneVfxController | null = null;

  private activeMode: 'billboard' | 'customMesh' | 'lightning' | 'critter' | 'arcane' = 'billboard';
  private activeCap = 0;

  constructor(config: FxEmitterConfig, entityId: string, isEditor: boolean) {
    this.config = { ...config, targetOffset: [...config.targetOffset] as [number, number, number] };
    this.isEditor = isEditor;
    this.group = new THREE.Group();
    this.group.userData.entityId = entityId;
    this.group.userData.isFxEmitter = true;

    this.fxRoot = new THREE.Group();
    this.fxRoot.position.set(
      config.offsetX ?? 0,
      config.elevationY ?? 0.3,
      config.offsetZ ?? 0
    );
    this.group.add(this.fxRoot);

    if (isEditor) {
      const meta = getFxPresetMeta(config.preset);
      this.beacon = buildEditorBeacon(meta.accentHex);
      this.group.add(this.beacon);
    } else {
      this.beacon = null;
    }

    this.rebuildPools();
  }

  public getConfig(): Readonly<FxEmitterConfig> {
    return this.config;
  }

  public setPaused(p: boolean): void {
    this.paused = p;
  }

  public resetTimeline(): void {
    this.elapsed = 0;
    this.spawnAccum = 0;
    this.burstTimer = 0;
  }

  public isWithinEmissionWindow(): boolean {
    const delay = Math.max(0, this.config.startDelay ?? 0);
    if (this.elapsed < delay) return false;
    const activeDur = Math.max(0, this.config.emitDuration ?? 0);
    if (activeDur <= 0.001) return true;
    const pause = Math.max(0, this.config.cyclePause ?? 0);
    const activeTime = this.elapsed - delay;
    if (pause <= 0.001) {
      return activeTime <= activeDur;
    }
    const cycleLen = activeDur + pause;
    return (activeTime % cycleLen) <= activeDur;
  }

  public updateConfig(next: FxEmitterConfig): void {
    const prev = this.config;
    const prevMode = getCategoryForPreset(prev.preset);
    const nextMode = getCategoryForPreset(next.preset);
    const capChanged = Math.max(4, Math.round(prev.maxParticles)) !== Math.max(4, Math.round(next.maxParticles));
    const critterCountChanged =
      nextMode === 'critter' &&
      Math.max(1, Math.round(prev.critterCount)) !== Math.max(1, Math.round(next.critterCount));
    const presetChanged = prev.preset !== next.preset;
    const customMeshChanged = prev.customMeshAssetId !== next.customMeshAssetId;
    const glowChanged = prev.glowEnabled !== next.glowEnabled;
    const colorChanged = prev.startColor !== next.startColor || prev.endColor !== next.endColor;

    const arcaneGeomChanged =
      nextMode === 'arcane' &&
      (Math.abs((prev.areaRadius || 2) - (next.areaRadius || 2)) > 0.01 ||
        Math.abs((prev.areaHeight || 3) - (next.areaHeight || 3)) > 0.01);

    this.config = { ...next, targetOffset: [...next.targetOffset] as [number, number, number] };
    this.fxRoot.position.set(
      next.offsetX ?? 0,
      next.elevationY ?? 0,
      next.offsetZ ?? 0
    );

    if (
      prevMode !== nextMode ||
      capChanged ||
      critterCountChanged ||
      presetChanged ||
      customMeshChanged ||
      arcaneGeomChanged ||
      (nextMode === 'critter' && (glowChanged || colorChanged))
    ) {
      this.rebuildPools();
      return;
    }

    // Live uniform updates without rebuilding pools
    if (this.arcaneController) {
      this.arcaneController.syncUniformsFromConfig(next);
    }
    if (this.billboardEmissiveUniform) {
      this.billboardEmissiveUniform.value = 1 + Math.max(0, next.emissiveIntensity) * 0.65;
    }
    if (this.lightningGlow) {
      const mat = this.lightningGlow.material as THREE.MeshBasicMaterial;
      mat.color.set(next.startColor);
    }
    if (this.lightningLight) {
      this.lightningLight.color.set(next.startColor);
    }
  }

  public triggerBurst(): void {
    const cfg = this.config;
    if (this.activeMode === 'lightning') {
      this.regenerateLightningBolt();
      this.lightningFlashIntensity = 1.4;
      this.lightningFlickerTimer = 0;
      return;
    }
    if (this.activeMode === 'billboard') {
      const count =
        cfg.preset === 'waterSplash'
          ? Math.min(this.activeCap, Math.max(6, Math.round(cfg.burstCount)))
          : Math.min(this.activeCap, Math.max(10, Math.round(this.activeCap * 0.45)));
      for (let i = 0; i < count; i++) {
        this.spawnClassicParticle(true);
      }
      return;
    }
    if (this.activeMode === 'customMesh') {
      const count = Math.min(this.activeCap, 16);
      for (let i = 0; i < count; i++) {
        this.spawnLeafParticle(true);
      }
      return;
    }
    if (this.activeMode === 'arcane') {
      this.arcaneController?.triggerBurst();
      return;
    }
    if (this.activeMode === 'critter') {
      // Excite swarm outward briefly on burst
      for (let i = 0; i < this.critters.length; i++) {
        const a = this.critters[i];
        a.vx += (Math.random() - 0.5) * cfg.moveSpeed * 2.4;
        a.vy += Math.random() * cfg.moveSpeed * 1.4;
        a.vz += (Math.random() - 0.5) * cfg.moveSpeed * 2.4;
      }
    }
  }

  private clearPools(): void {
    if (this.arcaneController) {
      this.arcaneController.dispose();
      this.arcaneController = null;
    }

    while (this.fxRoot.children.length > 0) {
      const ch = this.fxRoot.children[0];
      this.fxRoot.remove(ch);
      ch.traverse((obj) => {
        const mesh = obj as THREE.Mesh;
        if (mesh.geometry && !isSharedCustomShapeGeo(mesh.geometry)) {
          mesh.geometry.dispose();
        }
        if (mesh.material) {
          if (Array.isArray(mesh.material)) {
            mesh.material.forEach((m) => m.dispose());
          } else {
            mesh.material.dispose();
          }
        }
      });
    }
    this.billboardMesh = null;
    this.billboardMat = null;
    this.aOffset = null;
    this.aScale = null;
    this.aColor = null;
    this.aRoll = null;
    this.aVel = null;
    this.particles = [];

    this.leafMesh = null;
    this.leafParticles = [];
    this.leafCustomMatCloned = false;

    this.lightningCore = null;
    this.lightningGlow = null;
    this.lightningCorePos = null;
    this.lightningGlowPos = null;
    this.lightningLight = null;
    this.lightningSegments = [];

    this.critterBodyMesh = null;
    this.critterLeftWingMesh = null;
    this.critterRightWingMesh = null;
    this.critterGlowMesh = null;
    this.critterGlowOffset = null;
    this.critterGlowScale = null;
    this.critterGlowColor = null;
    this.critters = [];
  }

  private rebuildPools(): void {
    this.clearPools();
    const cfg = this.config;
    const mode = getCategoryForPreset(cfg.preset);
    this.activeMode = mode;
    this.activeCap = Math.max(4, Math.min(260, Math.round(cfg.maxParticles || 64)));
    this.spawnAccum = 0;
    this.burstTimer = 0;

    if (mode === 'billboard') {
      this.initBillboardPool();
    } else if (mode === 'customMesh') {
      this.initCustomMeshPool();
    } else if (mode === 'lightning') {
      this.initLightningPool();
    } else if (mode === 'arcane') {
      this.arcaneController = new ArcaneVfxController(cfg);
      this.fxRoot.add(this.arcaneController.root);
    } else {
      this.initCritterPool();
    }
  }

  private initBillboardPool(): void {
    const cfg = this.config;
    const cap = this.activeCap;
    const baseQuad = new THREE.PlaneGeometry(1, 1);
    const geo = new THREE.InstancedBufferGeometry();
    geo.index = baseQuad.index;
    geo.attributes.position = baseQuad.attributes.position;
    geo.attributes.uv = baseQuad.attributes.uv;
    baseQuad.dispose();
    geo.instanceCount = cap;

    const offsets = new Float32Array(cap * 3);
    const scales = new Float32Array(cap * 2);
    const colors = new Float32Array(cap * 4);
    const rolls = new Float32Array(cap);
    const vels = new Float32Array(cap * 3);

    this.aOffset = new THREE.InstancedBufferAttribute(offsets, 3);
    this.aScale = new THREE.InstancedBufferAttribute(scales, 2);
    this.aColor = new THREE.InstancedBufferAttribute(colors, 4);
    this.aRoll = new THREE.InstancedBufferAttribute(rolls, 1);
    this.aVel = new THREE.InstancedBufferAttribute(vels, 3);

    geo.setAttribute('aOffset', this.aOffset);
    geo.setAttribute('aScale', this.aScale);
    geo.setAttribute('aColor', this.aColor);
    geo.setAttribute('aRoll', this.aRoll);
    geo.setAttribute('aVel', this.aVel);

    const stretch = stretchForPreset(cfg.preset);
    const handle = createBillboardShaderMaterial(
      spriteForPreset(cfg.preset),
      isAdditivePreset(cfg.preset),
      stretch,
      cfg.emissiveIntensity
    );
    this.billboardMat = handle.material;
    this.billboardEmissiveUniform = handle.emissiveBoostUniform;

    const mesh = new THREE.Mesh(geo, handle.material);
    mesh.frustumCulled = false;
    mesh.renderOrder = cfg.preset === 'fog' || cfg.preset === 'clouds' ? 4 : 8;
    this.billboardMesh = mesh;
    this.fxRoot.add(mesh);

    this.particles = [];
    for (let i = 0; i < cap; i++) {
      this.particles.push({
        alive: false,
        age: 0,
        life: 1,
        x: 0,
        y: 0,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        roll: 0,
        rollSpeed: 0,
        seed: Math.random() * 100,
        sizeMul: 0.75 + Math.random() * 0.5,
      });
    }

    // Pre-warm weather volumes (rain, snow, fog, clouds, starfield) & splash so they appear right away
    if (
      cfg.preset === 'rain' ||
      cfg.preset === 'snow' ||
      cfg.preset === 'fog' ||
      cfg.preset === 'clouds' ||
      cfg.preset === 'starfield'
    ) {
      const targetCount = Math.min(cap, Math.max(4, Math.round(cfg.density)));
      for (let i = 0; i < targetCount; i++) {
        this.spawnWeatherParticle(this.particles[i], true);
      }
    } else if (cfg.preset === 'waterSplash' || cfg.preset === 'bloodMagicHit') {
      const count = Math.min(cap, Math.max(8, Math.round(cfg.burstCount)));
      for (let i = 0; i < count; i++) {
        this.spawnClassicParticle(true);
      }
    } else if ((cfg.startDelay ?? 0) <= 0.01) {
      // Pre-seed a few classic particles mid-life so editor shows FX immediately
      const prewarm = Math.min(cap, Math.max(6, Math.round(cfg.spawnRate * cfg.lifetime * 0.4)));
      for (let i = 0; i < prewarm; i++) {
        const p = this.spawnClassicParticle(false);
        if (p) {
          const frac = Math.random() * 0.75;
          p.age = p.life * frac;
          p.x += p.vx * p.age;
          p.y += p.vy * p.age + 0.5 * cfg.gravity * p.age * p.age;
          p.z += p.vz * p.age;
        }
      }
    }
  }

  private initCustomMeshPool(): void {
    const cfg = this.config;
    const cap = this.activeCap;
    this.loadedCustomAssetId = cfg.customMeshAssetId;

    let meshGeo: THREE.BufferGeometry = getCustomShapeGeometryForPreset(cfg.preset);
    const isIceShard = cfg.preset === 'iceShards';
    let meshMat: THREE.Material = new THREE.MeshStandardMaterial({
      color: '#FFFFFF',
      roughness: isIceShard ? 0.15 : 0.68,
      metalness: isIceShard ? 0.25 : 0.05,
      emissive: isIceShard ? '#0EA5E9' : '#000000',
      emissiveIntensity: isIceShard ? 0.45 : 0,
      transparent: isIceShard,
      opacity: isIceShard ? 0.88 : 1.0,
      side: THREE.DoubleSide,
    });
    let useInstanceColors = true;

    if (cfg.customMeshAssetId) {
      const cached = getCachedAssetSync(cfg.customMeshAssetId);
      if (cached) {
        let firstMesh: THREE.Mesh | null = null;
        cached.scene.traverse((obj) => {
          if (!firstMesh && (obj as THREE.Mesh).isMesh) {
            firstMesh = obj as THREE.Mesh;
          }
        });
        if (firstMesh) {
          const fm = firstMesh as THREE.Mesh;
          const clonedGeo = fm.geometry.clone();
          clonedGeo.computeBoundingBox();
          const bb = clonedGeo.boundingBox;
          if (bb) {
            const sz = new THREE.Vector3();
            const cen = new THREE.Vector3();
            bb.getSize(sz);
            bb.getCenter(cen);
            const maxDim = Math.max(sz.x, sz.y, sz.z, 0.001);
            clonedGeo.translate(-cen.x, -cen.y, -cen.z);
            clonedGeo.scale(1 / maxDim, 1 / maxDim, 1 / maxDim);
          }
          meshGeo = clonedGeo;
          const srcMat = Array.isArray(fm.material) ? fm.material[0] : fm.material;
          if (srcMat) {
            meshMat = srcMat.clone();
            this.leafCustomMatCloned = true;
            useInstanceColors = false;
          }
        }
      } else {
        void loadCustomAssetToCache(cfg.customMeshAssetId, 'prop');
      }
    }

    const inst = new THREE.InstancedMesh(meshGeo, meshMat, cap);
    inst.frustumCulled = false;
    inst.castShadow = false;
    inst.receiveShadow = false;

    _colStart.set(cfg.startColor);
    _colEnd.set(cfg.endColor);

    this.leafParticles = [];
    for (let i = 0; i < cap; i++) {
      this.leafParticles.push({
        alive: false,
        age: 0,
        life: cfg.lifetime,
        x: 0,
        y: 0,
        z: 0,
        rx: 0,
        ry: 0,
        rz: 0,
        vrx: 0,
        vry: 0,
        vrz: 0,
        scale: 1,
        seed: Math.random() * 100,
        colorMix: Math.random(),
      });
      _mat4.makeScale(0, 0, 0);
      inst.setMatrixAt(i, _mat4);
      if (useInstanceColors) {
        _colMix.copy(_colStart).lerp(_colEnd, Math.random());
        inst.setColorAt(i, _colMix);
      }
    }
    inst.instanceMatrix.needsUpdate = true;
    if (inst.instanceColor) inst.instanceColor.needsUpdate = true;

    this.leafMesh = inst;
    this.fxRoot.add(inst);

    // Pre-seed leaves across the drop volume
    const prewarm = Math.min(cap, Math.max(6, Math.round(cfg.spawnRate * cfg.lifetime * 0.45)));
    for (let i = 0; i < prewarm; i++) {
      const lp = this.spawnLeafParticle(false);
      if (lp) {
        lp.age = lp.life * Math.random() * 0.8;
        lp.y -= cfg.fallSpeed * lp.age;
      }
    }
  }

  private initLightningPool(): void {
    const cfg = this.config;
    const maxSegs = 96; // main bolt segments + forked branches
    const vertsPerSeg = 6; // 2 triangles per ribbon segment

    const corePos = new Float32Array(maxSegs * vertsPerSeg * 3);
    const glowPos = new Float32Array(maxSegs * vertsPerSeg * 3);
    this.lightningCorePos = corePos;
    this.lightningGlowPos = glowPos;

    const coreGeo = new THREE.BufferGeometry();
    coreGeo.setAttribute('position', new THREE.BufferAttribute(corePos, 3));
    const coreMat = new THREE.MeshBasicMaterial({
      color: '#FFFFFF',
      transparent: true,
      opacity: 0.98,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const coreMesh = new THREE.Mesh(coreGeo, coreMat);
    coreMesh.frustumCulled = false;
    coreMesh.renderOrder = 11;

    const glowGeo = new THREE.BufferGeometry();
    glowGeo.setAttribute('position', new THREE.BufferAttribute(glowPos, 3));
    const glowMat = new THREE.MeshBasicMaterial({
      color: cfg.startColor,
      transparent: true,
      opacity: 0.48,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const glowMesh = new THREE.Mesh(glowGeo, glowMat);
    glowMesh.frustumCulled = false;
    glowMesh.renderOrder = 10;

    const light = new THREE.PointLight(cfg.startColor, 0, 12, 1.8);
    light.position.set(0, 1.4, 0);

    this.lightningCore = coreMesh;
    this.lightningGlow = glowMesh;
    this.lightningLight = light;
    this.fxRoot.add(glowMesh, coreMesh, light);

    this.regenerateLightningBolt();
  }

  private initCritterPool(): void {
    const cfg = this.config;
    const cap = Math.min(this.activeCap, Math.max(1, Math.round(cfg.critterCount)));
    const preset = cfg.preset;
    const isBird = preset === 'birds';
    const isDragonfly = preset === 'dragonflies';
    const isFirefly = preset === 'fireflies';
    const isBeeOrFly = preset === 'bees' || preset === 'beesHive' || preset === 'beesChasing' || preset === 'flies';
    const isBroadWing = preset === 'butterflies' || preset === 'moths';
    const hasVertexColorBody = isDragonfly || isBroadWing || isFirefly || isBeeOrFly;
    const hasVertexColorWing = isDragonfly || isBroadWing;

    // Body geometry (faces +Z)
    const bodyGeo = isBird
      ? buildSculptedBirdBodyGeometry()
      : isDragonfly
      ? buildDragonflyBodyGeometry()
      : isBeeOrFly
      ? buildBeeBodyGeometry()
      : isBroadWing
      ? buildButterflyBodyGeometry()
      : isFirefly
      ? buildFireflyBodyGeometry()
      : buildButterflyBodyGeometry();

    const bodyMat = new THREE.MeshStandardMaterial({
      color: '#FFFFFF',
      vertexColors: hasVertexColorBody,
      emissive: cfg.glowEnabled ? cfg.startColor : '#000000',
      emissiveIntensity: cfg.glowEnabled ? (isFirefly ? 0.5 : Math.max(0.8, cfg.emissiveIntensity)) : 0,
      roughness: isBroadWing ? 0.98 : isDragonfly ? 0.28 : isBird ? 0.62 : 0.58,
      metalness: isBroadWing ? 0.0 : isDragonfly ? 0.42 : 0.06,
      envMapIntensity: isBroadWing ? 0.0 : 1.0,
      side: isBird || isBroadWing ? THREE.DoubleSide : THREE.FrontSide,
    });
    const bodyMesh = new THREE.InstancedMesh(bodyGeo, bodyMat, cap);
    bodyMesh.frustumCulled = false;

    // Right wing geometry (extends outward along +X, leading edge toward +Z, hinges cleanly along x = 0)
    let rightWingGeo: THREE.BufferGeometry;
    if (isBird) {
      // Swept feathered avian wing
      const ws = new THREE.Shape();
      ws.moveTo(0, 0.24);
      ws.quadraticCurveTo(0.52, 0.34, 1.15, 0.06);
      ws.quadraticCurveTo(1.55, -0.14, 1.75, -0.34);
      ws.quadraticCurveTo(1.22, -0.36, 0.82, -0.26);
      ws.quadraticCurveTo(0.42, -0.22, 0, -0.24);
      ws.closePath();
      rightWingGeo = new THREE.ShapeGeometry(ws, 5);
      rightWingGeo.rotateX(Math.PI / 2);
    } else if (isDragonfly) {
      rightWingGeo = buildDragonflyRightWingGeometry();
    } else if (isBroadWing) {
      rightWingGeo = buildButterflyRightWingGeometry();
    } else {
      // Delicate gossamer hindwing for fireflies / bees / flies
      const ws = new THREE.Shape();
      ws.moveTo(0, 0.04);
      ws.quadraticCurveTo(0.28, 0.16, 0.56, 0.03);
      ws.quadraticCurveTo(0.36, -0.12, 0, -0.04);
      ws.closePath();
      rightWingGeo = new THREE.ShapeGeometry(ws, 3);
      rightWingGeo.rotateX(Math.PI / 2);
    }

    // True mirrored left wing geometry (extends along -X, leading edge STILL toward +Z!)
    const leftWingGeo = mirrorGeometryX(rightWingGeo);

    const wingMatL = new THREE.MeshStandardMaterial({
      color: '#FFFFFF',
      vertexColors: hasVertexColorWing,
      emissive: cfg.glowEnabled && !isFirefly ? cfg.endColor : isDragonfly ? cfg.endColor : '#000000',
      emissiveIntensity: cfg.glowEnabled && !isFirefly ? 0.45 : isDragonfly ? 0.14 : 0,
      roughness: isBroadWing ? 0.99 : isDragonfly ? 0.16 : isBird ? 0.65 : 0.55,
      metalness: isBroadWing ? 0.0 : isDragonfly ? 0.32 : 0.02,
      envMapIntensity: isBroadWing ? 0.0 : 1.0,
      transparent: !isBird,
      opacity: isBroadWing ? 0.95 : isBird ? 0.96 : isDragonfly ? 0.62 : isFirefly ? 0.18 : 0.54,
      side: THREE.DoubleSide,
      depthWrite: isBroadWing || isBird,
    });
    const wingMatR = wingMatL.clone();

    const leftWingMesh = new THREE.InstancedMesh(leftWingGeo, wingMatL, cap);
    const rightWingMesh = new THREE.InstancedMesh(rightWingGeo, wingMatR, cap);
    leftWingMesh.frustumCulled = false;
    rightWingMesh.frustumCulled = false;

    _colStart.set(cfg.startColor);
    _colEnd.set(cfg.endColor);

    this.flockDirProgress = 0;
    this.critters = [];
    const headingRad = THREE.MathUtils.degToRad(cfg.flightHeading ?? 40);
    const dirX = Math.cos(headingRad);
    const dirZ = Math.sin(headingRad);
    const rightX = -dirZ;
    const rightZ = dirX;

    for (let i = 0; i < cap; i++) {
      const ang = (i / Math.max(1, cap)) * Math.PI * 2 + Math.random() * 0.5;
      const rad = isBird
        ? (0.35 + Math.random() * 0.65) * cfg.roamRadius
        : Math.random() * cfg.roamRadius;
      const h = (Math.random() - 0.5) * Math.min(isBird ? 3.5 : 2.6, cfg.roamRadius * 0.65);
      const mix = Math.random();

      let sx = Math.cos(ang) * rad;
      let sy = h;
      let sz = Math.sin(ang) * rad;
      let vx = (Math.random() - 0.5) * cfg.moveSpeed;
      let vy = (Math.random() - 0.5) * cfg.moveSpeed * 0.3;
      let vz = (Math.random() - 0.5) * cfg.moveSpeed;

      if (isBird && (cfg.flightPattern ?? 'flock') === 'vFormation') {
        const rank = Math.ceil(i / 2);
        const side = i === 0 ? 0 : i % 2 === 1 ? 1 : -1;
        const spacing = Math.max(1.3, cfg.critterSize * 3.1);
        sx = -dirX * rank * spacing * 0.95 + rightX * side * rank * spacing * 0.85;
        sz = -dirZ * rank * spacing * 0.95 + rightZ * side * rank * spacing * 0.85;
        sy = (Math.random() - 0.5) * 0.35;
        vx = dirX * cfg.moveSpeed;
        vy = 0;
        vz = dirZ * cfg.moveSpeed;
      } else if (isBird && (cfg.flightMode ?? 'random') === 'directional') {
        const spreadAlong = (Math.random() - 0.5) * cfg.roamRadius * 1.6;
        const spreadLat = (Math.random() - 0.5) * cfg.roamRadius * 0.9;
        sx = dirX * spreadAlong + rightX * spreadLat;
        sz = dirZ * spreadAlong + rightZ * spreadLat;
        vx = dirX * cfg.moveSpeed;
        vz = dirZ * cfg.moveSpeed;
      }

      this.critters.push({
        x: sx,
        y: sy,
        z: sz,
        vx,
        vy,
        vz,
        tx: (Math.random() - 0.5) * cfg.roamRadius * 1.4,
        ty: (Math.random() - 0.5) * Math.min(2.4, cfg.roamRadius * 0.7),
        tz: (Math.random() - 0.5) * cfg.roamRadius * 1.4,
        phase: Math.random() * Math.PI * 2,
        sizeMul: isBird ? 0.88 + Math.random() * 0.24 : 0.78 + Math.random() * 0.45,
        colorMix: mix,
        glowPhase: Math.random() * Math.PI * 2,
        wingPhase: Math.random() * Math.PI * 2,
        bankAngle: 0,
        glideTimer: 1.4 + Math.random() * 2.8,
        isGliding: false,
        birdState: 'flying',
        stateTimer: 0,
        landCooldown: 3.5 + Math.random() * 8.0,
        landX: (Math.random() - 0.5) * cfg.roamRadius * 0.7,
        landZ: (Math.random() - 0.5) * cfg.roamRadius * 0.7,
        orbitAngle: ang,
        orbitAlt: (Math.random() - 0.5) * 1.8,
        headingYaw: Math.atan2(vx, vz),
      });

      _colMix
        .copy(_colStart)
        .lerp(
          _colEnd,
          preset === 'bees' || preset === 'beesHive' || preset === 'beesChasing'
            ? i % 2 === 0
              ? 0.05
              : 0.2
            : isBird
            ? mix * 0.32
            : isDragonfly
            ? mix * 0.45
            : isFirefly
            ? mix * 0.35
            : mix * 0.5
        );
      bodyMesh.setColorAt(i, _colMix);

      if (preset === 'butterflies') {
        const bPalette = ['#F97316', '#38BDF8', '#F472B6', '#FACC15', '#A78BFA', '#FB7185'];
        _colMix.set(bPalette[i % bPalette.length]).lerp(_colStart, 0.25 + mix * 0.25);
      } else {
        _colMix
          .copy(_colStart)
          .lerp(_colEnd, isBroadWing ? mix : isDragonfly ? 0.55 + mix * 0.4 : isBird ? 0.45 + mix * 0.45 : 0.75);
      }
      leftWingMesh.setColorAt(i, _colMix);
      rightWingMesh.setColorAt(i, _colMix);
    }
    if (bodyMesh.instanceColor) bodyMesh.instanceColor.needsUpdate = true;
    if (leftWingMesh.instanceColor) leftWingMesh.instanceColor.needsUpdate = true;
    if (rightWingMesh.instanceColor) rightWingMesh.instanceColor.needsUpdate = true;

    this.critterBodyMesh = bodyMesh;
    this.critterLeftWingMesh = leftWingMesh;
    this.critterRightWingMesh = rightWingMesh;
    this.fxRoot.add(bodyMesh, leftWingMesh, rightWingMesh);

    if (cfg.glowEnabled) {
      const baseQuad = new THREE.PlaneGeometry(1, 1);
      const gGeo = new THREE.InstancedBufferGeometry();
      gGeo.index = baseQuad.index;
      gGeo.attributes.position = baseQuad.attributes.position;
      gGeo.attributes.uv = baseQuad.attributes.uv;
      baseQuad.dispose();
      gGeo.instanceCount = cap;

      this.critterGlowOffset = new THREE.InstancedBufferAttribute(new Float32Array(cap * 3), 3);
      this.critterGlowScale = new THREE.InstancedBufferAttribute(new Float32Array(cap * 2), 2);
      this.critterGlowColor = new THREE.InstancedBufferAttribute(new Float32Array(cap * 4), 4);
      const dummyRoll = new THREE.InstancedBufferAttribute(new Float32Array(cap), 1);
      const dummyVel = new THREE.InstancedBufferAttribute(new Float32Array(cap * 3), 3);

      gGeo.setAttribute('aOffset', this.critterGlowOffset);
      gGeo.setAttribute('aScale', this.critterGlowScale);
      gGeo.setAttribute('aColor', this.critterGlowColor);
      gGeo.setAttribute('aRoll', dummyRoll);
      gGeo.setAttribute('aVel', dummyVel);

      const gHandle = createBillboardShaderMaterial(
        isFirefly ? 'glow' : 'star',
        true,
        0,
        Math.max(1.2, cfg.emissiveIntensity)
      );
      const gMesh = new THREE.Mesh(gGeo, gHandle.material);
      gMesh.frustumCulled = false;
      gMesh.renderOrder = 9;
      this.critterGlowMesh = gMesh;
      this.fxRoot.add(gMesh);
    }
  }

  private spawnClassicParticle(isBurst: boolean): ClassicParticle | null {
    const cfg = this.config;
    let slot: ClassicParticle | null = null;
    for (let i = 0; i < this.particles.length; i++) {
      if (!this.particles[i].alive) {
        slot = this.particles[i];
        break;
      }
    }
    if (!slot) return null;

    const spreadRad = THREE.MathUtils.degToRad(Math.max(2, cfg.spreadAngle));
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.random() * spreadRad;
    const sinPhi = Math.sin(phi);
    const spd = cfg.speed * (0.65 + Math.random() * 0.7) * (isBurst && cfg.preset !== 'waterSplash' ? 1.25 : 1);

    const originR =
      cfg.preset === 'magic' || cfg.preset === 'magicSparkleDust' || cfg.preset === 'forestSpores'
        ? 0.58
        : cfg.preset === 'dust' || cfg.preset === 'horseGallopDust' || cfg.preset === 'walkingDust'
        ? 0.55
        : cfg.preset === 'whirlpool'
        ? Math.max(0.6, cfg.areaRadius || 2.2)
        : cfg.preset === 'waterfall'
        ? Math.max(0.4, cfg.areaRadius || 1.0)
        : cfg.preset === 'auroraWisps'
        ? 3.2
        : cfg.preset === 'shootingStars'
        ? 3.6
        : 0.16;
    slot.alive = true;
    slot.age = 0;
    slot.life = Math.max(0.18, cfg.lifetime * (0.72 + Math.random() * 0.56));
    const rPos = cfg.preset === 'whirlpool' ? (0.45 + Math.random() * 0.55) * originR : Math.random() * originR;
    slot.x = Math.cos(theta) * rPos;
    slot.y = cfg.preset === 'shootingStars' ? (Math.random() - 0.5) * 1.4 : Math.random() * 0.12;
    slot.z = Math.sin(theta) * rPos;

    if (cfg.preset === 'whirlpool') {
      // Tangential spiral velocity inward
      const tangX = -Math.sin(theta);
      const tangZ = Math.cos(theta);
      slot.vx = (tangX * 0.9 - Math.cos(theta) * 0.35) * spd;
      slot.vy = (Math.random() - 0.4) * spd * 0.18;
      slot.vz = (tangZ * 0.9 - Math.sin(theta) * 0.35) * spd;
    } else if (cfg.preset === 'healGlowRing') {
      slot.x = (Math.random() - 0.5) * 0.12;
      slot.y = 0.04;
      slot.z = (Math.random() - 0.5) * 0.12;
      slot.vx = 0;
      slot.vy = spd * (0.85 + Math.random() * 0.3);
      slot.vz = 0;
    } else {
      _emitConeLocal.set(
        Math.cos(theta) * sinPhi * spd,
        Math.cos(phi) * spd,
        Math.sin(theta) * sinPhi * spd
      );
      const pitchRad = THREE.MathUtils.degToRad(cfg.emitPitch ?? 0);
      const yawRad = THREE.MathUtils.degToRad(cfg.emitYaw ?? 0);
      if (Math.abs(pitchRad) > 0.001 || Math.abs(yawRad) > 0.001) {
        _aimEuler.set(pitchRad, yawRad, 0, 'YXZ');
        _aimQuat.setFromEuler(_aimEuler);
        _emitConeWorld.copy(_emitConeLocal).applyQuaternion(_aimQuat);
        slot.vx = _emitConeWorld.x;
        slot.vy = _emitConeWorld.y;
        slot.vz = _emitConeWorld.z;
      } else {
        slot.vx = _emitConeLocal.x;
        slot.vy = _emitConeLocal.y;
        slot.vz = _emitConeLocal.z;
      }
    }

    slot.roll = Math.random() * Math.PI * 2;
    slot.rollSpeed =
      cfg.preset === 'smoke' ||
      cfg.preset === 'dust' ||
      cfg.preset === 'coffeeSteam' ||
      cfg.preset === 'poisonBadSmellCloud' ||
      cfg.preset === 'horseGallopDust' ||
      cfg.preset === 'walkingDust'
        ? (Math.random() - 0.5) * 0.85
        : (Math.random() - 0.5) * 2.2;
    slot.seed = Math.random() * 100;
    slot.sizeMul = 0.72 + Math.random() * 0.58;
    return slot;
  }

  private spawnWeatherParticle(slot: ClassicParticle, randomHeight: boolean): void {
    const cfg = this.config;
    const r = Math.sqrt(Math.random()) * Math.max(0.8, cfg.areaRadius);
    const a = Math.random() * Math.PI * 2;
    const h = Math.max(1.2, cfg.areaHeight);
    const windRad = THREE.MathUtils.degToRad(cfg.windAngle);
    const wx = Math.cos(windRad) * cfg.windDrift;
    const wz = Math.sin(windRad) * cfg.windDrift;

    slot.alive = true;
    slot.age = randomHeight ? Math.random() * 4 : 0;
    slot.life =
      cfg.preset === 'fog' || cfg.preset === 'clouds'
        ? 7 + Math.random() * 5
        : cfg.preset === 'starfield'
        ? 3.5 + Math.random() * 3.5
        : 4 + Math.random() * 3;
    slot.x = Math.cos(a) * r;
    slot.z = Math.sin(a) * r;
    slot.y =
      randomHeight || cfg.preset === 'fog' || cfg.preset === 'clouds' || cfg.preset === 'starfield'
        ? Math.random() * h
        : h;
    slot.vx = wx + (Math.random() - 0.5) * (cfg.preset === 'starfield' ? 0.04 : 0.25);
    slot.vy =
      cfg.preset === 'fog' || cfg.preset === 'clouds' || cfg.preset === 'starfield'
        ? (Math.random() - 0.5) * 0.05
        : -Math.max(0.2, cfg.fallSpeed) * (0.8 + Math.random() * 0.4);
    slot.vz = wz + (Math.random() - 0.5) * (cfg.preset === 'starfield' ? 0.04 : 0.25);
    slot.roll = Math.random() * Math.PI * 2;
    slot.rollSpeed =
      cfg.preset === 'fog' || cfg.preset === 'clouds'
        ? (Math.random() - 0.5) * 0.1
        : (Math.random() - 0.5) * 1.1;
    slot.seed = Math.random() * 100;
    slot.sizeMul = 0.75 + Math.random() * 0.5;
  }

  private spawnLeafParticle(isBurst: boolean): LeafParticle | null {
    const cfg = this.config;
    let slot: LeafParticle | null = null;
    for (let i = 0; i < this.leafParticles.length; i++) {
      if (!this.leafParticles[i].alive) {
        slot = this.leafParticles[i];
        break;
      }
    }
    if (!slot) return null;

    const r = Math.sqrt(Math.random()) * Math.max(0.6, cfg.areaRadius || 4.0);
    const a = Math.random() * Math.PI * 2;
    slot.alive = true;
    slot.age = 0;
    slot.life = Math.max(0.8, cfg.lifetime * (0.75 + Math.random() * 0.5));
    slot.x = Math.cos(a) * r;
    slot.y = isBurst ? (Math.random() - 0.3) * 1.2 : Math.random() * 0.8;
    slot.z = Math.sin(a) * r;
    slot.rx = Math.random() * Math.PI * 2;
    slot.ry = Math.random() * Math.PI * 2;
    slot.rz = Math.random() * Math.PI * 2;
    slot.vrx = (Math.random() - 0.5) * cfg.tumbleSpeed * 2;
    slot.vry = (Math.random() - 0.5) * cfg.tumbleSpeed * 2;
    slot.vrz = (Math.random() - 0.5) * cfg.tumbleSpeed * 2;
    const v = Math.max(0, Math.min(0.85, cfg.scaleVariation));
    slot.scale = Math.max(0.08, cfg.startSize * (1 - v * 0.5 + Math.random() * v));
    slot.seed = Math.random() * 100;
    slot.colorMix = Math.random();
    return slot;
  }

  private regenerateLightningBolt(): void {
    const cfg = this.config;
    this.lightningSegments.length = 0;

    // Direction & length
    const ox = cfg.targetOffset[0];
    const oy = cfg.targetOffset[1];
    const oz = cfg.targetOffset[2];
    const rawLen = Math.hypot(ox, oy, oz);
    const scale = rawLen > 0.05 ? cfg.boltLength / rawLen : 1;
    const ex = rawLen > 0.05 ? ox * scale : 0;
    const ey = rawLen > 0.05 ? oy * scale : cfg.boltLength;
    const ez = rawLen > 0.05 ? oz * scale : 0;

    const steps = 16;
    const jitter = Math.max(0.05, cfg.jitterAmount) * (cfg.boltLength * 0.14);
    let px = 0;
    let py = 0;
    let pz = 0;

    for (let i = 1; i <= steps; i++) {
      const t = i / steps;
      const env = Math.sin(t * Math.PI); // pin endpoints cleanly at 0 and target
      const nx = ex * t + (Math.random() - 0.5) * 2 * jitter * env;
      const ny = ey * t + (Math.random() - 0.5) * 0.7 * jitter * env;
      const nz = ez * t + (Math.random() - 0.5) * 2 * jitter * env;
      this.lightningSegments.push([px, py, pz, nx, ny, nz, 1.0]);

      // Forked side branches
      if (i > 2 && i < steps - 2 && Math.random() < cfg.branchAmount * 0.55) {
        let bx = nx;
        let by = ny;
        let bz = nz;
        const bDirX = (Math.random() - 0.5) * 2.2;
        const bDirY = (ey >= 0 ? 0.55 : -0.55) + (Math.random() - 0.5) * 0.6;
        const bDirZ = (Math.random() - 0.5) * 2.2;
        const bLen = cfg.boltLength * (0.14 + Math.random() * 0.18);
        const bSteps = 4;
        for (let b = 1; b <= bSteps; b++) {
          const bt = b / bSteps;
          const nbx = bx + (bDirX * bLen) / bSteps + (Math.random() - 0.5) * jitter * 0.45;
          const nby = by + (bDirY * bLen) / bSteps + (Math.random() - 0.5) * jitter * 0.3;
          const nbz = bz + (bDirZ * bLen) / bSteps + (Math.random() - 0.5) * jitter * 0.45;
          if (this.lightningSegments.length < 96) {
            this.lightningSegments.push([bx, by, bz, nbx, nby, nbz, 0.55 * (1 - bt * 0.5)]);
          }
          bx = nbx;
          by = nby;
          bz = nbz;
        }
      }

      px = nx;
      py = ny;
      pz = nz;
    }
  }

  private writeLightningRibbons(camera: THREE.Camera | null): void {
    if (!this.lightningCore || !this.lightningGlow || !this.lightningCorePos || !this.lightningGlowPos) {
      return;
    }
    const cfg = this.config;
    const coreArr = this.lightningCorePos;
    const glowArr = this.lightningGlowPos;
    coreArr.fill(0);
    glowArr.fill(0);

    // Compute camera position in fxRoot local space for crisp billboarding
    if (camera) {
      this.fxRoot.updateMatrixWorld(false);
      _invRootMat.copy(this.fxRoot.matrixWorld).invert();
      _camPosLocal.copy(camera.position).applyMatrix4(_invRootMat);
    } else {
      _camPosLocal.set(0, 3, 8);
    }

    const baseHalfW = Math.max(0.015, cfg.boltThickness * 0.45);
    const segCount = Math.min(96, this.lightningSegments.length);

    for (let i = 0; i < segCount; i++) {
      const seg = this.lightningSegments[i];
      _vecA.set(seg[0], seg[1], seg[2]);
      _vecB.set(seg[3], seg[4], seg[5]);
      const wScale = seg[6];

      // Ribbon perpendicular axis facing camera
      _vecC.copy(_vecB).sub(_vecA);
      _vecRight.copy(_camPosLocal).sub(_vecA).cross(_vecC);
      if (_vecRight.lengthSq() < 0.00001) _vecRight.set(1, 0, 0);
      else _vecRight.normalize();

      const hwCore = baseHalfW * wScale;
      const hwGlow = baseHalfW * 3.1 * wScale;
      const baseIdx = i * 18;

      for (let pass = 0; pass < 2; pass++) {
        const arr = pass === 0 ? coreArr : glowArr;
        const hw = pass === 0 ? hwCore : hwGlow;
        const rx = _vecRight.x * hw;
        const ry = _vecRight.y * hw;
        const rz = _vecRight.z * hw;

        // Tri 1: A-r, A+r, B+r
        arr[baseIdx + 0] = _vecA.x - rx;
        arr[baseIdx + 1] = _vecA.y - ry;
        arr[baseIdx + 2] = _vecA.z - rz;
        arr[baseIdx + 3] = _vecA.x + rx;
        arr[baseIdx + 4] = _vecA.y + ry;
        arr[baseIdx + 5] = _vecA.z + rz;
        arr[baseIdx + 6] = _vecB.x + rx;
        arr[baseIdx + 7] = _vecB.y + ry;
        arr[baseIdx + 8] = _vecB.z + rz;
        // Tri 2: A-r, B+r, B-r
        arr[baseIdx + 9] = _vecA.x - rx;
        arr[baseIdx + 10] = _vecA.y - ry;
        arr[baseIdx + 11] = _vecA.z - rz;
        arr[baseIdx + 12] = _vecB.x + rx;
        arr[baseIdx + 13] = _vecB.y + ry;
        arr[baseIdx + 14] = _vecB.z + rz;
        arr[baseIdx + 15] = _vecB.x - rx;
        arr[baseIdx + 16] = _vecB.y - ry;
        arr[baseIdx + 17] = _vecB.z - rz;
      }
    }

    (this.lightningCore.geometry.attributes.position as THREE.BufferAttribute).needsUpdate = true;
    (this.lightningGlow.geometry.attributes.position as THREE.BufferAttribute).needsUpdate = true;

    const coreMat = this.lightningCore.material as THREE.MeshBasicMaterial;
    const glowMat = this.lightningGlow.material as THREE.MeshBasicMaterial;
    const vis = Math.max(0, Math.min(1, this.lightningFlashIntensity));
    coreMat.opacity = vis;
    glowMat.opacity = vis * Math.min(0.85, 0.35 + cfg.emissiveIntensity * 0.16);
    if (this.lightningLight) {
      this.lightningLight.intensity = vis * (1.2 + cfg.emissiveIntensity * 1.4);
    }
  }

  public update(dt: number, camera: THREE.Camera | null = null): void {
    const cfg = this.config;
    this.fxRoot.visible = cfg.enabled;

    if (this.beacon) {
      this.beacon.visible = this.isEditor;
    }
    if (!cfg.enabled || this.paused) return;

    const safeDt = Math.min(0.06, Math.max(0.001, dt));
    this.elapsed += safeDt;

    // If custom mesh finished async loading into cache, upgrade fallingLeaves pool
    if (
      this.activeMode === 'customMesh' &&
      cfg.customMeshAssetId &&
      !this.leafCustomMatCloned &&
      getCachedAssetSync(cfg.customMeshAssetId)
    ) {
      this.rebuildPools();
    }

    if (this.activeMode === 'billboard') {
      this.stepBillboardPool(safeDt);
    } else if (this.activeMode === 'customMesh') {
      this.stepCustomMeshPool(safeDt);
    } else if (this.activeMode === 'lightning') {
      this.stepLightningPool(safeDt, camera);
    } else if (this.activeMode === 'arcane') {
      this.arcaneController?.update(safeDt, cfg);
    } else {
      this.stepCritterPool(safeDt);
    }
  }

  private stepBillboardPool(dt: number): void {
    if (!this.aOffset || !this.aScale || !this.aColor || !this.aRoll || !this.aVel) return;
    const cfg = this.config;
    const isWeather =
      cfg.preset === 'rain' ||
      cfg.preset === 'snow' ||
      cfg.preset === 'fog' ||
      cfg.preset === 'clouds' ||
      cfg.preset === 'starfield';
    const isSplash = cfg.preset === 'waterSplash' || cfg.preset === 'bloodMagicHit';
    const canEmit = this.isWithinEmissionWindow();

    if (canEmit) {
      if (isSplash) {
        if (cfg.burstInterval > 0.05) {
          this.burstTimer += dt;
          if (this.burstTimer >= cfg.burstInterval) {
            this.burstTimer = 0;
            const cnt = Math.min(this.activeCap, Math.max(4, Math.round(cfg.burstCount)));
            for (let i = 0; i < cnt; i++) this.spawnClassicParticle(true);
          }
        }
      } else if (isWeather) {
        const desired = Math.min(this.activeCap, Math.max(2, Math.round(cfg.density)));
        let activeCount = 0;
        for (let i = 0; i < this.particles.length; i++) {
          if (this.particles[i].alive) activeCount++;
        }
        for (let i = 0; i < this.particles.length && activeCount < desired; i++) {
          if (!this.particles[i].alive) {
            this.spawnWeatherParticle(this.particles[i], false);
            activeCount++;
          }
        }
      } else {
        this.spawnAccum += cfg.spawnRate * dt;
        let toSpawn = Math.min(16, Math.floor(this.spawnAccum));
        this.spawnAccum -= toSpawn;
        while (toSpawn-- > 0) {
          this.spawnClassicParticle(false);
        }
      }
    }

    _colStart.set(cfg.startColor);
    _colEnd.set(cfg.endColor);

    const offsets = this.aOffset.array as Float32Array;
    const scales = this.aScale.array as Float32Array;
    const colors = this.aColor.array as Float32Array;
    const rolls = this.aRoll.array as Float32Array;
    const vels = this.aVel.array as Float32Array;
    const windRad = THREE.MathUtils.degToRad(cfg.windAngle);
    const windX = Math.cos(windRad) * cfg.windDrift;
    const windZ = Math.sin(windRad) * cfg.windDrift;

    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i];
      const o3 = i * 3;
      const o2 = i * 2;
      const o4 = i * 4;

      if (!p.alive) {
        colors[o4 + 3] = 0;
        scales[o2] = 0;
        scales[o2 + 1] = 0;
        continue;
      }

      p.age += dt;
      if (isWeather) {
        const rad = Math.max(0.8, cfg.areaRadius);
        if (cfg.preset === 'fog' || cfg.preset === 'clouds' || cfg.preset === 'starfield') {
          if (cfg.preset === 'starfield') {
            p.x += Math.sin(this.elapsed * 0.1 + p.seed) * 0.02 * dt;
            p.z += Math.cos(this.elapsed * 0.1 + p.seed) * 0.02 * dt;
          } else {
            p.x += (windX * 0.45 + Math.sin(this.elapsed * 0.35 + p.seed) * 0.18) * dt;
            p.z += (windZ * 0.45 + Math.cos(this.elapsed * 0.3 + p.seed) * 0.18) * dt;
            p.y += Math.sin(this.elapsed * 0.4 + p.seed) * 0.06 * dt;
            p.roll += p.rollSpeed * dt;
          }
          if (p.age >= p.life || Math.hypot(p.x, p.z) > rad * 1.45) {
            if (canEmit) {
              this.spawnWeatherParticle(p, true);
              p.age = 0;
            } else {
              p.alive = false;
            }
          }
        } else {
          const swirl = cfg.preset === 'snow' ? cfg.turbulence * 0.85 : 0;
          p.vx = windX + (swirl > 0 ? Math.sin(this.elapsed * 1.6 + p.seed) * swirl : 0);
          p.vz = windZ + (swirl > 0 ? Math.cos(this.elapsed * 1.4 + p.seed) * swirl : 0);
          p.vy = -Math.max(0.25, cfg.fallSpeed);
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.z += p.vz * dt;
          p.roll += p.rollSpeed * dt;

          if (p.y < -0.2 || Math.hypot(p.x, p.z) > rad * 1.55) {
            if (canEmit) {
              this.spawnWeatherParticle(p, false);
            } else {
              p.alive = false;
            }
          }
        }

        const t = Math.min(1, p.age / Math.max(0.1, p.life));
        let alpha =
          cfg.preset === 'fog'
            ? 0.22
            : cfg.preset === 'clouds'
            ? 0.56
            : cfg.preset === 'starfield'
            ? 0.45 + 0.55 * Math.pow(Math.max(0, Math.sin(this.elapsed * 2.8 + p.seed * 3.1)), 2)
            : cfg.preset === 'rain'
            ? 0.72
            : 0.88;
        if (cfg.preset === 'fog' || cfg.preset === 'clouds' || cfg.preset === 'starfield') {
          const fIn = Math.max(0.05, cfg.fadeIn);
          const fOut = Math.max(0.05, cfg.fadeOut);
          if (t < fIn) alpha *= t / fIn;
          else if (t > 1 - fOut) alpha *= (1 - t) / fOut;
        }
        const sz =
          THREE.MathUtils.lerp(
            cfg.startSize,
            cfg.endSize,
            cfg.preset === 'fog' || cfg.preset === 'clouds' ? t : 0
          ) * p.sizeMul;

        _colMix.copy(_colStart).lerp(_colEnd, cfg.preset === 'fog' || cfg.preset === 'clouds' ? t : 0.35);
        offsets[o3] = p.x;
        offsets[o3 + 1] = p.y;
        offsets[o3 + 2] = p.z;
        scales[o2] = cfg.preset === 'clouds' ? sz * 1.35 : sz;
        scales[o2 + 1] = cfg.preset === 'rain' ? sz * 2.2 : cfg.preset === 'clouds' ? sz * 0.78 : sz;
        colors[o4] = _colMix.r;
        colors[o4 + 1] = _colMix.g;
        colors[o4 + 2] = _colMix.b;
        colors[o4 + 3] = Math.max(0, alpha);
        rolls[i] = p.roll;
        vels[o3] = p.vx;
        vels[o3 + 1] = p.vy;
        vels[o3 + 2] = p.vz;
        continue;
      }

      if (p.age >= p.life) {
        p.alive = false;
        colors[o4 + 3] = 0;
        scales[o2] = 0;
        scales[o2 + 1] = 0;
        continue;
      }

      // Classic & Splash physics + swirl turbulence
      p.vy += cfg.gravity * dt;
      if (cfg.turbulence > 0.01) {
        const turb = cfg.turbulence;
        const phase = this.elapsed * 2.6 + p.seed;
        if (
          cfg.preset === 'magic' ||
          cfg.preset === 'whirlpool' ||
          cfg.preset === 'waterSpellCast' ||
          cfg.preset === 'iceSpellCast'
        ) {
          // Cohesive inward spiral vortex around Y axis
          const pullStrength = cfg.preset === 'whirlpool' ? 2.6 : 1.5;
          const swirlFactor = cfg.preset === 'whirlpool' ? 3.2 : 1.4;
          p.vx += (-p.z * swirlFactor - p.x * (cfg.preset === 'whirlpool' ? pullStrength * 0.45 : 0) + Math.sin(phase) * 0.7) * turb * dt;
          p.vz += (p.x * swirlFactor - p.z * (cfg.preset === 'whirlpool' ? pullStrength * 0.45 : 0) + Math.cos(phase) * 0.7) * turb * dt;
        } else if (cfg.preset === 'coffeeSteam') {
          // Graceful laminar S-wave ribbon curl
          p.vx += Math.sin(p.age * 3.4 + p.seed) * turb * 0.65 * dt;
          p.vz += Math.cos(p.age * 2.9 + p.seed * 1.3) * turb * 0.65 * dt;
        } else {
          p.vx += Math.sin(phase) * turb * 1.6 * dt;
          p.vz += Math.cos(phase * 0.85) * turb * 1.6 * dt;
        }
      }

      // Gentle air drag for smoke, dust, steam, and fumes
      if (
        cfg.preset === 'smoke' ||
        cfg.preset === 'dust' ||
        cfg.preset === 'horseGallopDust' ||
        cfg.preset === 'walkingDust' ||
        cfg.preset === 'coffeeSteam' ||
        cfg.preset === 'poisonBadSmellCloud' ||
        cfg.preset === 'frostMist'
      ) {
        const drag = Math.max(0, 1 - dt * 0.8);
        p.vx *= drag;
        p.vz *= drag;
      }

      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      p.roll += p.rollSpeed * dt;

      // Ground bounce for sparks, droplets, dust & impact hits
      if (
        (cfg.preset === 'sparks' ||
          cfg.preset === 'combatSparks' ||
          cfg.preset === 'horseGallopDust' ||
          cfg.preset === 'walkingDust' ||
          cfg.preset === 'waterfall' ||
          isSplash) &&
        p.y < -cfg.elevationY
      ) {
        p.y = -cfg.elevationY;
        p.vy = Math.abs(p.vy) * (cfg.preset === 'horseGallopDust' || cfg.preset === 'walkingDust' ? 0.12 : 0.3);
        p.vx *= 0.65;
        p.vz *= 0.65;
      }

      const lifeT = p.age / p.life;
      const fIn = Math.max(0.001, Math.min(0.49, cfg.fadeIn));
      const fOut = Math.max(0.001, Math.min(0.85, cfg.fadeOut));
      let alpha = 1;
      if (lifeT < fIn) alpha = lifeT / fIn;
      else if (lifeT > 1 - fOut) alpha = (1 - lifeT) / fOut;

      if (cfg.preset === 'smoke') alpha *= 0.56;
      else if (cfg.preset === 'dust' || cfg.preset === 'horseGallopDust' || cfg.preset === 'walkingDust') alpha *= 0.52;
      else if (cfg.preset === 'coffeeSteam') alpha *= 0.42;
      else if (cfg.preset === 'poisonBadSmellCloud') alpha *= 0.54;
      else if (cfg.preset === 'frostMist' || cfg.preset === 'auroraWisps') alpha *= 0.48;
      else if (cfg.preset === 'magic' || cfg.preset === 'magicSparkleDust' || cfg.preset === 'forestSpores') {
        // Twinkle shimmer on magic sparkles & spores
        alpha *= 0.72 + Math.sin(this.elapsed * 12 + p.seed) * 0.28;
      }

      const baseStart = isSplash ? cfg.splashSize : cfg.startSize;
      const baseEnd = isSplash ? cfg.splashSize * 0.35 : cfg.endSize;
      const sz = Math.max(0.01, THREE.MathUtils.lerp(baseStart, baseEnd, lifeT) * p.sizeMul);

      _colMix.copy(_colStart).lerp(_colEnd, lifeT);

      offsets[o3] = p.x;
      offsets[o3 + 1] = p.y;
      offsets[o3 + 2] = p.z;
      scales[o2] = cfg.preset === 'auroraWisps' ? sz * 1.9 : sz;
      scales[o2 + 1] = cfg.preset === 'auroraWisps' ? sz * 0.55 : sz;
      colors[o4] = _colMix.r;
      colors[o4 + 1] = _colMix.g;
      colors[o4 + 2] = _colMix.b;
      colors[o4 + 3] = Math.max(0, Math.min(1, alpha));
      rolls[i] = p.roll;
      vels[o3] = p.vx;
      vels[o3 + 1] = p.vy;
      vels[o3 + 2] = p.vz;
    }

    this.aOffset.needsUpdate = true;
    this.aScale.needsUpdate = true;
    this.aColor.needsUpdate = true;
    this.aRoll.needsUpdate = true;
    this.aVel.needsUpdate = true;
  }

  private stepCustomMeshPool(dt: number): void {
    if (!this.leafMesh) return;
    const cfg = this.config;

    if (this.isWithinEmissionWindow()) {
      this.spawnAccum += cfg.spawnRate * dt;
      let toSpawn = Math.min(8, Math.floor(this.spawnAccum));
      this.spawnAccum -= toSpawn;
      while (toSpawn-- > 0) {
        this.spawnLeafParticle(false);
      }
    }

    const windRad = THREE.MathUtils.degToRad(cfg.windAngle);
    const windX = Math.cos(windRad) * cfg.windDrift;
    const windZ = Math.sin(windRad) * cfg.windDrift;
    const floorY = -(cfg.elevationY ?? 0) + 0.04;
    const isIceShards = cfg.preset === 'iceShards';
    const isDandelion = cfg.preset === 'dandelionFluff';

    for (let i = 0; i < this.leafParticles.length; i++) {
      const lp = this.leafParticles[i];
      if (!lp.alive) {
        _mat4.makeScale(0, 0, 0);
        this.leafMesh.setMatrixAt(i, _mat4);
        continue;
      }

      lp.age += dt;
      if (lp.age >= lp.life) {
        lp.alive = false;
        _mat4.makeScale(0, 0, 0);
        this.leafMesh.setMatrixAt(i, _mat4);
        continue;
      }

      const lifeT = lp.age / lp.life;
      if (lp.y > floorY || isDandelion) {
        const swayPhase = this.elapsed * cfg.swayFrequency + lp.seed;
        const swayX = Math.cos(swayPhase) * cfg.swayAmplitude;
        const swayZ = Math.sin(swayPhase * 0.78) * cfg.swayAmplitude * 0.65;
        if (isIceShards) {
          // Explosive outward radial burst + gravity settle
          const ang = lp.seed * 2.3;
          lp.x += Math.cos(ang) * cfg.speed * (1 - lifeT * 0.5) * 0.45 * dt;
          lp.z += Math.sin(ang) * cfg.speed * (1 - lifeT * 0.5) * 0.45 * dt;
          lp.y += (cfg.speed * 0.35 - cfg.fallSpeed * 2.2 * lifeT) * dt;
        } else {
          lp.x += (windX + swayX) * dt;
          lp.z += (windZ + swayZ) * dt;
          lp.y -= cfg.fallSpeed * (0.85 + Math.sin(swayPhase * 2) * 0.2) * dt;
          if (lp.y < floorY) lp.y = floorY;
        }
        lp.rx += lp.vrx * dt;
        lp.ry += lp.vry * dt;
        lp.rz += lp.vrz * dt;
      } else {
        lp.y = floorY;
      }

      let env = 1;
      if (lifeT < 0.1) env = lifeT / 0.1;
      else if (lifeT > 0.8) env = (1 - lifeT) / 0.2;

      _dummy.position.set(lp.x, lp.y, lp.z);
      _dummy.rotation.set(lp.rx, lp.ry, lp.rz);
      _dummy.scale.setScalar(Math.max(0.001, lp.scale * env));
      _dummy.updateMatrix();
      this.leafMesh.setMatrixAt(i, _dummy.matrix);
    }

    this.leafMesh.instanceMatrix.needsUpdate = true;
  }

  private stepLightningPool(dt: number, camera: THREE.Camera | null): void {
    const cfg = this.config;
    const rate = Math.max(0.25, cfg.flickerRate);
    this.lightningFlickerTimer += dt;

    if (cfg.burstInterval > 0.05) {
      // Repeating storm bursts
      this.burstTimer += dt;
      if (this.burstTimer >= cfg.burstInterval) {
        this.burstTimer = 0;
        this.regenerateLightningBolt();
        this.lightningFlashIntensity = 1.35;
      }
      this.lightningFlashIntensity = Math.max(0, this.lightningFlashIntensity - dt * 3.8);
    } else {
      // Continuous crackling arc at flickerRate Hz
      const interval = 1 / rate;
      if (this.lightningFlickerTimer >= interval) {
        this.lightningFlickerTimer = 0;
        this.regenerateLightningBolt();
        this.lightningFlashIntensity = 0.85 + Math.random() * 0.35;
      } else {
        this.lightningFlashIntensity = Math.max(0.32, this.lightningFlashIntensity - dt * 1.4);
      }
    }

    this.writeLightningRibbons(camera);
  }

  private stepCritterPool(dt: number): void {
    if (!this.critterBodyMesh || !this.critterLeftWingMesh || !this.critterRightWingMesh) return;
    const cfg = this.config;
    const isBird = cfg.preset === 'birds';
    const isButterfly = cfg.preset === 'butterflies' || cfg.preset === 'moths';
    const isDragonfly = cfg.preset === 'dragonflies';
    const isFirefly = cfg.preset === 'fireflies';
    const radius = Math.max(0.5, cfg.roamRadius);
    const maxH = isBird ? Math.min(6.0, radius * 0.45) : isDragonfly ? Math.min(1.8, radius * 0.45) : Math.min(3.2, radius * 0.85);
    const maxSpeed = Math.max(0.2, cfg.moveSpeed);
    const erratic = Math.max(0, cfg.erraticness);
    const flapAmpRad = THREE.MathUtils.degToRad(
      THREE.MathUtils.clamp(
        cfg.wingFlapAmplitude ?? (isButterfly ? 74 : isBird ? 56 : isDragonfly ? 24 : 38),
        0,
        85
      )
    );
    const groundLocalY = -(cfg.elevationY ?? 0);

    _colStart.set(cfg.startColor);
    _colEnd.set(cfg.endColor);

    const glowOffsets = this.critterGlowOffset?.array as Float32Array | undefined;
    const glowScales = this.critterGlowScale?.array as Float32Array | undefined;
    const glowColors = this.critterGlowColor?.array as Float32Array | undefined;

    // Precompute flock center & directional heading for birds
    const flightPattern = cfg.flightPattern ?? 'flock';
    const flightMode = cfg.flightMode ?? 'random';
    const headingRad = THREE.MathUtils.degToRad(cfg.flightHeading ?? 40);
    const dirX = Math.cos(headingRad);
    const dirZ = Math.sin(headingRad);
    const rightX = -dirZ;
    const rightZ = dirX;

    let flockCx = 0;
    let flockCy = 0;
    let flockCz = 0;
    let flockVx = 0;
    let flockVz = 0;
    let flyingCount = 0;

    if (isBird) {
      this.flockDirProgress += maxSpeed * dt;
      const span = radius * 2.4;
      if (this.flockDirProgress > span) this.flockDirProgress -= span * 2;
      for (let i = 0; i < this.critters.length; i++) {
        const b = this.critters[i];
        if (b.birdState === 'flying') {
          flockCx += b.x;
          flockCy += b.y;
          flockCz += b.z;
          flockVx += b.vx;
          flockVz += b.vz;
          flyingCount++;
        }
      }
      if (flyingCount > 0) {
        flockCx /= flyingCount;
        flockCy /= flyingCount;
        flockCz /= flyingCount;
        flockVx /= flyingCount;
        flockVz /= flyingCount;
      }
    }

    // Leader trajectory for V-Formation
    let vLeadX = 0;
    let vLeadY = 0;
    let vLeadZ = 0;
    let vFwdX = dirX;
    let vFwdZ = dirZ;
    if (isBird && flightPattern === 'vFormation') {
      if (flightMode === 'directional') {
        vLeadX = dirX * this.flockDirProgress;
        vLeadZ = dirZ * this.flockDirProgress;
        vLeadY = Math.sin(this.elapsed * 0.7) * 0.65;
        vFwdX = dirX;
        vFwdZ = dirZ;
      } else {
        const orbitR = radius * 0.72;
        const omega = maxSpeed / Math.max(3.0, orbitR);
        const ang = this.elapsed * omega;
        vLeadX = Math.cos(ang) * orbitR;
        vLeadZ = Math.sin(ang) * orbitR;
        vLeadY = Math.sin(this.elapsed * 0.65) * 1.1;
        vFwdX = -Math.sin(ang);
        vFwdZ = Math.cos(ang);
      }
    }

    const vRightX = -vFwdZ;
    const vRightZ = vFwdX;
    const canLand = isBird && Boolean(cfg.landingEnabled);
    const landFreq = THREE.MathUtils.clamp(cfg.landingFrequency ?? 0.35, 0.02, 1.0);

    for (let i = 0; i < this.critters.length; i++) {
      const a = this.critters[i];
      const sz = Math.max(0.05, cfg.critterSize * a.sizeMul);
      const prevVx = a.vx;
      const prevVz = a.vz;
      let wingFoldBlend = 0; // 0 = flying outstretched, 1 = perched folded
      let flapRateMul = 1.0;

      if (isBird) {
        const perchY = groundLocalY + sz * 0.24;

        // Bird state machine: flying -> descending -> landed -> takeoff -> flying
        if (a.birdState === 'landed') {
          a.stateTimer -= dt;
          wingFoldBlend = 1;
          a.vx = 0;
          a.vy = 0;
          a.vz = 0;
          // Gentle perched hop & head-look rotation
          const hop = Math.max(0, Math.sin(this.elapsed * 4.5 + a.phase * 5)) > 0.92 ? 0.12 * sz : 0;
          a.y = perchY + hop;
          a.headingYaw += Math.sin(this.elapsed * 1.4 + a.phase) * 0.55 * dt;
          if (!canLand || a.stateTimer <= 0) {
            a.birdState = 'takeoff';
            a.stateTimer = 1.05;
            const takeAng = a.headingYaw;
            a.vx = Math.sin(takeAng) * maxSpeed * 0.75;
            a.vz = Math.cos(takeAng) * maxSpeed * 0.75;
            a.vy = maxSpeed * 0.65;
          }
        } else if (a.birdState === 'descending') {
          const ldx = a.landX - a.x;
          const ldy = perchY - a.y;
          const ldz = a.landZ - a.z;
          const hDist = Math.hypot(ldx, ldz);
          const approachSpeed = Math.max(1.2, Math.min(maxSpeed * 0.85, hDist * 1.4 + 0.8));
          const invH = hDist > 0.01 ? 1 / hDist : 0;
          a.vx = THREE.MathUtils.damp(a.vx, ldx * invH * approachSpeed, 3.8, dt);
          a.vz = THREE.MathUtils.damp(a.vz, ldz * invH * approachSpeed, 3.8, dt);
          a.vy = THREE.MathUtils.damp(a.vy, Math.max(-maxSpeed * 0.7, ldy * 1.8), 4.0, dt);
          a.x += a.vx * dt;
          a.y += a.vy * dt;
          a.z += a.vz * dt;
          flapRateMul = 1.35; // braking flutter on landing approach
          if (!canLand) {
            a.birdState = 'flying';
          } else if (hDist < 0.55 && a.y <= perchY + 0.25) {
            a.y = perchY;
            a.birdState = 'landed';
            a.stateTimer = 2.6 + Math.random() * 4.4;
          }
        } else if (a.birdState === 'takeoff') {
          a.stateTimer -= dt;
          a.vy = THREE.MathUtils.damp(a.vy, maxSpeed * 0.55, 3.5, dt);
          a.x += a.vx * dt;
          a.y += a.vy * dt;
          a.z += a.vz * dt;
          flapRateMul = 1.5; // strong climb wingbeats
          if (a.stateTimer <= 0 || a.y >= -0.4) {
            a.birdState = 'flying';
            a.landCooldown = 5.0 + Math.random() * 8.0 / Math.max(0.2, landFreq);
          }
        } else {
          // 'flying' state
          if (canLand) {
            a.landCooldown -= dt;
            if (a.landCooldown <= 0 && Math.random() < dt * landFreq * 0.45) {
              const lang = Math.random() * Math.PI * 2;
              const lrad = Math.random() * Math.min(radius * 0.72, 10);
              a.landX = Math.cos(lang) * lrad;
              a.landZ = Math.sin(lang) * lrad;
              a.birdState = 'descending';
              a.isGliding = false;
            }
          }

          if (flightPattern === 'vFormation') {
            const rank = Math.ceil(i / 2);
            const side = i === 0 ? 0 : i % 2 === 1 ? 1 : -1;
            const spacing = Math.max(1.35, cfg.critterSize * 3.1);
            const slotX =
              vLeadX - vFwdX * rank * spacing * 0.92 + vRightX * side * rank * spacing * 0.85;
            const slotZ =
              vLeadZ - vFwdZ * rank * spacing * 0.92 + vRightZ * side * rank * spacing * 0.85;
            const slotY = vLeadY + Math.sin(this.elapsed * 1.4 + a.phase) * 0.22;

            // Wrap cleanly if leader wrapped across directional bounds
            if (Math.hypot(slotX - a.x, slotZ - a.z) > radius * 1.9) {
              a.x = slotX;
              a.y = slotY;
              a.z = slotZ;
            } else {
              const sdx = slotX - a.x;
              const sdy = slotY - a.y;
              const sdz = slotZ - a.z;
              a.vx = THREE.MathUtils.damp(a.vx, vFwdX * maxSpeed + sdx * 2.4, 4.5, dt);
              a.vy = THREE.MathUtils.damp(a.vy, sdy * 2.6, 4.0, dt);
              a.vz = THREE.MathUtils.damp(a.vz, vFwdZ * maxSpeed + sdz * 2.4, 4.5, dt);
            }
          } else if (flightPattern === 'circle') {
            const orbitR = Math.max(2.5, radius * (0.55 + (a.colorMix * 0.4)));
            const omega = (maxSpeed / orbitR) * (i % 2 === 0 ? 1 : 0.92);
            a.orbitAngle += omega * dt;
            const tx = Math.cos(a.orbitAngle) * orbitR;
            const tz = Math.sin(a.orbitAngle) * orbitR;
            const ty = a.orbitAlt + Math.sin(this.elapsed * 0.6 + a.phase) * 0.9;
            const tangX = -Math.sin(a.orbitAngle) * maxSpeed;
            const tangZ = Math.cos(a.orbitAngle) * maxSpeed;
            a.vx = THREE.MathUtils.damp(a.vx, tangX + (tx - a.x) * 1.5, 3.6, dt);
            a.vy = THREE.MathUtils.damp(a.vy, (ty - a.y) * 1.4, 3.0, dt);
            a.vz = THREE.MathUtils.damp(a.vz, tangZ + (tz - a.z) * 1.5, 3.6, dt);
          } else if (flightPattern === 'flock') {
            // Cohesive Boids flock (separation + alignment + cohesion)
            let sepX = 0;
            let sepY = 0;
            let sepZ = 0;
            const sepDist = Math.max(1.2, cfg.critterSize * 2.8);
            for (let j = 0; j < this.critters.length; j++) {
              if (j === i) continue;
              const o = this.critters[j];
              if (o.birdState !== 'flying') continue;
              const ox = a.x - o.x;
              const oy = a.y - o.y;
              const oz = a.z - o.z;
              const dSq = ox * ox + oy * oy + oz * oz;
              if (dSq > 0.0001 && dSq < sepDist * sepDist) {
                const inv = 1 / Math.sqrt(dSq);
                const push = (sepDist - Math.sqrt(dSq)) * inv;
                sepX += ox * push;
                sepY += oy * push;
                sepZ += oz * push;
              }
            }
            a.vx += sepX * 5.2 * dt;
            a.vy += sepY * 3.8 * dt;
            a.vz += sepZ * 5.2 * dt;

            if (flyingCount > 1) {
              a.vx += (flockCx - a.x) * 0.75 * dt + (flockVx - a.vx) * 1.4 * dt;
              a.vy += (flockCy - a.y) * 0.65 * dt;
              a.vz += (flockCz - a.z) * 0.75 * dt + (flockVz - a.vz) * 1.4 * dt;
            }

            if (flightMode === 'directional') {
              a.vx += (dirX * maxSpeed - a.vx) * 1.8 * dt;
              a.vz += (dirZ * maxSpeed - a.vz) * 1.8 * dt;
              a.vy += Math.sin(this.elapsed * 1.5 + a.phase) * 0.6 * dt;
            } else {
              // Gentle flock wheeling inside roam radius
              a.vx += (-a.z * 0.35 + Math.sin(this.elapsed * 0.9 + a.phase) * erratic * 2.2) * dt;
              a.vz += (a.x * 0.35 + Math.cos(this.elapsed * 0.8 + a.phase) * erratic * 2.2) * dt;
              a.vy += (-a.y * 0.55 + Math.sin(this.elapsed * 1.1 + a.phase) * 0.9) * dt;
            }
          } else {
            // 'wander' free flight
            if (flightMode === 'directional') {
              a.vx += (dirX * maxSpeed - a.vx) * 1.6 * dt + Math.sin(this.elapsed * 1.8 + a.phase) * erratic * 2.4 * dt;
              a.vz += (dirZ * maxSpeed - a.vz) * 1.6 * dt + Math.cos(this.elapsed * 1.6 + a.phase) * erratic * 2.4 * dt;
              a.vy += (-a.y * 0.4 + Math.sin(this.elapsed * 1.3 + a.phase) * 1.1) * dt;
            } else {
              const dx = a.tx - a.x;
              const dy = a.ty - a.y;
              const dz = a.tz - a.z;
              const distSq = dx * dx + dy * dy + dz * dz;
              if (distSq < 1.2 || Math.random() < dt * (0.28 + erratic * 0.85)) {
                const ang = Math.random() * Math.PI * 2;
                const r = (0.25 + Math.random() * 0.75) * radius;
                a.tx = Math.cos(ang) * r;
                a.ty = (Math.random() - 0.5) * maxH;
                a.tz = Math.sin(ang) * r;
              }
              const invD = distSq > 0.001 ? 1 / Math.sqrt(distSq) : 0;
              a.vx += dx * invD * maxSpeed * 1.9 * dt;
              a.vy += dy * invD * maxSpeed * 1.2 * dt;
              a.vz += dz * invD * maxSpeed * 1.9 * dt;
            }
          }

          // Directional boundary wrap vs local radius leash
          if (flightMode === 'directional' && flightPattern !== 'vFormation') {
            const along = a.x * dirX + a.z * dirZ;
            const lat = a.x * rightX + a.z * rightZ;
            const wrapSpan = radius * 1.6;
            if (along > wrapSpan) {
              a.x -= dirX * wrapSpan * 2;
              a.z -= dirZ * wrapSpan * 2;
            }
            if (Math.abs(lat) > radius * 0.95) {
              const pull = (Math.abs(lat) - radius * 0.95) * Math.sign(lat) * 2.8 * dt;
              a.vx -= rightX * pull;
              a.vz -= rightZ * pull;
            }
          } else if (flightPattern !== 'vFormation') {
            const curR = Math.hypot(a.x, a.z);
            if (curR > radius) {
              const pull = (curR - radius) * 3.4 * dt;
              a.vx -= (a.x / curR) * pull;
              a.vz -= (a.z / curR) * pull;
            }
          }

          // Maintain graceful cruise speed (birds stall if too slow)
          const spd = Math.hypot(a.vx, a.vy, a.vz);
          const minCruise = maxSpeed * 0.58;
          if (spd > maxSpeed) {
            const f = maxSpeed / spd;
            a.vx *= f;
            a.vy *= f;
            a.vz *= f;
          } else if (spd < minCruise && spd > 0.01) {
            const f = minCruise / spd;
            a.vx *= f;
            a.vy *= f;
            a.vz *= f;
          }

          a.x += a.vx * dt;
          a.y += a.vy * dt;
          a.z += a.vz * dt;

          // Keep flying birds comfortably above ground
          const minFlyY = groundLocalY + 0.85;
          if (a.y < minFlyY) {
            a.y = minFlyY;
            a.vy = Math.abs(a.vy) * 0.6 + 0.5;
          }
          if (a.y > maxH) {
            a.vy -= (a.y - maxH) * 2.0 * dt;
          }

          // Natural flap-and-glide rhythm for birds (longer soaring glides in circle mode)
          a.glideTimer -= dt;
          if (a.glideTimer <= 0) {
            a.isGliding = !a.isGliding;
            if (a.isGliding) {
              a.glideTimer =
                flightPattern === 'circle'
                  ? 1.8 + Math.random() * 2.4
                  : 0.75 + Math.random() * 1.15;
            } else {
              a.glideTimer =
                flightPattern === 'circle'
                  ? 0.9 + Math.random() * 1.0
                  : 1.4 + Math.random() * 2.0;
            }
          }
          // Climb forces active flapping
          if (a.vy > 0.45) a.isGliding = false;
        }
      } else if (isDragonfly) {
        // Dragonfly dart-and-hover water-skimming flight
        a.glideTimer -= dt;
        if (a.glideTimer <= 0) {
          a.isGliding = !a.isGliding; // isGliding = mid-air hover pause
          if (a.isGliding) {
            a.glideTimer = 0.8 + Math.random() * 1.4;
          } else {
            a.glideTimer = 0.45 + Math.random() * 0.75;
            const ang = Math.random() * Math.PI * 2;
            const r = (0.2 + Math.random() * 0.78) * radius;
            a.tx = Math.cos(ang) * r;
            a.tz = Math.sin(ang) * r;
            a.ty = (Math.random() - 0.5) * maxH * 0.85;
          }
        }

        if (a.isGliding) {
          // Steady mid-air hover with delicate micro-drift
          a.vx = THREE.MathUtils.damp(a.vx, 0, 8.5, dt);
          a.vy = THREE.MathUtils.damp(a.vy, Math.sin(this.elapsed * 3.1 + a.phase) * 0.08, 7.5, dt);
          a.vz = THREE.MathUtils.damp(a.vz, 0, 8.5, dt);
          a.x += a.vx * dt;
          a.y += a.vy * dt;
          a.z += a.vz * dt;
        } else {
          // Crisp rapid dart toward water-skim waypoint
          const dx = a.tx - a.x;
          const dy = a.ty - a.y;
          const dz = a.tz - a.z;
          const d = Math.hypot(dx, dy, dz);
          if (d < 0.45) {
            a.isGliding = true;
            a.glideTimer = 0.9 + Math.random() * 1.2;
          } else {
            const invD = 1 / d;
            a.vx = THREE.MathUtils.damp(a.vx, dx * invD * maxSpeed * 1.35, 9.5, dt);
            a.vy = THREE.MathUtils.damp(a.vy, dy * invD * maxSpeed * 0.9, 8.0, dt);
            a.vz = THREE.MathUtils.damp(a.vz, dz * invD * maxSpeed * 1.35, 9.5, dt);
          }
          a.x += a.vx * dt;
          a.y += a.vy * dt;
          a.z += a.vz * dt;
        }
        const curR = Math.hypot(a.x, a.z);
        if (curR > radius) {
          a.x *= radius / curR;
          a.z *= radius / curR;
        }
        const minY = groundLocalY + 0.16;
        if (a.y < minY) {
          a.y = minY;
          a.vy = Math.abs(a.vy) * 0.4;
        }
      } else if (isButterfly && cfg.landingEnabled && a.birdState === 'landed') {
        // Brief flower-nectaring rest pause
        a.stateTimer -= dt;
        a.vx = 0;
        a.vy = 0;
        a.vz = 0;
        if (a.stateTimer <= 0) {
          a.birdState = 'flying';
          a.landCooldown = 4.5 + Math.random() * 7.0;
          a.vy = 0.55;
        }
      } else {
        // Non-bird insects (butterflies, moths, fireflies, bees, flies)
        if (isButterfly && cfg.landingEnabled) {
          a.landCooldown -= dt;
          if (a.landCooldown <= 0 && a.y < groundLocalY + 0.95 && Math.random() < dt * 0.45) {
            a.birdState = 'landed';
            a.stateTimer = 1.6 + Math.random() * 2.2;
          }
        }
        const dx = a.tx - a.x;
        const dy = a.ty - a.y;
        const dz = a.tz - a.z;
        const distSq = dx * dx + dy * dy + dz * dz;
        if (distSq < 0.35 || Math.random() < dt * (isFirefly ? 0.32 : 0.45 + erratic * 1.6)) {
          const ang = Math.random() * Math.PI * 2;
          const r = Math.cbrt(Math.random()) * radius;
          a.tx = Math.cos(ang) * r;
          a.ty = (Math.random() - 0.5) * maxH;
          a.tz = Math.sin(ang) * r;
        }

        const invD = distSq > 0.001 ? 1 / Math.sqrt(distSq) : 0;
        const steer = isFirefly ? 1.5 : 2.4 + erratic * 3.2;
        a.vx += dx * invD * maxSpeed * steer * dt;
        a.vy += dy * invD * maxSpeed * steer * 0.7 * dt;
        a.vz += dz * invD * maxSpeed * steer * dt;

        a.vx += -a.z * (isFirefly ? 0.25 : 0.55) * dt;
        a.vz += a.x * (isFirefly ? 0.25 : 0.55) * dt;

        if (isButterfly) {
          // Buoyant figure-8 / petal-weave meadow motion
          a.vx += Math.sin(this.elapsed * 2.7 + a.phase * 2.1) * maxSpeed * 1.15 * dt;
          a.vz += Math.cos(this.elapsed * 2.3 + a.phase * 1.7) * maxSpeed * 1.15 * dt;
          a.vy += Math.sin(this.elapsed * 3.2 + a.phase) * maxSpeed * 0.55 * dt;
        } else if (cfg.preset === 'beesChasing') {
          // Aggressive surging chase pulses toward outer perimeter & back
          const lunge = Math.sin(this.elapsed * 2.4 + a.phase * 1.3);
          a.vx += (Math.cos(a.orbitAngle + this.elapsed * 1.6) * lunge + Math.sin(this.elapsed * 7.2 + a.phase) * erratic) * maxSpeed * 2.6 * dt;
          a.vz += (Math.sin(a.orbitAngle + this.elapsed * 1.6) * lunge + Math.cos(this.elapsed * 6.8 + a.phase) * erratic) * maxSpeed * 2.6 * dt;
          a.vy += Math.sin(this.elapsed * 5.2 + a.phase) * maxSpeed * 1.4 * dt;
        } else if (cfg.preset === 'beesHive') {
          // Cohesive swirling orbit tightly centered around the hive
          const orbitSpeed = 2.4;
          a.vx += (-a.z * orbitSpeed + Math.sin(this.elapsed * 5.0 + a.phase) * erratic) * dt;
          a.vz += (a.x * orbitSpeed + Math.cos(this.elapsed * 4.7 + a.phase) * erratic) * dt;
          a.vy += Math.sin(this.elapsed * 3.8 + a.phase) * 0.9 * dt;
        } else if (erratic > 0.05) {
          a.vx += Math.sin(this.elapsed * 5.7 + a.phase * 3.1) * erratic * maxSpeed * 2.2 * dt;
          a.vy += Math.cos(this.elapsed * 6.3 + a.phase * 2.3) * erratic * maxSpeed * 1.4 * dt;
          a.vz += Math.cos(this.elapsed * 5.1 + a.phase * 4.1) * erratic * maxSpeed * 2.2 * dt;
        }

        const curR = Math.hypot(a.x, a.z);
        if (curR > radius) {
          const pull = (curR - radius) * 4.2 * dt;
          a.vx -= (a.x / curR) * pull;
          a.vz -= (a.z / curR) * pull;
        }

        const spd = Math.hypot(a.vx, a.vy, a.vz);
        if (spd > maxSpeed) {
          const f = maxSpeed / spd;
          a.vx *= f;
          a.vy *= f;
          a.vz *= f;
        }

        a.x += a.vx * dt;
        a.y += a.vy * dt;
        a.z += a.vz * dt;

        const minY = groundLocalY + 0.22;
        if (a.y < minY) {
          a.y = minY;
          a.vy = Math.abs(a.vy) * 0.5;
        }
      }

      // Advance wingbeat phase monotonically & compute symmetric flap angle!
      const isActivelyFlapping = !(
        (isBird && (a.isGliding || a.birdState === 'landed')) ||
        (isButterfly && a.birdState === 'landed')
      );
      if (isActivelyFlapping) {
        a.wingPhase += dt * cfg.flutterSpeed * flapRateMul;
      } else if (isBird && a.isGliding) {
        // Settle gently toward flat/slight-dihedral glide angle
        const targetGlide = Math.PI * 0.06;
        a.wingPhase = THREE.MathUtils.damp(Math.sin(a.wingPhase), Math.sin(targetGlide), 6, dt);
      }

      let flapAngle: number;
      if (wingFoldBlend > 0.5) {
        flapAngle = -1.18;
      } else if (isButterfly && a.birdState === 'landed') {
        // Slowly fan wings open & closed while resting on a wildflower
        flapAngle = 0.65 + Math.sin(this.elapsed * 2.2 + a.phase) * 0.42;
      } else if (isBird && a.isGliding) {
        flapAngle = 0.14;
      } else if (isButterfly) {
        // Butterflies lift wings high above back (+1.0) and sweep gently below horizontal (-0.55)
        const s = Math.sin(a.wingPhase);
        flapAngle = (s * 0.8 + 0.22) * flapAmpRad;
      } else {
        flapAngle = Math.sin(a.wingPhase) * flapAmpRad;
      }

      // Subtle vertical bob synced to butterfly downstroke
      const bodyBobY = isButterfly && a.birdState !== 'landed' ? -Math.sin(a.wingPhase) * sz * 0.16 : 0;

      // Smooth bank angle into turns (for birds, butterflies & dragonflies)
      const turnCross = prevVx * a.vz - prevVz * a.vx;
      const targetBank =
        wingFoldBlend > 0.5 || (isButterfly && a.birdState === 'landed')
          ? 0
          : THREE.MathUtils.clamp(turnCross * (isBird ? 0.22 : isDragonfly ? 0.18 : 0.12), -0.52, 0.52);
      a.bankAngle = THREE.MathUtils.damp(a.bankAngle, targetBank, 6.5, dt);

      // Compute clean upright yaw/pitch/bank orientation
      const horizSpd = Math.hypot(a.vx, a.vz);
      if (horizSpd > 0.05) {
        a.headingYaw = Math.atan2(a.vx, a.vz);
      }
      const pitch =
        wingFoldBlend > 0.5
          ? -0.06
          : isDragonfly
          ? THREE.MathUtils.clamp(-Math.atan2(a.vy, Math.max(0.6, horizSpd)) * 0.35, -0.25, 0.25)
          : THREE.MathUtils.clamp(-Math.atan2(a.vy, Math.max(0.4, horizSpd)) * 0.65, -0.55, 0.55);

      _euler.set(pitch, a.headingYaw, a.bankAngle, 'YXZ');
      _quat.setFromEuler(_euler);

      const bodyScale = isFirefly ? sz * 0.62 : isButterfly ? sz * 0.82 : sz;
      _dummy.position.set(a.x, a.y + bodyBobY, a.z);
      _dummy.quaternion.copy(_quat);
      _dummy.scale.setScalar(bodyScale);
      _dummy.updateMatrix();
      this.critterBodyMesh.setMatrixAt(i, _dummy.matrix);

      // True symmetric Left & Right wing flapping around body centerline (+Z)!
      const wingScale = isBird
        ? sz * 1.15
        : isDragonfly
        ? sz * 1.18
        : isFirefly
        ? sz * 0.65
        : isButterfly
        ? sz * 0.96
        : sz * 1.2;
      const wingOffsetY = isBird ? sz * 0.08 : isDragonfly ? sz * 0.035 : sz * 0.03;
      const wingTuckScaleX = wingFoldBlend > 0.5 ? wingScale * 0.45 : wingScale;
      const wingFoldPitchY = wingFoldBlend > 0.5 ? 0.35 : 0;

      // Right wing
      _euler.set(0, -wingFoldPitchY, flapAngle, 'YXZ');
      _wingQuat.setFromEuler(_euler);
      _dummy.position.set(a.x, a.y + bodyBobY + wingOffsetY, a.z);
      _dummy.quaternion.copy(_quat).multiply(_wingQuat);
      _dummy.scale.set(wingTuckScaleX, wingScale, wingScale);
      _dummy.updateMatrix();
      this.critterRightWingMesh.setMatrixAt(i, _dummy.matrix);

      // Left wing
      _euler.set(0, wingFoldPitchY, -flapAngle, 'YXZ');
      _wingQuat.setFromEuler(_euler);
      _dummy.position.set(a.x, a.y + bodyBobY + wingOffsetY, a.z);
      _dummy.quaternion.copy(_quat).multiply(_wingQuat);
      _dummy.scale.set(wingTuckScaleX, wingScale, wingScale);
      _dummy.updateMatrix();
      this.critterLeftWingMesh.setMatrixAt(i, _dummy.matrix);

      if (glowOffsets && glowScales && glowColors) {
        let pulse = 0.72 + Math.sin(this.elapsed * 4.5 + a.glowPhase) * 0.22;
        if (isFirefly) {
          // Natural asynchronous warm pulsing glow (smooth lantern rise & slow fade)
          const cycle = (this.elapsed * 0.58 + a.glowPhase) % (Math.PI * 2);
          const wave = Math.max(0, Math.sin(cycle));
          pulse = 0.14 + Math.pow(wave, 2.4) * 0.92;
        }
        const tailOffset = isFirefly ? -sz * 0.12 : 0;
        const gx = a.x + Math.sin(a.headingYaw) * tailOffset;
        const gz = a.z + Math.cos(a.headingYaw) * tailOffset;
        const gSz = (isFirefly ? sz * 2.35 : sz * 3.4) * (0.68 + pulse * 0.52);
        _colMix.copy(_colStart).lerp(_colEnd, a.colorMix);

        glowOffsets[i * 3] = gx;
        glowOffsets[i * 3 + 1] = a.y + bodyBobY - sz * 0.01;
        glowOffsets[i * 3 + 2] = gz;
        glowScales[i * 2] = gSz;
        glowScales[i * 2 + 1] = gSz;
        glowColors[i * 4] = _colMix.r;
        glowColors[i * 4 + 1] = _colMix.g;
        glowColors[i * 4 + 2] = _colMix.b;
        glowColors[i * 4 + 3] = pulse;
      }
    }

    this.critterBodyMesh.instanceMatrix.needsUpdate = true;
    this.critterLeftWingMesh.instanceMatrix.needsUpdate = true;
    this.critterRightWingMesh.instanceMatrix.needsUpdate = true;
    if (this.critterGlowOffset && this.critterGlowScale && this.critterGlowColor) {
      this.critterGlowOffset.needsUpdate = true;
      this.critterGlowScale.needsUpdate = true;
      this.critterGlowColor.needsUpdate = true;
    }
  }

  public dispose(): void {
    this.clearPools();
    if (this.beacon) {
      this.group.remove(this.beacon);
      this.beacon.traverse((obj) => {
        const mesh = obj as THREE.Mesh;
        if (mesh.geometry) mesh.geometry.dispose();
        if (mesh.material) {
          if (Array.isArray(mesh.material)) mesh.material.forEach((m) => m.dispose());
          else mesh.material.dispose();
        }
      });
    }
  }
}

export function buildFxEmitterFallbackGroup(entityId: string, config?: FxEmitterConfig): THREE.Group {
  const g = new THREE.Group();
  g.userData.entityId = entityId;
  const meta = getFxPresetMeta(config?.preset ?? 'fire');
  g.add(buildEditorBeacon(meta.accentHex));
  return g;
}
