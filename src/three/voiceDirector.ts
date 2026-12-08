import * as THREE from 'three';

/** Mouth shape described with the six morph channels the mouth animator understands. */
export interface MouthShape {
  openAh: number;
  roundOo: number;
  wideEe: number;
  close: number;
  smile: number;
  snarl: number;
  /** Teeth reveal only; moves teeth without bending the lips */
  teeth: number;
  /** Tiny circle lips, like whistling or saying "wow" (0..1) */
  pursed?: number;
  /** Upper teeth slide: -1 tucked up out of sight, +1 dropped down */
  upperTeeth?: number;
  /** Lower teeth slide: -1 lowered out of sight, +1 raised */
  lowerTeeth?: number;
  /** Upper teeth depth: -1 tucked back, +1 pushed forward */
  upperTeethDepth?: number;
  /** Lower teeth depth: -1 tucked back, +1 pushed forward */
  lowerTeethDepth?: number;
  /** Upper teeth height: -1 short, +1 tall */
  upperTeethThickness?: number;
  /** Lower teeth height: -1 short, +1 tall */
  lowerTeethThickness?: number;
  /** Tongue: -1 thin, +1 thick */
  tongueWidth?: number;
  /** Tongue: -1 pulled in, +1 poking out */
  tongueOut?: number;
  /** Tongue body: -1 down, +1 up */
  tongueLift?: number;
  /** Tongue tip only: -1 down, +1 up */
  tongueTip?: number;
}

export interface MouthSliderDef {
  key: keyof MouthShape;
  label: string;
  hint: string;
  group: 'Lips and jaw' | 'Teeth' | 'Tongue';
  min: number;
  max: number;
  lo?: string;
  hi?: string;
}

export const MOUTH_SHAPE_KEYS: MouthSliderDef[] = [
  { key: 'openAh', label: 'Jaw open', hint: 'How far the jaw drops. Zero is shut.', group: 'Lips and jaw', min: 0, max: 1.4 },
  { key: 'close', label: 'Lips pressed', hint: 'Pressed shut, like m, b, p. Closes the mouth completely.', group: 'Lips and jaw', min: 0, max: 1 },
  { key: 'roundOo', label: 'Round lips', hint: 'Pucker, like oo and oh', group: 'Lips and jaw', min: 0, max: 1.4 },
  { key: 'pursed', label: 'Pursed lips', hint: 'Top and bottom lips small and curled in to a tiny circle, like whistling or wow', group: 'Lips and jaw', min: 0, max: 1 },
  { key: 'wideEe', label: 'Wide lips', hint: 'Stretch sideways, like ee', group: 'Lips and jaw', min: 0, max: 1.4 },
  { key: 'smile', label: 'Smile corners', hint: 'Pull the corners up', group: 'Lips and jaw', min: 0, max: 1.4 },
  { key: 'snarl', label: 'Upper lip curve', hint: 'Left: curls in and down, for a big O. Right: lifts and flares, like f and v', group: 'Lips and jaw', min: -1, max: 1, lo: 'Curl down', hi: 'Lift up' },
  { key: 'teeth', label: 'Part the teeth', hint: 'Opens the teeth only. The lips stay put', group: 'Teeth', min: 0, max: 1.4 },
  { key: 'upperTeeth', label: 'Upper teeth', hint: 'Slide the top teeth up to hide them, or down to show them', group: 'Teeth', min: -1, max: 1, lo: 'Hidden', hi: 'Dropped' },
  { key: 'lowerTeeth', label: 'Lower teeth', hint: 'Slide the bottom teeth down to hide them, or up to show them', group: 'Teeth', min: -1, max: 1, lo: 'Hidden', hi: 'Raised' },
  { key: 'upperTeethDepth', label: 'Upper teeth depth', hint: 'Push the top teeth back inside the mouth or forward past the lip', group: 'Teeth', min: -1, max: 1, lo: 'Back', hi: 'Forward' },
  { key: 'lowerTeethDepth', label: 'Lower teeth depth', hint: 'Push the bottom teeth back inside the mouth or forward past the lip', group: 'Teeth', min: -1, max: 1, lo: 'Back', hi: 'Forward' },
  { key: 'upperTeethThickness', label: 'Upper teeth thickness', hint: 'Make the top teeth shorter or taller. The gum line stays put', group: 'Teeth', min: -1, max: 1, lo: 'Short', hi: 'Tall' },
  { key: 'lowerTeethThickness', label: 'Lower teeth thickness', hint: 'Make the bottom teeth shorter or taller. The gum line stays put', group: 'Teeth', min: -1, max: 1, lo: 'Short', hi: 'Tall' },
  { key: 'tongueWidth', label: 'Tongue thickness', hint: 'Thin to thick', group: 'Tongue', min: -1, max: 1, lo: 'Thin', hi: 'Thick' },
  { key: 'tongueOut', label: 'Tongue in or out', hint: 'Pull the tongue back or poke it out', group: 'Tongue', min: -1, max: 1, lo: 'In', hi: 'Out' },
  { key: 'tongueLift', label: 'Tongue up or down', hint: 'Raise or lower the whole tongue', group: 'Tongue', min: -1, max: 1, lo: 'Down', hi: 'Up' },
  { key: 'tongueTip', label: 'Tongue tip only', hint: 'Curl just the tip up or down', group: 'Tongue', min: -1, max: 1, lo: 'Tip down', hi: 'Tip up' },
];

