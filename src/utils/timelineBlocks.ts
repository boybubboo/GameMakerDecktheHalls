import type { CustomMotionPreset, MotionBlock } from '../types/motion';

/** How much timeline a collapsed motion takes up, in seconds of display time. */
const COLLAPSED_MAX_SEC = 1.2;
const COLLAPSED_MIN_SEC = 0.45;

const BLOCK_COLORS = ['#46A074', '#E0A93B', '#6FA3D8', '#D9779F', '#9C8BDB', '#D9824A'];

export interface BlockSpan {
  block: MotionBlock;
  /** Normalized start and end (0..1) taken from the block's own keys */
  start: number;
  end: number;
  color: string;
}

export interface CollapsedRegion {
  start: number;
  end: number;
  blocks: MotionBlock[];
}

export interface DisplayMap {
  toDisplay: (t: number) => number;
  fromDisplay: (x: number) => number;
  regions: CollapsedRegion[];
  /** True when at least one block is collapsed, so the scale is not 1:1 */
  warped: boolean;
}

export function blockColor(index: number): string {
  return BLOCK_COLORS[index % BLOCK_COLORS.length];
}

/** Works out where each block sits from the current times of its keys, so dragging keys moves the block too. */
export function computeBlockSpans(d: CustomMotionPreset): BlockSpan[] {
  const blocks = d.blocks ?? [];
  if (blocks.length === 0) return [];
  const times = new Map<string, number>();
  for (const k of d.keyframes) times.set(k.id, k.time);
  for (const tr of d.propTracks ?? []) for (const k of tr.keys) times.set(k.id, k.time);

  const spans: BlockSpan[] = [];
  for (const block of blocks) {
    let start = Infinity;
    let end = -Infinity;
    for (const id of block.keyIds) {
      const t = times.get(id);
      if (t === undefined) continue;
      if (t < start) start = t;
      if (t > end) end = t;
    }
    if (start === Infinity) continue;
    spans.push({ block, start, end, color: '' });
  }
  spans.sort((a, b) => a.start - b.start);
  return spans.map((s, i) => ({ ...s, color: blockColor(i) }));
}

/**
 * Builds a piecewise-linear time scale. Collapsed motions shrink to a short chip and the
 * remaining time stretches to fill the lane, so a long timeline stays readable.
 */
export function buildDisplayMap(spans: BlockSpan[], durationSec: number): DisplayMap {
  const identity: DisplayMap = {
    toDisplay: (t) => t,
    fromDisplay: (x) => x,
    regions: [],
    warped: false,
  };
  const collapsed = spans.filter((s) => s.block.collapsed);
  if (collapsed.length === 0) return identity;

  const regions: CollapsedRegion[] = [];
  for (const s of collapsed) {
    const last = regions[regions.length - 1];
    if (last && s.start <= last.end) {
      last.end = Math.max(last.end, s.end);
      last.blocks.push(s.block);
    } else {
      regions.push({ start: s.start, end: s.end, blocks: [s.block] });
    }
  }

  const dur = Math.max(0.1, durationSec);
  interface Segment {
    t0: number;
    t1: number;
    w: number;
    d0: number;
    d1: number;
  }
  const segments: Segment[] = [];
  let cursor = 0;
  const pushGap = (to: number) => {
    if (to - cursor > 1e-6) segments.push({ t0: cursor, t1: to, w: (to - cursor) * dur, d0: 0, d1: 0 });
  };
  for (const r of regions) {
    pushGap(r.start);
    const real = (r.end - r.start) * dur;
    segments.push({
      t0: r.start,
      t1: r.end,
      w: Math.max(COLLAPSED_MIN_SEC, Math.min(COLLAPSED_MAX_SEC, real)),
      d0: 0,
      d1: 0,
    });
    cursor = r.end;
  }
  pushGap(1);

  const total = segments.reduce((acc, s) => acc + s.w, 0) || 1;
  let acc = 0;
  for (const s of segments) {
    s.d0 = acc / total;
    acc += s.w;
    s.d1 = acc / total;
  }

  const toDisplay = (t: number) => {
    const c = Math.max(0, Math.min(1, t));
    for (const s of segments) {
      if (c <= s.t1 + 1e-9) {
        const span = s.t1 - s.t0;
        return span <= 1e-9 ? s.d0 : s.d0 + ((c - s.t0) / span) * (s.d1 - s.d0);
      }
    }
    return 1;
  };

  const fromDisplay = (x: number) => {
    const c = Math.max(0, Math.min(1, x));
    for (const s of segments) {
      if (c <= s.d1 + 1e-9) {
        const span = s.d1 - s.d0;
        return span <= 1e-9 ? s.t0 : s.t0 + ((c - s.d0) / span) * (s.t1 - s.t0);
      }
    }
    return 1;
  };

  return { toDisplay, fromDisplay, regions, warped: true };
}
