import * as THREE from 'three';
import type { CameraTrackKey, MotionEasing, PropTrack, PropTrackKey, PropTrackShape } from '../types/motion';

export const PROP_TRACK_SHAPES: { id: PropTrackShape; label: string; color: string }[] = [
  { id: 'log', label: 'Log', color: '#8A5A33' },
  { id: 'rock', label: 'Rock', color: '#8C9097' },
  { id: 'stool', label: 'Stool', color: '#A67549' },
  { id: 'box', label: 'Box', color: '#D9A441' },
  { id: 'sphere', label: 'Ball', color: '#E0524F' },
  { id: 'cylinder', label: 'Cylinder', color: '#4E8FD1' },
  { id: 'cone', label: 'Cone', color: '#5FAE6B' },
];

function ease(t: number, mode: MotionEasing | undefined): number {
  const c = Math.min(1, Math.max(0, t));
  switch (mode) {
    case 'linear':
      return c;
    case 'easeIn':
      return c * c;
    case 'easeOut':
      return 1 - (1 - c) * (1 - c);
    case 'elastic': {
      if (c === 0 || c === 1) return c;
      return Math.pow(2, -9 * c) * Math.sin(((c * 10 - 0.75) * (2 * Math.PI)) / 3) + 1;
    }
    case 'smooth':
    default:
      return c * c * (3 - 2 * c);
  }
}

export interface PropTrackSample {
  position: [number, number, number];
  rotationDeg: [number, number, number];
  scale: number;
  visible: boolean;
}

/** Blend a prop's keys at normalized time `t`. Holds the first/last key outside the keyed range. */
export function samplePropTrack(
  track: PropTrack,
  t: number,
  defaultEasing: MotionEasing = 'smooth'
): PropTrackSample | null {
  const keys = [...track.keys].sort((a, b) => a.time - b.time);
  if (keys.length === 0) return null;
  const first = keys[0];
  const last = keys[keys.length - 1];
  if (t <= first.time) return fromKey(first);
  if (t >= last.time) return fromKey(last);
  let a: PropTrackKey = first;
  let b: PropTrackKey = last;
  for (let i = 0; i < keys.length - 1; i++) {
    if (t >= keys[i].time && t <= keys[i + 1].time) {
      a = keys[i];
      b = keys[i + 1];
      break;
    }
  }
  if (a.hold) return fromKey(a);
  const span = b.time - a.time || 1;
  const k = ease((t - a.time) / span, a.easing ?? defaultEasing);
  const lerp = (x: number, y: number) => x + (y - x) * k;
  return {
    position: [lerp(a.position[0], b.position[0]), lerp(a.position[1], b.position[1]), lerp(a.position[2], b.position[2])],
    rotationDeg: [
      lerp(a.rotationDeg[0], b.rotationDeg[0]),
      lerp(a.rotationDeg[1], b.rotationDeg[1]),
      lerp(a.rotationDeg[2], b.rotationDeg[2]),
    ],
    scale: lerp(a.scale, b.scale),
    visible: a.visible,
  };
}

export interface CameraSample {
  position: [number, number, number];
  target: [number, number, number];
}

/** Blend camera keys at normalized time `t`. Returns null when the track has no keys. */
export function sampleCameraTrack(
  keys: CameraTrackKey[] | undefined,
  t: number,
  defaultEasing: MotionEasing = 'smooth'
): CameraSample | null {
  if (!keys || keys.length === 0) return null;
  const sorted = [...keys].sort((a, b) => a.time - b.time);
  const first = sorted[0];
  const last = sorted[sorted.length - 1];
  const pick = (k: CameraTrackKey): CameraSample => ({ position: [...k.position], target: [...k.target] });
  if (t <= first.time) return pick(first);
  if (t >= last.time) return pick(last);
  let a = first;
  let b = last;
  for (let i = 0; i < sorted.length - 1; i++) {
    if (t >= sorted[i].time && t <= sorted[i + 1].time) {
      a = sorted[i];
      b = sorted[i + 1];
      break;
    }
  }
  if (a.hold) return pick(a);
  const k = ease((t - a.time) / (b.time - a.time || 1), a.easing ?? defaultEasing);
  const mix = (x: [number, number, number], y: [number, number, number]): [number, number, number] => [
    x[0] + (y[0] - x[0]) * k,
    x[1] + (y[1] - x[1]) * k,
    x[2] + (y[2] - x[2]) * k,
  ];
  return { position: mix(a.position, b.position), target: mix(a.target, b.target) };
}