export const NEUTRAL_MOUTH: MouthShape = {
  openAh: 0, roundOo: 0, wideEe: 0, close: 0, smile: 0, snarl: 0, teeth: 0,
  pursed: 0, upperTeeth: 0, lowerTeeth: 0, upperTeethDepth: 0, lowerTeethDepth: 0, upperTeethThickness: 0, lowerTeethThickness: 0, tongueWidth: 0, tongueOut: 0, tongueLift: 0, tongueTip: 0,
};

export interface Phoneme {
  id: string;
  label: string;
  /** Example sounds, shown on the library card. */
  sounds: string;
  shape: MouthShape;
  /** Made by the artist rather than shipped with the app */
  custom?: boolean;
}

/** The classic Preston Blair / Hanna-Barbera mouth chart, with the extra shapes most lip-sync tools add. */
export const PHONEME_LIBRARY: Phoneme[] = [
  { id: 'rest', label: 'Rest', sounds: 'silence', shape: { ...NEUTRAL_MOUTH } },
  { id: 'mbp', label: 'M B P', sounds: 'mom, bop, pup', shape: { ...NEUTRAL_MOUTH, openAh: 0, roundOo: 0.05, wideEe: 0, close: 1, smile: 0, snarl: 0, teeth: 0 } },
  { id: 'ai', label: 'A I', sounds: 'cat, bike, ah', shape: { ...NEUTRAL_MOUTH, openAh: 0.95, roundOo: 0, wideEe: 0.15, close: 0, smile: 0, snarl: 0, teeth: 0 } },
  { id: 'e', label: 'E', sounds: 'bed, yes, eh', shape: { ...NEUTRAL_MOUTH, openAh: 0.5, roundOo: 0, wideEe: 0.55, close: 0, smile: 0.1, snarl: 0, teeth: 0 } },
  { id: 'ee', label: 'EE', sounds: 'feet, me, see', shape: { ...NEUTRAL_MOUTH, openAh: 0.2, roundOo: 0, wideEe: 0.95, close: 0, smile: 0.35, snarl: 0, teeth: 0 } },
  { id: 'o', label: 'O', sounds: 'go, hot, saw', shape: { ...NEUTRAL_MOUTH, openAh: 0.6, roundOo: 0.8, wideEe: 0, close: 0, smile: 0, snarl: 0, teeth: 0 } },
  { id: 'oh', label: 'Open O', sounds: 'oh, open, wow', shape: { ...NEUTRAL_MOUTH, openAh: 1.2, roundOo: 1.2, snarl: -1, upperTeeth: -1 } },
  { id: 'pur', label: 'Pursed', sounds: 'whistle, when, who', shape: { ...NEUTRAL_MOUTH, pursed: 1, roundOo: 0.7 } },
  { id: 'u', label: 'U / OO', sounds: 'you, boot, moon', shape: { ...NEUTRAL_MOUTH, openAh: 0.2, roundOo: 1, wideEe: 0, close: 0, smile: 0, snarl: 0, teeth: 0 } },
  { id: 'wq', label: 'W Q', sounds: 'we, queen, wow', shape: { ...NEUTRAL_MOUTH, openAh: 0.15, roundOo: 0.9, wideEe: 0, close: 0.1, smile: 0, snarl: 0, teeth: 0 } },
  { id: 'fv', label: 'F V', sounds: 'fish, very', shape: { ...NEUTRAL_MOUTH, openAh: 0.12, roundOo: 0, wideEe: 0.1, close: 0.3, smile: 0, snarl: 0, teeth: 0.7 } },
  { id: 'lth', label: 'L TH', sounds: 'lull, think, the', shape: { ...NEUTRAL_MOUTH, openAh: 0.4, roundOo: 0, wideEe: 0.25, close: 0, smile: 0, snarl: 0, teeth: 0.2 } },
  { id: 'sh', label: 'SH CH J', sounds: 'ship, chop, jam', shape: { ...NEUTRAL_MOUTH, openAh: 0.28, roundOo: 0.55, wideEe: 0, close: 0, smile: 0, snarl: 0, teeth: 0.15 } },
  { id: 'cdg', label: 'C D G K N R S T', sounds: 'dog, sit, run', shape: { ...NEUTRAL_MOUTH, openAh: 0.28, roundOo: 0, wideEe: 0.45, close: 0, smile: 0.05, snarl: 0, teeth: 0.1 } },
];

