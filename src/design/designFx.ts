import type { MotionKey, MotionSpec } from './designTypes';

const enc = (svg: string) => `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;

function noise(freq: string, octaves: number, seed: number, rgb: [number, number, number], mult: number, offset: number, size = 320): string {
  const [r, g, b] = rgb;
  return enc(
    `<svg xmlns='http://www.w3.org/2000/svg' width='${size}' height='${size}'><filter id='n' x='0' y='0' width='100%' height='100%'><feTurbulence type='fractalNoise' baseFrequency='${freq}' numOctaves='${octaves}' seed='${seed}' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 ${r} 0 0 0 0 ${g} 0 0 0 0 ${b} ${mult} 0 0 0 ${offset}'/></filter><rect width='100%' height='100%' filter='url(#n)'/></svg>`,
  );
}

export interface TextureDef {
  id: string;
  label: string;
  swatch: string;
  image: string;
  size: string;
  blend?: string;
}

export const TEXTURES: TextureDef[] = [
  { id: 'none', label: 'None', swatch: '#3a4a43', image: '', size: 'auto' },
  {
    id: 'wood',
    label: 'Weathered wood',
    swatch: '#8a6a45',
    image: `${noise('0.012 0.45', 3, 4, [0.12, 0.07, 0.03], 2.4, -0.55)}, repeating-linear-gradient(92deg, #a98258 0 5px, #8a6a45 5px 11px, #9b7750 11px 14px, #7a5a3a 14px 21px)`,
    size: '320px 320px, auto',
  },
  {
    id: 'bark',
    label: 'Tree bark',
    swatch: '#5a4632',
    image: `${noise('0.02 0.3', 4, 9, [0.05, 0.03, 0.01], 3, -0.7)}, repeating-linear-gradient(88deg, #6b5238 0 6px, #4a382a 6px 10px, #5d4733 10px 17px)`,
    size: '320px 320px, auto',
  },
  {
    id: 'stone',
    label: 'Carved stone',
    swatch: '#8d918e',
    image: `${noise('0.035', 5, 2, [0.1, 0.1, 0.1], 2.6, -0.8)}, linear-gradient(160deg, #b2b6b1, #7e8380 55%, #a1a5a0)`,
    size: '260px 260px, auto',
  },
  {
    id: 'moss',
    label: 'Mossy stone',
    swatch: '#6f8a5a',
    image: `${noise('0.05', 4, 6, [0.1, 0.25, 0.05], 3, -0.9)}, linear-gradient(160deg, #8f9b86, #627657 60%, #7f9470)`,
    size: '240px 240px, auto',
  },
  {
    id: 'rust',
    label: 'Rusted iron',
    swatch: '#a4562a',
    image: `${noise('0.06', 4, 12, [0.25, 0.08, 0.02], 3.2, -0.85)}, linear-gradient(170deg, #c26a35, #7a3a1c 50%, #b2602f)`,
    size: '220px 220px, auto',
  },
  {
    id: 'gold',
    label: 'Gold leaf',
    swatch: '#e2b23c',
    image: 'linear-gradient(115deg, #7a520f 0%, #f7e28b 22%, #c8922a 40%, #fff2b0 55%, #b57e1d 75%, #f2d36b 100%)',
    size: 'auto',
  },
  {
    id: 'silver',
    label: 'Polished silver',
    swatch: '#c9d0d6',
    image: 'linear-gradient(110deg, #6c7680 0%, #f4f7fa 25%, #98a2ab 45%, #ffffff 58%, #8a949d 80%, #dfe5ea 100%)',
    size: 'auto',
  },
  {
    id: 'copper',
    label: 'Brushed copper',
    swatch: '#c47a4a',
    image: `${noise('0.002 0.9', 2, 3, [0.3, 0.12, 0.05], 2, -0.5, 300)}, linear-gradient(105deg, #7c3f1e, #e59a68 30%, #a4572b 55%, #f0b184 75%, #8f4a24)`,
    size: '300px 300px, auto',
  },
  {
    id: 'paper',
    label: 'Old paper',
    swatch: '#e8d9b0',
    image: `${noise('0.04', 4, 8, [0.35, 0.22, 0.08], 2, -0.6)}, linear-gradient(160deg, #f3e6bf, #dcc690)`,
    size: '260px 260px, auto',
  },
  {
    id: 'grass',
    label: 'Grassy',
    swatch: '#5c9a3c',
    image: `repeating-linear-gradient(80deg, #6fb04a 0 3px, #4d8a30 3px 7px, #82c25a 7px 9px), linear-gradient(#6fb04a, #3f7626)`,
    size: 'auto',
  },
  {
    id: 'ice',
    label: 'Crystal ice',
    swatch: '#bfeaff',
    image: `${noise('0.03', 3, 15, [1, 1, 1], 1.4, -0.45)}, linear-gradient(150deg, #f2fbff, #8fd3f4 50%, #d9f3ff)`,
    size: '240px 240px, auto',
  },
  {
    id: 'lava',
    label: 'Molten lava',
    swatch: '#ff7a1a',
    image: `${noise('0.03', 4, 21, [0.15, 0.02, 0], 2.2, -0.35)}, linear-gradient(170deg, #fff27a, #ff8a1f 40%, #c8280e 80%)`,
    size: '260px 260px, auto',
  },
  {
    id: 'chalk',
    label: 'Chalk dust',
    swatch: '#f3f1ea',
    image: `${noise('0.9', 2, 5, [0.2, 0.2, 0.2], 2.6, -0.95, 160)}, linear-gradient(#fbfaf5, #e8e5da)`,
    size: '160px 160px, auto',
  },
  {
    id: 'fabric',
    label: 'Stitched cloth',
    swatch: '#c2574a',
    image: `repeating-linear-gradient(45deg, rgba(255,255,255,0.12) 0 2px, transparent 2px 6px), repeating-linear-gradient(-45deg, rgba(0,0,0,0.12) 0 2px, transparent 2px 6px), linear-gradient(#c2574a, #9c3d33)`,
    size: 'auto',
  },
  {
    id: 'galaxy',
    label: 'Starry night',
    swatch: '#3a2a78',
    image: `radial-gradient(circle at 20% 30%, rgba(255,255,255,0.9) 0 1px, transparent 2px), radial-gradient(circle at 70% 60%, rgba(255,255,255,0.8) 0 1px, transparent 2px), radial-gradient(circle at 45% 80%, rgba(255,230,160,0.9) 0 1.5px, transparent 2.5px), linear-gradient(160deg, #1a1c5a, #5a2f8f 55%, #1d3d7a)`,
    size: '70px 70px, 90px 90px, 110px 110px, auto',
  },
];