function fromKey(k: PropTrackKey): PropTrackSample {
  return { position: [...k.position], rotationDeg: [...k.rotationDeg], scale: k.scale, visible: k.visible };
}

function mat(color: string, roughness = 0.8): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness: 0.04 });
}

export function buildPropTrackMesh(shape: PropTrackShape, color: string): THREE.Group {
  const g = new THREE.Group();
  let mesh: THREE.Mesh;
  switch (shape) {
    case 'log': {
      mesh = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 1.1, 16), mat(color, 0.9));
      mesh.rotation.z = Math.PI / 2;
      mesh.position.y = 0.22;
      const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 1.12, 16), mat('#C9A06A', 0.85));
      ring.rotation.z = Math.PI / 2;
      ring.position.y = 0.22;
      g.add(ring);
      break;
    }
    case 'rock':
      mesh = new THREE.Mesh(new THREE.DodecahedronGeometry(0.34, 0), mat(color, 0.95));
      mesh.scale.set(1.15, 0.8, 1);
      mesh.position.y = 0.26;
      break;
    case 'stool': {
      mesh = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.2, 0.06, 16), mat(color));
      mesh.position.y = 0.4;
      for (let i = 0; i < 3; i++) {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.03, 0.4, 8), mat(color));
        const ang = (i / 3) * Math.PI * 2;
        leg.position.set(Math.cos(ang) * 0.14, 0.2, Math.sin(ang) * 0.14);
        leg.castShadow = true;
        g.add(leg);
      }
      break;
    }
    case 'sphere':
      mesh = new THREE.Mesh(new THREE.SphereGeometry(0.18, 20, 14), mat(color, 0.5));
      mesh.position.y = 0.18;
      break;
    case 'cylinder':
      mesh = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.4, 18), mat(color));
      mesh.position.y = 0.2;
      break;
    case 'cone':
      mesh = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.4, 18), mat(color));
      mesh.position.y = 0.2;
      break;
    case 'box':
    default:
      mesh = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.4, 0.4), mat(color));
      mesh.position.y = 0.2;
      break;
  }
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  g.add(mesh);
  return g;
}

/**
 * Keeps a THREE group in sync with a list of prop tracks.
 * Meshes are rebuilt only when a track's shape or color changes.
 */
export class PropTrackRig {
  readonly root = new THREE.Group();
  private entries = new Map<string, { sig: string; obj: THREE.Group }>();

  constructor() {
    this.root.name = 'PropTrackRig';
  }

  sync(tracks: PropTrack[] | undefined, t: number, defaultEasing: MotionEasing): void {
    const wanted = new Set<string>();
    for (const track of tracks ?? []) {
      wanted.add(track.id);
      const sig = `${track.shape}|${track.color}`;
      let entry = this.entries.get(track.id);
      if (!entry || entry.sig !== sig) {
        if (entry) {
          this.root.remove(entry.obj);
          this.disposeObject(entry.obj);
        }
        entry = { sig, obj: buildPropTrackMesh(track.shape, track.color) };
        this.entries.set(track.id, entry);
        this.root.add(entry.obj);
      }
      const s = samplePropTrack(track, t, defaultEasing);
      if (!s) {
        entry.obj.visible = false;
        continue;
      }
      entry.obj.visible = s.visible;
      entry.obj.position.set(...s.position);
      entry.obj.rotation.set(
        THREE.MathUtils.degToRad(s.rotationDeg[0]),
        THREE.MathUtils.degToRad(s.rotationDeg[1]),
        THREE.MathUtils.degToRad(s.rotationDeg[2])
      );
      entry.obj.scale.setScalar(Math.max(0.01, s.scale));
    }
    for (const [id, entry] of this.entries) {
      if (!wanted.has(id)) {
        this.root.remove(entry.obj);
        this.disposeObject(entry.obj);
        this.entries.delete(id);
      }
    }
  }

  dispose(): void {
    for (const entry of this.entries.values()) this.disposeObject(entry.obj);
    this.entries.clear();
    this.root.clear();
  }

  private disposeObject(obj: THREE.Object3D): void {
    obj.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.isMesh) {
        m.geometry.dispose();
        (m.material as THREE.Material).dispose();
      }
    });
  }
}