export function getPhoneme(id: string, library: Phoneme[] = PHONEME_LIBRARY): Phoneme {
  return library.find((p) => p.id === id) ?? PHONEME_LIBRARY.find((p) => p.id === id) ?? PHONEME_LIBRARY[0];
}

export function withDefaults(shape: Partial<MouthShape>): MouthShape {
  return { ...NEUTRAL_MOUTH, ...shape };
}

const LIB_KEY = 'voice-phoneme-library-v1';

/** Library as saved by the artist: edited factory shapes plus any custom ones. */
export function loadSavedLibrary(): Phoneme[] {
  try {
    const raw = typeof localStorage !== 'undefined' ? localStorage.getItem(LIB_KEY) : null;
    if (!raw) return PHONEME_LIBRARY.map((p) => ({ ...p, shape: { ...p.shape } }));
    const saved = JSON.parse(raw) as { id: string; label: string; sounds: string; shape: Partial<MouthShape>; custom?: boolean }[];
    const out: Phoneme[] = PHONEME_LIBRARY.map((p) => {
      const hit = saved.find((s) => s.id === p.id);
      return { ...p, shape: hit ? withDefaults(hit.shape) : { ...p.shape } };
    });
    saved.filter((s) => s.custom).forEach((s) => out.push({ id: s.id, label: s.label, sounds: s.sounds, shape: withDefaults(s.shape), custom: true }));
    return out;
  } catch {
    return PHONEME_LIBRARY.map((p) => ({ ...p, shape: { ...p.shape } }));
  }
}

export function saveLibraryAsDefault(lib: Phoneme[]): void {
  try {
    localStorage.setItem(LIB_KEY, JSON.stringify(lib));
  } catch {
    /* storage full or blocked */
  }
}

/** Turns a written word into a rough run of mouth shapes. Good enough as a first pass the artist then corrects. */
export function guessPhonemes(rawWord: string): string[] {
  let w = rawWord.toLowerCase().replace(/[^a-z]/g, '');
  if (!w) return ['rest'];
  if (w.length > 3 && w.endsWith('e') && !w.endsWith('ee')) w = w.slice(0, -1);
  const out: string[] = [];
  const push = (id: string) => {
    if (out[out.length - 1] !== id) out.push(id);
  };
  const digraphs: [string, string][] = [
    ['th', 'lth'], ['sh', 'sh'], ['ch', 'sh'], ['zh', 'sh'], ['ph', 'fv'], ['ee', 'ee'], ['ea', 'ee'], ['ie', 'ee'],
    ['oo', 'u'], ['ou', 'o'], ['ow', 'o'], ['oa', 'o'], ['ai', 'e'], ['ay', 'e'], ['ey', 'e'], ['qu', 'wq'], ['wh', 'wq'],
  ];
  let i = 0;
  while (i < w.length) {
    const two = w.slice(i, i + 2);
    const dg = digraphs.find(([k]) => k === two);
    if (dg) {
      push(dg[1]);
      i += 2;
      continue;
    }
    const c = w[i];
    if ('mbp'.includes(c)) push('mbp');
    else if ('fv'.includes(c)) push('fv');
    else if (c === 'l') push('lth');
    else if ('wq'.includes(c)) push('wq');
    else if (c === 'a') push('ai');
    else if (c === 'e') push('e');
    else if (c === 'i') push('e');
    else if (c === 'y') push(i === w.length - 1 ? 'ee' : 'e');
    else if (c === 'o') push('o');
    else if (c === 'u') push('u');
    else if ('j'.includes(c)) push('sh');
    else push('cdg');
    i += 1;
  }
  return out.length ? out : ['rest'];
}

