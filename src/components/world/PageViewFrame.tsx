import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Move, RotateCcw, X } from 'lucide-react';
import { getCameraPose, setCameraPose, type CameraPose } from './cameraBridge';

interface FrameRect {
  x: number; // left edge, 0..1 of stage width
  y: number; // top edge, 0..1 of stage height
  w: number; // width, 0..1 of stage width
}

const STORAGE_KEY = 'sitemaker.pageViewFrame.v2';
const DEFAULT_RECT: FrameRect = { x: 0.15, y: 0.1, w: 0.7 };
const MIN_W = 0.2;

export const PAGE_ASPECTS = [
  { id: 'desktop', label: 'Desktop', ratio: 16 / 9 },
  { id: 'laptop', label: 'Laptop', ratio: 16 / 10 },
  { id: 'tablet', label: 'Tablet', ratio: 4 / 3 },
  { id: 'phone', label: 'Phone', ratio: 9 / 19.5 },
] as const;

export type AspectId = (typeof PAGE_ASPECTS)[number]['id'];

interface Saved {
  rects: Record<AspectId, FrameRect>;
  poses: Partial<Record<AspectId, CameraPose>>;
  aspect: AspectId;
}

const isPose = (p: unknown): p is CameraPose => {
  const c = p as CameraPose | undefined;
  return (
    !!c &&
    Array.isArray(c.pos) &&
    Array.isArray(c.target) &&
    [...c.pos, ...c.target].length === 6 &&
    [...c.pos, ...c.target].every((n) => typeof n === 'number' && Number.isFinite(n))
  );
};

const defaultRects = (): Record<AspectId, FrameRect> => ({
  desktop: { ...DEFAULT_RECT },
  laptop: { ...DEFAULT_RECT },
  tablet: { ...DEFAULT_RECT, x: 0.2, w: 0.55 },
  phone: { x: 0.4, y: 0.1, w: 0.2 },
});

function load(): Saved {
  const fresh: Saved = { rects: defaultRects(), poses: {}, aspect: 'desktop' };
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<Saved>;
      if (parsed?.rects && typeof parsed.rects === 'object') {
        const aspect = PAGE_ASPECTS.some((a) => a.id === parsed.aspect) ? (parsed.aspect as AspectId) : 'desktop';
        const rects = { ...fresh.rects };
        const poses: Saved['poses'] = {};
        for (const a of PAGE_ASPECTS) {
          const r = (parsed.rects as Partial<Record<AspectId, FrameRect>>)[a.id];
          if (r && [r.x, r.y, r.w].every((n) => typeof n === 'number' && Number.isFinite(n))) rects[a.id] = r;
          const p = parsed.poses?.[a.id];
          if (isPose(p)) poses[a.id] = p;
        }
        return { aspect, rects, poses };
      }
    }
  } catch {
    /* ignore corrupt storage */
  }
  return fresh;
}

