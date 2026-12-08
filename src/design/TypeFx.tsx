import { useEffect, useMemo, useRef, type CSSProperties, type RefObject } from 'react';
import { PARTICLE_BY_ID, ROUGH_FILTER_IDS, motionToKeyframes } from './designFx';
import type { MotionSpec } from './designTypes';

let filtersMounted = false;

export function ensureRoughFilters() {
  if (filtersMounted || typeof document === 'undefined') return;
  if (document.getElementById('dz-rough-filters')) {
    filtersMounted = true;
    return;
  }
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('id', 'dz-rough-filters');
  svg.setAttribute('width', '0');
  svg.setAttribute('height', '0');
  svg.setAttribute('aria-hidden', 'true');
  svg.style.position = 'absolute';
  const defs = document.createElementNS(ns, 'defs');
  for (const f of ROUGH_FILTER_IDS) {
    const filter = document.createElementNS(ns, 'filter');
    filter.setAttribute('id', f.id);
    filter.setAttribute('x', '-5%');
    filter.setAttribute('y', '-10%');
    filter.setAttribute('width', '110%');
    filter.setAttribute('height', '120%');
    const turb = document.createElementNS(ns, 'feTurbulence');
    turb.setAttribute('type', 'fractalNoise');
    turb.setAttribute('baseFrequency', String(f.freq));
    turb.setAttribute('numOctaves', '3');
    turb.setAttribute('seed', '7');
    turb.setAttribute('result', 'n');
    const disp = document.createElementNS(ns, 'feDisplacementMap');
    disp.setAttribute('in', 'SourceGraphic');
    disp.setAttribute('in2', 'n');
    disp.setAttribute('scale', String(f.scale));
    disp.setAttribute('xChannelSelector', 'R');
    disp.setAttribute('yChannelSelector', 'G');
    filter.append(turb, disp);
    defs.append(filter);
  }
  svg.append(defs);
  document.body.append(svg);
  filtersMounted = true;
}

const seeded = (i: number, salt: number) => {
  const x = Math.sin(i * 127.1 + salt * 311.7) * 43758.5453;
  return x - Math.floor(x);
};

export function ParticleLayer({ id, count, color }: { id: string; count: number; color: string }) {
  const def = PARTICLE_BY_ID.get(id);
  const n = Math.max(3, Math.min(40, Math.round(count)));
  const items = useMemo(() => {
    if (!def || id === 'none') return [];
    return Array.from({ length: n }, (_, i) => {
      const size = def.size[0] + seeded(i, 1) * (def.size[1] - def.size[0]);
      const dur = def.dur[0] + seeded(i, 2) * (def.dur[1] - def.dur[0]);
      return {
        left: seeded(i, 3) * 100,
        top: seeded(i, 4) * 100,
        size,
        dur,
        delay: -seeded(i, 5) * dur,
        dx: (seeded(i, 6) - 0.5) * 90,
        dy: (seeded(i, 7) - 0.5) * 70,
        rot: seeded(i, 8) * 360,
      };
    });
  }, [def, id, n]);

  if (!def || items.length === 0) return null;
  const tint = color || def.color;

  return (
    <div className="dz-fx-layer" aria-hidden="true">
      {items.map((p, i) => (
        <span
          key={i}
          className={`dz-p dz-p-${def.shape} dz-pm-${def.motion}`}
          style={
            {
              left: `${p.left}%`,
              top: `${p.top}%`,
              width: p.size,
              height: def.shape === 'streak' ? p.size * 14 : p.size,
              '--c': tint,
              '--dx': `${p.dx}px`,
              '--dy': `${p.dy}px`,
              '--rot': `${p.rot}deg`,
              animationDuration: `${p.dur}s`,
              animationDelay: `${p.delay}s`,
            } as CSSProperties
          }
        />
      ))}
    </div>
  );
}

export function useMotion(ref: RefObject<HTMLElement | null>, spec: MotionSpec | null) {
  const sig = spec ? JSON.stringify(spec) : '';
  useEffect(() => {
    const el = ref.current;
    if (!el || !spec || spec.keys.length < 2) return undefined;
    if (typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    const { frames, options } = motionToKeyframes(spec);
    const anim = el.animate(frames, options);
    return () => anim.cancel();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sig, ref]);
}