// ---------------------------------------------------------------------------
// Face and head direction
// ---------------------------------------------------------------------------

export interface FaceParams {
  /** -1 lowered, +1 raised */
  browRaise: number;
  /** -1 sad (inner ends up), +1 angry (inner ends down) */
  browAngle: number;
  /** 0 shut, 1 normal, 1.4 wide */
  eyeOpen: number;
  /** Resting smile held under the speech, 0..1 */
  smile: number;
}

export interface HeadParams {
  /** How much the head nods with the voice, 0..2 */
  nod: number;
  /** How much the head sways left and right, 0..2 */
  turn: number;
  /** How much the head tilts side to side, 0..2 */
  tilt: number;
  /** Held look direction: -1 left, +1 right */
  lookYaw: number;
  /** Held look direction: -1 down, +1 up */
  lookPitch: number;
  /** Held head lean: -1 / +1 */
  lean: number;
}

export interface DirectorKey {
  id: string;
  t: number;
  face: FaceParams;
  head: HeadParams;
}

export const DEFAULT_FACE: FaceParams = { browRaise: 0, browAngle: 0, eyeOpen: 1, smile: 0 };
export const DEFAULT_HEAD: HeadParams = { nod: 1, turn: 0.6, tilt: 0.5, lookYaw: 0, lookPitch: 0, lean: 0 };

export interface MoodPreset {
  id: string;
  label: string;
  face: FaceParams;
  head: Partial<HeadParams>;
}

export const MOOD_PRESETS: MoodPreset[] = [
  { id: 'neutral', label: 'Neutral', face: { ...DEFAULT_FACE }, head: { lookYaw: 0, lookPitch: 0, lean: 0 } },
  { id: 'happy', label: 'Happy', face: { browRaise: 0.35, browAngle: -0.1, eyeOpen: 1.05, smile: 0.7 }, head: { lookPitch: 0.15, lean: 0.1, nod: 1.2 } },
  { id: 'sad', label: 'Sad', face: { browRaise: 0.1, browAngle: -0.85, eyeOpen: 0.7, smile: 0 }, head: { lookPitch: -0.45, nod: 0.4 } },
  { id: 'mad', label: 'Mad', face: { browRaise: -0.4, browAngle: 0.9, eyeOpen: 0.75, smile: 0 }, head: { lookPitch: -0.1, nod: 1.5, turn: 0.3 } },
  { id: 'surprised', label: 'Surprised', face: { browRaise: 1, browAngle: -0.2, eyeOpen: 1.4, smile: 0 }, head: { lookPitch: 0.25, nod: 0.6 } },
  { id: 'bored', label: 'Bored', face: { browRaise: -0.15, browAngle: -0.1, eyeOpen: 0.5, smile: 0 }, head: { lookPitch: -0.2, lean: 0.5, nod: 0.3, turn: 0.2 } },
  { id: 'shy', label: 'Shy', face: { browRaise: 0.3, browAngle: -0.55, eyeOpen: 0.85, smile: 0.2 }, head: { lookYaw: 0.55, lookPitch: -0.35, lean: -0.3, nod: 0.4 } },
  { id: 'cheeky', label: 'Cheeky', face: { browRaise: 0.55, browAngle: 0.35, eyeOpen: 0.95, smile: 0.85 }, head: { lean: 0.6, nod: 1.3, tilt: 1.2 } },
  { id: 'sleepy', label: 'Sleepy', face: { browRaise: -0.2, browAngle: -0.3, eyeOpen: 0.2, smile: 0 }, head: { lookPitch: -0.5, lean: 0.3, nod: 0.25, turn: 0.1 } },
];