/** Saved camera poses and last-used format, for the full-size live view. */
export function readSavedPageViews(): { aspect: AspectId; poses: Partial<Record<AspectId, CameraPose>> } {
  const s = load();
  return { aspect: s.aspect, poses: s.poses };
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/**
 * Overlay that marks what a visitor sees on a page: a browser-shaped window
 * laid over the 3D world. Only the top bar and corner handle capture the
 * pointer, so painting inside the frame still works.
 */
export function PageViewFrame({ pageTitle, onClose }: { pageTitle: string; onClose: () => void }) {
  const stageRef = useRef<HTMLDivElement>(null);
  const [rawSaved, setSaved] = useState<Saved>(load);
  // Hot reload can keep state from an older shape, so fall back to defaults.
  const saved: Saved = rawSaved?.rects?.[rawSaved.aspect]
    ? { ...rawSaved, poses: rawSaved.poses ?? {} }
    : { rects: defaultRects(), poses: {}, aspect: 'desktop' };
  const [stage, setStage] = useState({ w: 1, h: 1 });
  const aspectRef = useRef(saved.aspect);
  aspectRef.current = saved.aspect;

  // Restore this format's camera when the frame opens.
  useEffect(() => {
    const pose = saved.poses[saved.aspect];
    if (pose) setCameraPose(pose);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Remember the camera (zoom and angle) for the format being edited.
  useEffect(() => {
    const id = window.setInterval(() => {
      const pose = getCameraPose();
      if (!pose) return;
      setSaved((s) => {
        const old = s.poses?.[aspectRef.current];
        const same =
          old && [...old.pos, ...old.target].every((n, i) => Math.abs(n - [...pose.pos, ...pose.target][i]) < 0.01);
        return same ? s : { ...s, poses: { ...(s.poses ?? {}), [aspectRef.current]: pose } };
      });
    }, 400);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setStage({ w: el.clientWidth || 1, h: el.clientHeight || 1 }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(saved));
  }, [saved]);

  const ratio = PAGE_ASPECTS.find((a) => a.id === saved.aspect)?.ratio ?? 16 / 9;

  const fit = useCallback(
    (rect: FrameRect, r: number): FrameRect => {
      let w = clamp(rect.w, MIN_W, 1);
      // Keep room for the control bar above and the resize handle below, so a
      // tall phone frame can never push its controls off the stage.
      const topRoom = 44 / stage.h;
      const maxH = Math.max(0.2, 1 - topRoom - 12 / stage.h);
      const maxW = (stage.h * maxH * r) / stage.w;
      if (w > maxW) w = Math.max(0.08, maxW);
      const h = (w * stage.w) / r / stage.h;
      return { w, x: clamp(rect.x, 0, 1 - w), y: clamp(rect.y, topRoom, Math.max(topRoom, 1 - h - 12 / stage.h)) };
    },
    [stage.h, stage.w],
  );

  const drag = (mode: 'move' | 'resize') => (e: React.PointerEvent<HTMLElement>) => {
    e.preventDefault();
    e.stopPropagation();
    const startX = e.clientX;
    const startY = e.clientY;
    const start = saved.rects[saved.aspect];
    const active = saved.aspect;
    const onMove = (ev: PointerEvent) => {
      const dx = (ev.clientX - startX) / stage.w;
      const dy = (ev.clientY - startY) / stage.h;
      setSaved((s) => ({
        ...s,
        rects: {
          ...s.rects,
          [active]: fit(
            mode === 'move' ? { ...start, x: start.x + dx, y: start.y + dy } : { ...start, w: start.w + dx },
            ratio,
          ),
        },
      }));
    };
    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  const setAspect = (aspect: AspectId) => {
    const r = PAGE_ASPECTS.find((a) => a.id === aspect)?.ratio ?? 16 / 9;
    // Save the outgoing format's camera first, then bring back the new one's.
    const outgoing = getCameraPose();
    const incoming = saved.poses[aspect];
    aspectRef.current = aspect;
    if (incoming) setCameraPose(incoming);
    setSaved((s) => ({
      aspect,
      rects: { ...s.rects, [aspect]: fit(s.rects[aspect], r) },
      poses: {
        ...(s.poses ?? {}),
        ...(outgoing ? { [s.aspect]: outgoing } : {}),
        ...(incoming ? { [aspect]: incoming } : outgoing ? { [aspect]: outgoing } : {}),
      },
    }));
  };

  const nudgeKey = (e: React.KeyboardEvent) => {
    const step = e.shiftKey ? 0.05 : 0.01;
    const moves: Record<string, [number, number]> = {
      ArrowLeft: [-step, 0],
      ArrowRight: [step, 0],
      ArrowUp: [0, -step],
      ArrowDown: [0, step],
    };
    const m = moves[e.key];
    if (!m) return;
    e.preventDefault();
    setSaved((s) => {
      const cur = s.rects[s.aspect];
      return { ...s, rects: { ...s.rects, [s.aspect]: fit({ ...cur, x: cur.x + m[0], y: cur.y + m[1] }, ratio) } };
    });
  };

  const { x, y, w } = fit(saved.rects[saved.aspect], ratio);
  const hFrac = (w * stage.w) / ratio / stage.h;
  const px = Math.round(w * 1920);

  return (
    <div ref={stageRef} className="pointer-events-none absolute inset-0 z-20">
      <div
        className="absolute rounded-lg border-2 border-[#F59E0B] shadow-[0_0_0_9999px_rgba(8,10,16,0.55)]"
        style={{ left: `${x * 100}%`, top: `${y * 100}%`, width: `${w * 100}%`, height: `${hFrac * 100}%` }}
      >
        <div
          role="group"
          aria-label="Page view frame controls"
          tabIndex={0}
          onKeyDown={nudgeKey}
          onPointerDown={drag('move')}
          className="pointer-events-auto absolute -top-9 left-0 flex h-8 w-max cursor-grab whitespace-nowrap items-center gap-1.5 rounded-t-lg bg-[#F59E0B] px-2 text-[11px] font-extrabold text-[#1a1203] active:cursor-grabbing focus-visible:outline-2 focus-visible:outline-white"
        >
          <Move size={12} aria-hidden="true" />
          <span className="truncate">{pageTitle} view</span>
          <span className="ml-1 hidden font-semibold opacity-70 sm:inline">{Math.round(w * 100)}% wide</span>
          <span className="mx-1 h-4 w-px bg-black/25" aria-hidden="true" />
          {PAGE_ASPECTS.map((a) => (
            <button
              key={a.id}
              type="button"
              aria-pressed={a.id === saved.aspect}
              onPointerDown={(e) => e.stopPropagation()}
              onClick={() => setAspect(a.id)}
              className={`rounded-md px-1.5 py-0.5 text-[10px] font-extrabold ${
                a.id === saved.aspect ? 'bg-[#1a1203] text-[#F59E0B]' : 'hover:bg-black/15'
              }`}
            >
              {a.label}
            </button>
          ))}
          <button
            type="button"
            aria-label="Reset this view's position and size"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={() =>
              setSaved((s) => ({
                ...s,
                rects: { ...s.rects, [s.aspect]: fit(defaultRects()[s.aspect], ratio) },
              }))
            }
            className="rounded-md p-1 hover:bg-black/15"
          >
            <RotateCcw size={12} aria-hidden="true" />
          </button>
          <button
            type="button"
            aria-label="Hide page view frame"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={onClose}
            className="rounded-md p-1 hover:bg-black/15"
          >
            <X size={12} aria-hidden="true" />
          </button>
        </div>

        <span className="absolute bottom-1.5 left-2 rounded bg-black/55 px-1.5 py-0.5 text-[10px] font-bold text-white">
          Visitor sees this · about {px}px wide
        </span>

        <button
          type="button"
          aria-label="Resize page view frame"
          onPointerDown={drag('resize')}
          className="pointer-events-auto absolute -bottom-2 -right-2 size-5 cursor-nwse-resize rounded-full border-2 border-[#1a1203] bg-[#F59E0B] focus-visible:outline-2 focus-visible:outline-white"
        />
      </div>
    </div>
  );
}