export const TEXTURE_BY_ID = new Map(TEXTURES.map((t) => [t.id, t]));

export interface ParticleDef {
  id: string;
  label: string;
  color: string;
  shape: 'glow' | 'star' | 'flake' | 'leaf' | 'bubble' | 'ember' | 'streak' | 'petal';
  motion: 'firefly' | 'fall' | 'rise' | 'twinkle' | 'drift' | 'rain';
  size: [number, number];
  dur: [number, number];
}

export const PARTICLES: ParticleDef[] = [
  { id: 'none', label: 'None', color: '#ffffff', shape: 'glow', motion: 'drift', size: [4, 6], dur: [6, 9] },
  { id: 'fireflies', label: 'Fireflies', color: '#d8ff6a', shape: 'glow', motion: 'firefly', size: [5, 9], dur: [7, 13] },
  { id: 'sparkles', label: 'Sparkles', color: '#fff3b0', shape: 'star', motion: 'twinkle', size: [8, 16], dur: [1.6, 3.2] },
  { id: 'snow', label: 'Snowfall', color: '#ffffff', shape: 'flake', motion: 'fall', size: [3, 8], dur: [5, 10] },
  { id: 'embers', label: 'Rising embers', color: '#ff9b3a', shape: 'ember', motion: 'rise', size: [3, 6], dur: [3, 6] },
  { id: 'bubbles', label: 'Bubbles', color: '#bfe9ff', shape: 'bubble', motion: 'rise', size: [8, 20], dur: [5, 9] },
  { id: 'leaves', label: 'Falling leaves', color: '#d98a2b', shape: 'leaf', motion: 'fall', size: [9, 16], dur: [6, 11] },
  { id: 'petals', label: 'Blossom petals', color: '#ffb7d0', shape: 'petal', motion: 'fall', size: [8, 14], dur: [6, 11] },
  { id: 'stars', label: 'Twinkling stars', color: '#ffffff', shape: 'star', motion: 'twinkle', size: [5, 11], dur: [1.2, 2.8] },
  { id: 'dust', label: 'Dust motes', color: '#f3e3b8', shape: 'glow', motion: 'drift', size: [2, 4], dur: [9, 16] },
  { id: 'rain', label: 'Rain', color: '#a9d3ff', shape: 'streak', motion: 'rain', size: [1, 2], dur: [0.6, 1.1] },
];

export const PARTICLE_BY_ID = new Map(PARTICLES.map((p) => [p.id, p]));

const K = (t: number, over: Partial<MotionKey> = {}): MotionKey => ({ t, x: 0, y: 0, scale: 1, rotate: 0, opacity: 1, blur: 0, ...over });

