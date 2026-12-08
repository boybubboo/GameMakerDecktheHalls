import type { MotionEasing, PropTrackKey } from '../types/motion';

export interface PropMotionBase {
  position: [number, number, number];
  rotationDeg: [number, number, number];
  scale: number;
  visible: boolean;
}

export type PropMotionStep = Omit<PropTrackKey, 'id' | 'time'> & { at: number };

export interface PropMotionTemplate {
  id: string;
  name: string;
  description: string;
  duration: number;
  build: (base: PropMotionBase) => PropMotionStep[];
}

const step = (
  at: number,
  base: PropMotionBase,
  patch: Partial<PropMotionBase> & { easing?: MotionEasing; hold?: boolean }
): PropMotionStep => ({
  at,
  position: patch.position ?? base.position,
  rotationDeg: patch.rotationDeg ?? base.rotationDeg,
  scale: patch.scale ?? base.scale,
  visible: patch.visible ?? true,
  easing: patch.easing ?? 'smooth',
  hold: patch.hold,
});

const shift = (p: [number, number, number], dx: number, dy: number, dz: number): [number, number, number] => [
  p[0] + dx,
  p[1] + dy,
  p[2] + dz,
];

const turn = (r: [number, number, number], dx: number, dy: number, dz: number): [number, number, number] => [
  r[0] + dx,
  r[1] + dy,
  r[2] + dz,
];

export const PROP_MOTION_TEMPLATES: PropMotionTemplate[] = [
  {
    id: 'spin',
    name: 'Spin',
    description: 'One full turn on the vertical axis',
    duration: 2,
    build: (b) => [
      step(0, b, { easing: 'linear' }),
      step(1, b, { rotationDeg: turn(b.rotationDeg, 0, 360, 0), easing: 'linear' }),
    ],
  },
  {
    id: 'bob',
    name: 'Bob',
    description: 'Float gently up and down',
    duration: 1.6,
    build: (b) => [
      step(0, b, {}),
      step(0.5, b, { position: shift(b.position, 0, 0.25, 0) }),
      step(1, b, {}),
    ],
  },
  {
    id: 'hop',
    name: 'Hop',
    description: 'A quick bounce',
    duration: 0.8,
    build: (b) => [
      step(0, b, { easing: 'easeOut' }),
      step(0.45, b, { position: shift(b.position, 0, 0.6, 0), easing: 'easeIn' }),
      step(1, b, {}),
    ],
  },
  {
    id: 'pop-in',
    name: 'Pop in',
    description: 'Appear with a springy scale',
    duration: 0.7,
    build: (b) => [
      step(0, b, { scale: 0.01, visible: true, easing: 'elastic' }),
      step(1, b, { scale: b.scale }),
    ],
  },
  {
    id: 'pop-out',
    name: 'Pop out',
    description: 'Shrink away and vanish',
    duration: 0.5,
    build: (b) => [
      step(0, b, { easing: 'easeIn' }),
      step(0.9, b, { scale: 0.01 }),
      step(1, b, { scale: 0.01, visible: false, hold: true }),
    ],
  },
  {
    id: 'slide-right',
    name: 'Slide right',
    description: 'Glide to the right',
    duration: 1.5,
    build: (b) => [step(0, b, {}), step(1, b, { position: shift(b.position, 1.5, 0, 0) })],
  },
  {
    id: 'slide-left',
    name: 'Slide left',
    description: 'Glide to the left',
    duration: 1.5,
    build: (b) => [step(0, b, {}), step(1, b, { position: shift(b.position, -1.5, 0, 0) })],
  },
  {
    id: 'toss',
    name: 'Toss arc',
    description: 'Thrown up and across in an arc',
    duration: 1.2,
    build: (b) => [
      step(0, b, { easing: 'easeOut' }),
      step(0.5, b, {
        position: shift(b.position, 1, 1.1, 0),
        rotationDeg: turn(b.rotationDeg, 0, 0, 180),
        easing: 'easeIn',
      }),
      step(1, b, { position: shift(b.position, 2, 0, 0), rotationDeg: turn(b.rotationDeg, 0, 0, 360) }),
    ],
  },
  {
    id: 'swing',
    name: 'Swing',
    description: 'Rock back and forth like a pendulum',
    duration: 1.6,
    build: (b) => [
      step(0, b, { rotationDeg: turn(b.rotationDeg, 0, 0, -25) }),
      step(0.5, b, { rotationDeg: turn(b.rotationDeg, 0, 0, 25) }),
      step(1, b, { rotationDeg: turn(b.rotationDeg, 0, 0, -25) }),
    ],
  },
  {
    id: 'shake',
    name: 'Shake',
    description: 'A quick rattle',
    duration: 0.6,
    build: (b) => [
      step(0, b, { easing: 'linear' }),
      step(0.2, b, { rotationDeg: turn(b.rotationDeg, 0, 0, 8), easing: 'linear' }),
      step(0.4, b, { rotationDeg: turn(b.rotationDeg, 0, 0, -8), easing: 'linear' }),
      step(0.6, b, { rotationDeg: turn(b.rotationDeg, 0, 0, 6), easing: 'linear' }),
      step(0.8, b, { rotationDeg: turn(b.rotationDeg, 0, 0, -6), easing: 'linear' }),
      step(1, b, {}),
    ],
  },
];