export const FACE_SLIDERS: { key: keyof FaceParams; label: string; min: number; max: number; lo: string; hi: string }[] = [
  { key: 'browRaise', label: 'Eyebrow height', min: -1, max: 1, lo: 'Lowered', hi: 'Raised' },
  { key: 'browAngle', label: 'Eyebrow angle', min: -1, max: 1, lo: 'Sad', hi: 'Angry' },
  { key: 'eyeOpen', label: 'Eyelids', min: 0, max: 1.5, lo: 'Closed', hi: 'Wide' },
  { key: 'smile', label: 'Held smile', min: 0, max: 1, lo: 'None', hi: 'Beaming' },
];

export const HEAD_SLIDERS: { key: keyof HeadParams; label: string; min: number; max: number; lo: string; hi: string }[] = [
  { key: 'nod', label: 'Nod when speaking', min: 0, max: 2, lo: 'Still', hi: 'Bobbing' },
  { key: 'turn', label: 'Sway side to side', min: 0, max: 2, lo: 'Still', hi: 'Swaying' },
  { key: 'tilt', label: 'Tilt while speaking', min: 0, max: 2, lo: 'Still', hi: 'Tilting' },
  { key: 'lookYaw', label: 'Look away', min: -1, max: 1, lo: 'Left', hi: 'Right' },
  { key: 'lookPitch', label: 'Look up or down', min: -1, max: 1, lo: 'Down', hi: 'Up' },
  { key: 'lean', label: 'Head lean', min: -1, max: 1, lo: 'Left', hi: 'Right' },
];

const lerp = (a: number, b: number, k: number) => a + (b - a) * k;

export function sampleKeys(keys: DirectorKey[], t: number): { face: FaceParams; head: HeadParams } {
  if (keys.length === 0) return { face: { ...DEFAULT_FACE }, head: { ...DEFAULT_HEAD } };
  if (t <= keys[0].t) return { face: keys[0].face, head: keys[0].head };
  const last = keys[keys.length - 1];
  if (t >= last.t) return { face: last.face, head: last.head };
  let i = 0;
  while (i < keys.length - 2 && keys[i + 1].t <= t) i++;
  const a = keys[i];
  const b = keys[i + 1];
  const span = Math.max(1e-4, b.t - a.t);
  const raw = THREE.MathUtils.clamp((t - a.t) / span, 0, 1);
  // Blend over at most 0.35s so a mood change reads as a quick shift, not a long drift.
  const k = THREE.MathUtils.smoothstep(Math.min(1, raw * (span / 0.35)), 0, 1);
  const face = {} as FaceParams;
  const head = {} as HeadParams;
  (Object.keys(a.face) as (keyof FaceParams)[]).forEach((f) => (face[f] = lerp(a.face[f], b.face[f], k)));
  (Object.keys(a.head) as (keyof HeadParams)[]).forEach((f) => (head[f] = lerp(a.head[f], b.head[f], k)));
  return { face, head };
}

/** One frame of director output, handed to the rig controller every tick. */
export interface VoiceOverrideFrame {
  speaking: boolean;
  mouth: MouthShape;
  face: FaceParams;
  headPitch: number;
  headYaw: number;
  headRoll: number;
}

interface FacePart {
  node: THREE.Object3D;
  side: number;
  restPosY: number;
  restRotZ: number;
  restScaleY: number;
  unit: number;
}

const partCache = new WeakMap<THREE.Object3D, { brows: FacePart[]; eyes: FacePart[] }>();

function collectFaceParts(root: THREE.Object3D) {
  const cached = partCache.get(root);
  if (cached) return cached;
  const brows: FacePart[] = [];
  const eyes: FacePart[] = [];
  const box = new THREE.Box3();
  const size = new THREE.Vector3();
  const wp = new THREE.Vector3();
  const ws = new THREE.Vector3();
  root.updateWorldMatrix(true, true);
  let eyeUnit = 0;
  root.traverse((o) => {
    if (/^CharEye_\d+$/.test(o.name)) {
      box.setFromObject(o).getSize(size);
      if (size.y > eyeUnit) eyeUnit = size.y;
    }
  });
  const unitFor = (o: THREE.Object3D) => {
    const parent = o.parent ?? root;
    parent.getWorldScale(ws);
    return (eyeUnit || 0.04) / Math.max(1e-4, ws.y);
  };
  root.traverse((o) => {
    const isEye = /^CharEye_\d+$/.test(o.name);
    const isBrow = o.name.startsWith('CharEyebrow_');
    if (!isEye && !isBrow) return;
    o.getWorldPosition(wp);
    const local = root.worldToLocal(wp.clone());
    const part: FacePart = {
      node: o,
      side: local.x >= 0 ? 1 : -1,
      restPosY: o.position.y,
      restRotZ: o.rotation.z,
      restScaleY: o.scale.y,
      unit: unitFor(o),
    };
    (isEye ? eyes : brows).push(part);
  });
  const result = { brows, eyes };
  partCache.set(root, result);
  return result;
}

