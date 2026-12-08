import { Play, Plus, Trash2 } from 'lucide-react';
import { Color, Group, Slider, Toggle } from './DesignInspector';
import { MOTION_PRESETS, PARTICLES, TEXTURES, motionFromPreset } from './designFx';
import type { CharAnim, MotionKey, MotionSpec, TypeStyle } from './designTypes';

const chip = (on: boolean) =>
  `rounded-lg px-2 py-2 text-xs font-semibold transition focus-visible:outline-2 focus-visible:outline-[#f2b84b] ${
    on ? 'bg-[#f2b84b] text-[#0e1d18]' : 'bg-[#0e1d18] text-[#f3ead3] ring-1 ring-[#f3ead3]/15 hover:ring-[#f2b84b]'
  }`;

const CHAR_ANIMS: { id: CharAnim; label: string }[] = [
  { id: 'none', label: 'None' },
  { id: 'rise', label: 'Rise' },
  { id: 'fade', label: 'Fade' },
  { id: 'drop', label: 'Drop' },
  { id: 'flicker', label: 'Flicker' },
];

const newKey = (t: number): MotionKey => ({ t, x: 0, y: 0, scale: 1, rotate: 0, opacity: 1, blur: 0 });

export function FxGroups({ t, onType }: { t: TypeStyle; onType: (patch: Partial<TypeStyle>) => void }) {
  const motion = t.motion;
  const setMotion = (next: MotionSpec | null) => onType({ motion: next });
  const patchMotion = (patch: Partial<MotionSpec>) => {
    if (!motion) return;
    setMotion({ ...motion, preset: 'custom', ...patch });
  };
  const patchKey = (i: number, patch: Partial<MotionKey>) => {
    if (!motion) return;
    patchMotion({ keys: motion.keys.map((k, n) => (n === i ? { ...k, ...patch } : k)) });
  };

  return (
    <>
      <Group title="Material">
        <div className="grid grid-cols-3 gap-1.5">
          {TEXTURES.map((x) => (
            <button
              key={x.id}
              type="button"
              aria-pressed={t.texture === x.id}
              onClick={() => onType({ texture: x.id })}
              className={`flex flex-col items-center gap-1 rounded-lg px-1.5 py-2 text-[11px] font-semibold leading-tight transition focus-visible:outline-2 focus-visible:outline-[#f2b84b] ${
                t.texture === x.id ? 'bg-[#f2b84b] text-[#0e1d18]' : 'bg-[#0e1d18] text-[#f3ead3] ring-1 ring-[#f3ead3]/15 hover:ring-[#f2b84b]'
              }`}
            >
              <span
                aria-hidden="true"
                className="size-6 rounded-full ring-1 ring-black/30"
                style={{ background: x.swatch }}
              />
              {x.label}
            </button>
          ))}
        </div>
        <Slider name="Roughness" value={t.rough} min={0} max={10} onChange={(rough) => onType({ rough })} />
        <p className="text-xs leading-relaxed text-[#f3ead3]/60">
          Roughness chews the edges, like worn wood or broken twigs. It works best on heavy fonts.
        </p>
      </Group>

      <Group title="Letters arrive">
        <div className="grid grid-cols-5 gap-1.5">
          {CHAR_ANIMS.map((c) => (
            <button key={c.id} type="button" aria-pressed={t.charAnim === c.id} onClick={() => onType({ charAnim: c.id })} className={chip(t.charAnim === c.id)}>
              {c.label}
            </button>
          ))}
        </div>
      </Group>

      <Group title="Magic around the words">
        <div className="grid grid-cols-3 gap-1.5">
          {PARTICLES.map((p) => (
            <button key={p.id} type="button" aria-pressed={t.particles === p.id} onClick={() => onType({ particles: p.id })} className={chip(t.particles === p.id)}>
              {p.label}
            </button>
          ))}
        </div>
        {t.particles !== 'none' && (
          <>
            <Slider name="How many" value={t.particleCount} min={3} max={40} onChange={(particleCount) => onType({ particleCount })} />
            <Color name="Colour" value={t.particleColor || PARTICLES.find((p) => p.id === t.particles)?.color || '#ffffff'} onChange={(particleColor) => onType({ particleColor })} />
          </>
        )}
      </Group>

      <Group title="Keyframe timeline">
        <div className="grid grid-cols-2 gap-1.5">
          <button type="button" aria-pressed={!motion} onClick={() => setMotion(null)} className={chip(!motion)}>
            No motion
          </button>
          {MOTION_PRESETS.map((m) => (
            <button
              key={m.id}
              type="button"
              aria-pressed={motion?.preset === m.id}
              onClick={() => setMotion(motionFromPreset(m.id, (motion?.run ?? 0) + 1))}
              className={chip(motion?.preset === m.id)}
            >
              {m.label}
            </button>
          ))}
        </div>

        {motion && (
          <div className="flex flex-col gap-3 rounded-xl bg-[#0e1d18] p-3 ring-1 ring-[#f3ead3]/10">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-[#f3ead3]/80">{motion.preset === 'custom' ? 'Your own motion' : 'Edit this motion'}</span>
              <button
                type="button"
                onClick={() => patchMotion({ run: motion.run + 1, preset: motion.preset })}
                className="flex items-center gap-1.5 rounded-full bg-[#f2b84b] px-3 py-1.5 text-xs font-bold text-[#0e1d18] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f3ead3]"
              >
                <Play className="size-3.5" aria-hidden="true" />
                Play
              </button>
            </div>
            <Slider name="Length" value={motion.duration} min={0.2} max={12} step={0.1} unit="s" onChange={(duration) => patchMotion({ duration })} />
            <Slider name="Wait first" value={motion.delay} min={0} max={6} step={0.1} unit="s" onChange={(delay) => patchMotion({ delay })} />
            <Toggle name="Repeat forever" on={motion.loop} onChange={(loop) => patchMotion({ loop })} />

            <div className="flex flex-col gap-3">
              {motion.keys.map((k, i) => (
                <fieldset key={i} className="flex flex-col gap-2 rounded-lg border border-[#f3ead3]/10 p-2.5">
                  <legend className="px-1 text-[11px] font-semibold uppercase tracking-wide text-[#f2b84b]">Key {i + 1}</legend>
                  <Slider name="At" value={k.t} min={0} max={100} unit="%" onChange={(v) => patchKey(i, { t: v })} />
                  <Slider name="Across" value={k.x} min={-300} max={300} unit="px" onChange={(v) => patchKey(i, { x: v })} />
                  <Slider name="Up / down" value={k.y} min={-300} max={300} unit="px" onChange={(v) => patchKey(i, { y: v })} />
                  <Slider name="Size" value={k.scale} min={0.1} max={3} step={0.05} onChange={(v) => patchKey(i, { scale: v })} />
                  <Slider name="Turn" value={k.rotate} min={-180} max={180} unit="°" onChange={(v) => patchKey(i, { rotate: v })} />
                  <Slider name="Visible" value={k.opacity} min={0} max={1} step={0.05} onChange={(v) => patchKey(i, { opacity: v })} />
                  <Slider name="Blur" value={k.blur} min={0} max={30} unit="px" onChange={(v) => patchKey(i, { blur: v })} />
                  {motion.keys.length > 2 && (
                    <button
                      type="button"
                      onClick={() => patchMotion({ keys: motion.keys.filter((_, n) => n !== i) })}
                      className="flex items-center gap-1.5 self-end text-xs text-[#f3ead3]/70 hover:text-[#f2b84b] focus-visible:outline-2 focus-visible:outline-[#f2b84b]"
                    >
                      <Trash2 className="size-3.5" aria-hidden="true" />
                      Remove key
                    </button>
                  )}
                </fieldset>
              ))}
            </div>
            {motion.keys.length < 8 && (
              <button
                type="button"
                onClick={() => patchMotion({ keys: [...motion.keys, newKey(50)].sort((a, b) => a.t - b.t) })}
                className="flex items-center justify-center gap-1.5 rounded-lg bg-[#16302a] px-3 py-2 text-xs font-semibold ring-1 ring-[#f3ead3]/20 hover:ring-[#f2b84b] focus-visible:outline-2 focus-visible:outline-[#f2b84b]"
              >
                <Plus className="size-3.5" aria-hidden="true" />
                Add a keyframe
              </button>
            )}
          </div>
        )}
      </Group>
    </>
  );
}