export interface MotionPreset {
  id: string;
  label: string;
  duration: number;
  loop: boolean;
  easing: MotionSpec['easing'];
  keys: MotionKey[];
}

export const MOTION_PRESETS: MotionPreset[] = [
  { id: 'fade-up', label: 'Fade up', duration: 1.2, loop: false, easing: 'ease', keys: [K(0, { y: 36, opacity: 0 }), K(100)] },
  { id: 'slide-left', label: 'Slide from left', duration: 1.1, loop: false, easing: 'ease', keys: [K(0, { x: -120, opacity: 0 }), K(100)] },
  { id: 'slide-right', label: 'Slide from right', duration: 1.1, loop: false, easing: 'ease', keys: [K(0, { x: 120, opacity: 0 }), K(100)] },
  { id: 'zoom-out', label: 'Zoom out of focus', duration: 1.6, loop: false, easing: 'ease', keys: [K(0, { scale: 1.6, opacity: 0, blur: 14 }), K(100)] },
  { id: 'pop', label: 'Pop in', duration: 0.8, loop: false, easing: 'spring', keys: [K(0, { scale: 0.4, opacity: 0 }), K(100)] },
  { id: 'drop', label: 'Drop and settle', duration: 1.1, loop: false, easing: 'spring', keys: [K(0, { y: -90, opacity: 0 }), K(100)] },
  { id: 'swing', label: 'Swing in', duration: 1.4, loop: false, easing: 'ease', keys: [K(0, { rotate: -14, y: -20, opacity: 0 }), K(55, { rotate: 6, opacity: 1 }), K(100)] },
  { id: 'breathe', label: 'Breathe', duration: 4, loop: true, easing: 'ease-in-out', keys: [K(0), K(50, { scale: 1.045 }), K(100)] },
  { id: 'drift', label: 'Drift about', duration: 9, loop: true, easing: 'ease-in-out', keys: [K(0), K(25, { x: 10, y: -8, rotate: 0.8 }), K(50, { x: -6, y: -14 }), K(75, { x: -12, y: -4, rotate: -0.8 }), K(100)] },
  { id: 'flicker', label: 'Candle flicker', duration: 2.4, loop: true, easing: 'linear', keys: [K(0), K(12, { opacity: 0.8 }), K(24), K(41, { opacity: 0.65 }), K(52), K(70, { opacity: 0.88 }), K(100)] },
];

export const MOTION_BY_ID = new Map(MOTION_PRESETS.map((m) => [m.id, m]));

export function motionFromPreset(id: string, run = 0): MotionSpec | null {
  const m = MOTION_BY_ID.get(id);
  if (!m) return null;
  return { preset: m.id, duration: m.duration, delay: 0, loop: m.loop, easing: m.easing, keys: m.keys.map((k) => ({ ...k })), run };
}

const EASING_CSS: Record<MotionSpec['easing'], string> = {
  ease: 'cubic-bezier(0.25, 0.8, 0.25, 1)',
  linear: 'linear',
  'ease-in-out': 'ease-in-out',
  spring: 'cubic-bezier(0.34, 1.56, 0.64, 1)',
};

export function motionToKeyframes(spec: MotionSpec): { frames: Keyframe[]; options: KeyframeAnimationOptions } {
  const keys = [...spec.keys].sort((a, b) => a.t - b.t);
  const frames: Keyframe[] = keys.map((k) => ({
    offset: Math.max(0, Math.min(1, k.t / 100)),
    transform: `translate(${k.x}px, ${k.y}px) rotate(${k.rotate}deg) scale(${k.scale})`,
    opacity: k.opacity,
    filter: k.blur > 0 ? `blur(${k.blur}px)` : 'blur(0px)',
  }));
  return {
    frames,
    options: {
      duration: Math.max(0.1, spec.duration) * 1000,
      delay: Math.max(0, spec.delay) * 1000,
      iterations: spec.loop ? Infinity : 1,
      easing: EASING_CSS[spec.easing] ?? 'ease',
      fill: 'both',
    },
  };
}

export const ROUGH_FILTER_IDS = [
  { id: 'dz-rough-1', scale: 2.5, freq: 0.04 },
  { id: 'dz-rough-2', scale: 4, freq: 0.05 },
  { id: 'dz-rough-3', scale: 6, freq: 0.06 },
  { id: 'dz-rough-4', scale: 9, freq: 0.07 },
  { id: 'dz-rough-5', scale: 13, freq: 0.08 },
];

export const roughFilter = (rough: number): string | undefined => {
  if (rough <= 0) return undefined;
  const idx = Math.max(0, Math.min(4, Math.ceil(rough / 2) - 1));
  return `url(#${ROUGH_FILTER_IDS[idx].id})`;
};