/** Absolute (not additive) face pose, so it is safe to call more than once per frame. */
export function applyVoiceFace(root: THREE.Object3D, face: FaceParams): void {
  const { brows, eyes } = collectFaceParts(root);
  for (const b of brows) {
    b.node.position.y = b.restPosY + face.browRaise * b.unit * 0.55;
    b.node.rotation.z = b.restRotZ + b.side * face.browAngle * 0.42;
  }
  for (const e of eyes) {
    e.node.scale.y = e.restScaleY * THREE.MathUtils.clamp(face.eyeOpen, 0.04, 1.5);
  }
}

export function resetVoiceFace(root: THREE.Object3D): void {
  applyVoiceFace(root, DEFAULT_FACE);
}

// ---------------------------------------------------------------------------
// Timeline data and helpers
// ---------------------------------------------------------------------------

export interface PhonemeChip {
  id: string;
  phoneme: string;
  /** Share of the word's time this shape holds, default 1 */
  weight?: number;
  /** Custom mouth shape for this one beat; overrides the library shape. */
  custom?: MouthShape;
}

export interface DialogueWord {
  id: string;
  text: string;
  start: number;
  end: number;
  chips: PhonemeChip[];
}

let uid = 0;
export const makeId = (p: string) => `${p}${Date.now().toString(36)}${(uid++).toString(36)}`;

const VOWEL_SHAPES = new Set(['ai', 'e', 'ee', 'o', 'oh', 'u']);

/** Vowels hold longer than consonants, so they get a bigger share of the word. */
export function phonemeWeight(id: string): number {
  return VOWEL_SHAPES.has(id) ? 2 : 1;
}

/** Splits a word into one chip per sound, each sized by how long that sound naturally lasts. */
export function chipsForWord(text: string): PhonemeChip[] {
  return guessPhonemes(text).map((phoneme) => ({ id: makeId('c'), phoneme, weight: phonemeWeight(phoneme) }));
}

export function makeWord(text: string, start: number, end: number): DialogueWord {
  return { id: makeId('w'), text, start, end, chips: chipsForWord(text) };
}

/** Loudness envelope at 100 samples a second. */
export function computeEnvelope(data: Float32Array, sampleRate: number): Float32Array {
  const hop = Math.max(1, Math.round(sampleRate / 100));
  const n = Math.floor(data.length / hop);
  const env = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    let sum = 0;
    const base = i * hop;
    for (let j = 0; j < hop; j++) {
      const v = data[base + j];
      sum += v * v;
    }
    env[i] = Math.sqrt(sum / hop);
  }
  return env;
}

/** Spans of time where someone is actually talking. */
export function findVoicedSpans(env: Float32Array): [number, number][] {
  if (env.length === 0) return [];
  const sorted = Array.from(env).sort((a, b) => a - b);
  const peak = sorted[Math.floor(sorted.length * 0.95)] || 1e-4;
  const threshold = Math.max(peak * 0.12, 1e-4);
  const spans: [number, number][] = [];
  let start = -1;
  for (let i = 0; i < env.length; i++) {
    if (env[i] > threshold) {
      if (start < 0) start = i;
    } else if (start >= 0) {
      spans.push([start / 100, i / 100]);
      start = -1;
    }
  }
  if (start >= 0) spans.push([start / 100, env.length / 100]);
  const merged: [number, number][] = [];
  for (const s of spans) {
    const prev = merged[merged.length - 1];
    if (prev && s[0] - prev[1] < 0.18) prev[1] = s[1];
    else merged.push([s[0], s[1]]);
  }
  return merged.filter((s) => s[1] - s[0] > 0.06);
}

function syllableCount(token: string): number {
  const clean = token.toLowerCase().replace(/[^a-z]/g, '');
  return Math.max(1, clean.replace(/(?:[^laeiouy]es|ed|[^laeiouy]e)$/, '').match(/[aeiouy]+/g)?.length ?? 1);
}

/**
 * Finds the loudness peak of every syllable in the recording, hands them out to the typed words
 * by syllable count, and puts each word boundary at the quietest point between two words.
 */
function alignBySyllables(tokens: string[], env: Float32Array, spans: [number, number][]): DialogueWord[] | null {
  const n = env.length;
  const sm = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    let s = 0;
    let c = 0;
    for (let k = -3; k <= 3; k++) {
      const v = env[i + k];
      if (v !== undefined) {
        s += v;
        c++;
      }
    }
    sm[i] = s / c;
  }
  const sorted = Array.from(sm).sort((a, b) => a - b);
  const top = sorted[Math.floor(sorted.length * 0.95)] || 1e-4;
  const inVoiced = (i: number) => spans.length === 0 || spans.some(([a, b]) => i / 100 >= a && i / 100 <= b);

  let peaks: number[] = [];
  for (let i = 4; i < n - 4; i++) {
    if (sm[i] < top * 0.2 || !inVoiced(i)) continue;
    let isMax = true;
    for (let k = -4; k <= 4 && isMax; k++) if (k !== 0 && sm[i + k] > sm[i]) isMax = false;
    if (isMax && sm[i] >= sm[i - 1]) peaks.push(i);
  }
  // Merge peaks that are not separated by a real dip
  let merged = true;
  while (merged && peaks.length > 1) {
    merged = false;
    for (let p = 0; p < peaks.length - 1; p++) {
      const a = peaks[p];
      const b = peaks[p + 1];
      let low = Infinity;
      for (let i = a; i <= b; i++) low = Math.min(low, sm[i]);
      const lower = Math.min(sm[a], sm[b]);
      if (b - a < 8 || low > lower * 0.8) {
        peaks.splice(sm[a] >= sm[b] ? p + 1 : p, 1);
        merged = true;
        break;
      }
    }
  }
  if (peaks.length < tokens.length) return null;

  const counts = tokens.map(syllableCount);
  const total = counts.reduce((a, b) => a + b, 0);
  const P = peaks.length;
  const firstPeak: number[] = [];
  const lastPeak: number[] = [];
  let cs = 0;
  tokens.forEach((_, j) => {
    let first = Math.floor((cs * P) / total);
    let last = Math.ceil(((cs + counts[j]) * P) / total) - 1;
    first = Math.max(first, j === 0 ? 0 : lastPeak[j - 1] + 1);
    first = Math.min(first, P - (tokens.length - j));
    last = Math.max(first, Math.min(last, P - (tokens.length - j - 1) - 1));
    firstPeak.push(first);
    lastPeak.push(last);
    cs += counts[j];
  });

  const dips: number[] = [];
  for (let j = 0; j < tokens.length - 1; j++) {
    let best = peaks[lastPeak[j]];
    let low = Infinity;
    for (let i = peaks[lastPeak[j]]; i <= peaks[firstPeak[j + 1]]; i++) {
      if (sm[i] < low) {
        low = sm[i];
        best = i;
      }
    }
    dips.push(best);
  }
  return tokens.map((text, j) => {
    const pStart = peaks[firstPeak[j]];
    const pEnd = peaks[lastPeak[j]];
    const limitL = j === 0 ? 0 : dips[j - 1];
    const limitR = j === tokens.length - 1 ? n - 1 : dips[j];
    const cutL = sm[pStart] * 0.18;
    const cutR = sm[pEnd] * 0.18;
    let s = pStart;
    while (s > limitL && sm[s] > cutL) s--;
    let e = pEnd;
    while (e < limitR && sm[e] > cutR) e++;
    // Give consonant onsets a little lead
    return makeWord(text, Math.max(0, s - 2) / 100, Math.max(e, s + 5) / 100);
  });
}

/** Spreads the words of a script across the voiced parts of the recording. */
export function autoTimeWords(
  script: string,
  spans: [number, number][],
  duration: number,
  env?: Float32Array | null,
): DialogueWord[] {
  const tokens = script.split(/\s+/).filter(Boolean);
  if (tokens.length === 0) return [];
  const fallbackLen = duration > 0.5 ? duration : tokens.length * 0.45;
  const usable: [number, number][] = spans.length ? spans : [[0, fallbackLen]];
  if (env && env.length > 20) {
    const aligned = alignBySyllables(tokens, env, spans);
    if (aligned) return aligned;
  }
  const total = usable.reduce((s, [a, b]) => s + (b - a), 0);
  // Spoken length follows syllables far better than letters
  const weights = tokens.map((t) => {
    const clean = t.toLowerCase().replace(/[^a-z]/g, '');
    const groups = clean.replace(/e$/, '').match(/[aeiouy]+/g)?.length ?? 1;
    return Math.max(1, groups) * 2 + clean.length * 0.4 + 0.5;
  });
  const weightSum = weights.reduce((a, b) => a + b, 0);
  const toReal = (voiced: number, isStart: boolean) => {
    let left = voiced;
    for (const [a, b] of usable) {
      const len = b - a;
      if (left < len || (!isStart && left <= len)) return a + left;
      left -= len;
    }
    return usable[usable.length - 1][1];
  };
  const cum: number[] = [0];
  weights.forEach((w, i) => cum.push(cum[i] + w));
  const starts = tokens.map((_, i) => toReal((cum[i] / weightSum) * total, true));
  const ends = tokens.map((_, i) => toReal((cum[i + 1] / weightSum) * total, false));

  // Snap each boundary that falls inside continuous speech to the nearest dip in loudness
  if (env && env.length > 8) {
    const smooth = (i: number) => {
      let s = 0;
      let n = 0;
      for (let k = -2; k <= 2; k++) {
        const v = env[i + k];
        if (v !== undefined) {
          s += v;
          n++;
        }
      }
      return n ? s / n : 0;
    };
    for (let i = 0; i < tokens.length - 1; i++) {
      if (Math.abs(starts[i + 1] - ends[i]) > 1e-6) continue;
      const b = ends[i];
      const lo = i === 0 ? starts[0] : (starts[i] + ends[i]) / 2;
      const hi = i + 1 === tokens.length - 1 ? ends[i + 1] : (starts[i + 1] + ends[i + 1]) / 2;
      const reach = Math.min(0.2, (ends[i] - starts[i]) * 0.45, (ends[i + 1] - starts[i + 1]) * 0.45);
      const from = Math.max(lo + 0.03, b - reach);
      const to = Math.min(hi - 0.03, b + reach);
      if (to <= from) continue;
      let best = b;
      let bestScore = Infinity;
      for (let t = from; t <= to; t += 0.01) {
        const score = smooth(Math.floor(t * 100)) * (1 + Math.abs(t - b) * 2);
        if (score < bestScore) {
          bestScore = score;
          best = t;
        }
      }
      ends[i] = best;
      starts[i + 1] = best;
    }
  }
  return tokens.map((text, i) => makeWord(text, starts[i], Math.max(ends[i], starts[i] + 0.03)));
}

/** Which chip is sounding at time t inside a word, using each chip's weight. */
export function chipIndexAt(w: DialogueWord, t: number): number {
  const total = w.chips.reduce((sum, c) => sum + (c.weight ?? 1), 0) || 1;
  let pos = ((t - w.start) / Math.max(1e-3, w.end - w.start)) * total;
  for (let i = 0; i < w.chips.length; i++) {
    pos -= w.chips[i].weight ?? 1;
    if (pos < 0) return i;
  }
  return Math.max(0, w.chips.length - 1);
}

export function resolveMouthAt(
  words: DialogueWord[],
  t: number,
  library: Phoneme[] = PHONEME_LIBRARY,
): { shape: MouthShape; speaking: boolean; wordStart: number } {
  for (const w of words) {
    if (t >= w.start && t < w.end) {
      const chip = w.chips[chipIndexAt(w, t)];
      const shape = chip?.custom ?? getPhoneme(chip?.phoneme ?? 'rest', library).shape;
      return { shape: withDefaults(shape), speaking: true, wordStart: w.start };
    }
  }
  // Start, end and any pause between words hold the rest shape
  if (words.length > 0) {
    return { shape: withDefaults(getPhoneme('rest', library).shape), speaking: true, wordStart: -10 };
  }
  return { shape: NEUTRAL_MOUTH, speaking: false, wordStart: -10 };
}
