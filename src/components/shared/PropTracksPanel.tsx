import React, { useMemo, useState } from 'react';
import type { CameraTrackKey, ClipMarker, MotionEasing, PropTrack, PropTrackKey } from '../../types/motion';
import { PROP_TRACK_SHAPES, samplePropTrack } from '../../three/propTracks';

interface PropTracksPanelProps {
  tracks: PropTrack[];
  onChange: (next: PropTrack[]) => void;
  /** Normalized playhead, 0 to 1 */
  playhead: number;
  durationMs: number;
  onSeek?: (timeNorm: number) => void;
  cameraTrack?: CameraTrackKey[];
  onCameraChange?: (next: CameraTrackKey[]) => void;
  captureCamera?: () => { position: [number, number, number]; target: [number, number, number] } | null;
  cameraActive?: boolean;
  onCameraActiveChange?: (active: boolean) => void;
  markers?: ClipMarker[];
  onMarkersChange?: (next: ClipMarker[]) => void;
  /** Render inline inside a tab instead of floating over the stage */
  docked?: boolean;
}

const KEY_EPSILON = 0.006;
const EASINGS: MotionEasing[] = ['smooth', 'linear', 'easeIn', 'easeOut', 'elastic'];

const uid = (p: string) => `${p}_${Math.random().toString(36).slice(2, 9)}`;

const NumField: React.FC<{
  label: string;
  value: number;
  step?: number;
  onCommit: (v: number) => void;
}> = ({ label, value, step = 0.05, onCommit }) => (
  <label className="flex flex-col gap-0.5 text-[9px] font-bold uppercase tracking-wider text-slate-400">
    {label}
    <input
      type="number"
      step={step}
      value={Number.isFinite(value) ? Number(value.toFixed(3)) : 0}
      onChange={(e) => {
        const v = parseFloat(e.target.value);
        if (Number.isFinite(v)) onCommit(v);
      }}
      className="w-full rounded-md border border-white/10 bg-slate-900/80 px-1.5 py-1 text-[11px] font-mono text-slate-100 outline-none focus:border-emerald-400/60"
    />
  </label>
);

export const PropTracksPanel: React.FC<PropTracksPanelProps> = ({
  tracks,
  onChange,
  playhead,
  durationMs,
  onSeek,
  cameraTrack = [],
  onCameraChange,
  captureCamera,
  cameraActive = false,
  onCameraActiveChange,
  markers = [],
  onMarkersChange,
  docked = false,
}) => {
  const [open, setOpen] = useState(true);
  const [selectedId, setSelectedId] = useState<string | null>(tracks[0]?.id ?? null);
  const selected = useMemo(
    () => tracks.find((t) => t.id === selectedId) ?? tracks[0] ?? null,
    [tracks, selectedId]
  );
  const sample = selected ? samplePropTrack(selected, playhead) : null;

  const updateTrack = (id: string, fn: (t: PropTrack) => PropTrack) =>
    onChange(tracks.map((t) => (t.id === id ? fn(t) : t)));

  const addTrack = (shape: PropTrack['shape']) => {
    const meta = PROP_TRACK_SHAPES.find((s) => s.id === shape)!;
    const n = tracks.filter((t) => t.shape === shape).length + 1;
    const key: PropTrackKey = {
      id: uid('pk'),
      time: 0,
      position: [tracks.length * 0.9 + 0.8, 0, 0],
      rotationDeg: [0, 0, 0],
      scale: 1,
      visible: true,
    };
    const track: PropTrack = {
      id: uid('prop'),
      name: `${meta.label} ${n}`,
      shape,
      color: meta.color,
      keys: [key],
    };
    onChange([...tracks, track]);
    setSelectedId(track.id);
  };

  const patchKeyAtPlayhead = (patch: Partial<PropTrackKey>) => {
    if (!selected) return;
    updateTrack(selected.id, (t) => {
      const base = samplePropTrack(t, playhead) ?? {
        position: [0, 0, 0] as [number, number, number],
        rotationDeg: [0, 0, 0] as [number, number, number],
        scale: 1,
        visible: true,
      };
      const existing = t.keys.find((k) => Math.abs(k.time - playhead) < KEY_EPSILON);
      if (existing) {
        return { ...t, keys: t.keys.map((k) => (k === existing ? { ...k, ...patch } : k)) };
      }
      const created: PropTrackKey = { id: uid('pk'), time: playhead, ...base, ...patch };
      return { ...t, keys: [...t.keys, created].sort((a, b) => a.time - b.time) };
    });
  };

  const setVec = (field: 'position' | 'rotationDeg', axis: 0 | 1 | 2, v: number) => {
    if (!sample) return;
    const next = [...sample[field]] as [number, number, number];
    next[axis] = v;
    patchKeyAtPlayhead({ [field]: next } as Partial<PropTrackKey>);
  };

  const keyAtPlayhead = selected?.keys.find((k) => Math.abs(k.time - playhead) < KEY_EPSILON);

  return (
    <div
      className={
        docked
          ? 'rounded-xl border border-white/10 bg-slate-950/90 text-slate-100'
          : 'pointer-events-auto absolute right-3 top-3 z-20 w-72 max-h-[calc(100%-1.5rem)] overflow-y-auto rounded-xl border border-white/10 bg-slate-950/90 text-slate-100 shadow-xl backdrop-blur'
      }
    >
      {!docked && (
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          className="flex w-full items-center justify-between px-3 py-2 text-[11px] font-black uppercase tracking-widest text-emerald-300"
          aria-expanded={open}
        >
          Scene props
          <span className="text-slate-400">{tracks.length}</span>
        </button>
      )}

      {(open || docked) && (
        <div className={`flex flex-col gap-3 p-3 ${docked ? '' : 'border-t border-white/10'}`}>
          <div className="flex flex-wrap gap-1">
            {PROP_TRACK_SHAPES.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => addTrack(s.id)}
                className="rounded-md border border-white/10 bg-white/5 px-2 py-1 text-[10px] font-bold text-slate-200 hover:border-emerald-400/60 hover:bg-emerald-400/10"
              >
                + {s.label}
              </button>
            ))}
          </div>

          {tracks.length === 0 && (
            <p className="text-[11px] leading-relaxed text-slate-400">
              Add a log, rock or any prop. Move the playhead and change a value to keyframe it, just like the character.
            </p>
          )}

          {tracks.length > 0 && (
            <div className="flex flex-col gap-1">
              {tracks.map((t) => (
                <div key={t.id} className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setSelectedId(t.id)}
                    className={`flex-1 truncate rounded-md px-2 py-1 text-left text-[11px] font-bold ${
                      selected?.id === t.id ? 'bg-emerald-400/20 text-emerald-200' : 'bg-white/5 text-slate-300'
                    }`}
                  >
                    {t.name}
                  </button>
                  <div
                    className="relative h-4 flex-[1.4] rounded bg-white/5"
                    aria-label={`${t.name} keyframes`}
                  >
                    {t.keys.map((k) => (
                      <button
                        key={k.id}
                        type="button"
                        title={`${Math.round(k.time * durationMs)} ms`}
                        onClick={() => {
                          setSelectedId(t.id);
                          onSeek?.(k.time);
                        }}
                        className="absolute top-1/2 h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rotate-45 rounded-[2px] bg-amber-300"
                        style={{ left: `${k.time * 100}%` }}
                      >
                        <span className="sr-only">Key at {Math.round(k.time * durationMs)} ms</span>
                      </button>
                    ))}
                    <div
                      className="pointer-events-none absolute inset-y-0 w-px bg-emerald-300"
                      style={{ left: `${playhead * 100}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}

          {selected && sample && (
            <div className="flex flex-col gap-2 rounded-lg border border-white/10 bg-white/[0.03] p-2">
              <div className="flex items-center gap-2">
                <input
                  value={selected.name}
                  onChange={(e) => updateTrack(selected.id, (t) => ({ ...t, name: e.target.value }))}
                  aria-label="Prop name"
                  className="min-w-0 flex-1 rounded-md border border-white/10 bg-slate-900/80 px-2 py-1 text-[11px] text-slate-100 outline-none focus:border-emerald-400/60"
                />
                <input
                  type="color"
                  value={selected.color}
                  onChange={(e) => updateTrack(selected.id, (t) => ({ ...t, color: e.target.value }))}
                  aria-label="Prop color"
                  className="h-6 w-7 cursor-pointer rounded border border-white/10 bg-transparent"
                />
              </div>

              <div className="grid grid-cols-3 gap-1.5">
                <NumField label="X" value={sample.position[0]} onCommit={(v) => setVec('position', 0, v)} />
                <NumField label="Y" value={sample.position[1]} onCommit={(v) => setVec('position', 1, v)} />
                <NumField label="Z" value={sample.position[2]} onCommit={(v) => setVec('position', 2, v)} />
                <NumField label="Rot X" step={5} value={sample.rotationDeg[0]} onCommit={(v) => setVec('rotationDeg', 0, v)} />
                <NumField label="Rot Y" step={5} value={sample.rotationDeg[1]} onCommit={(v) => setVec('rotationDeg', 1, v)} />
                <NumField label="Rot Z" step={5} value={sample.rotationDeg[2]} onCommit={(v) => setVec('rotationDeg', 2, v)} />
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                <NumField label="Scale" value={sample.scale} onCommit={(v) => patchKeyAtPlayhead({ scale: Math.max(0.05, v) })} />
                <label className="flex flex-col gap-0.5 text-[9px] font-bold uppercase tracking-wider text-slate-400">
                  Ease into next
                  <select
                    value={keyAtPlayhead?.easing ?? 'smooth'}
                    disabled={!keyAtPlayhead}
                    onChange={(e) => patchKeyAtPlayhead({ easing: e.target.value as MotionEasing })}
                    className="rounded-md border border-white/10 bg-slate-900/80 px-1 py-1 text-[11px] text-slate-100 disabled:opacity-40"
                  >
                    {EASINGS.map((e) => (
                      <option key={e} value={e}>
                        {e}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => patchKeyAtPlayhead({})}
                  className="rounded-md bg-emerald-500/20 px-2 py-1 text-[10px] font-bold text-emerald-200 hover:bg-emerald-500/30"
                >
                  {keyAtPlayhead ? 'Key set' : 'Key here'}
                </button>
                <button
                  type="button"
                  onClick={() => patchKeyAtPlayhead({ visible: !sample.visible })}
                  className="rounded-md bg-white/5 px-2 py-1 text-[10px] font-bold text-slate-200 hover:bg-white/10"
                >
                  {sample.visible ? 'Hide from here' : 'Show from here'}
                </button>
                <button
                  type="button"
                  disabled={!keyAtPlayhead}
                  onClick={() => patchKeyAtPlayhead({ hold: !keyAtPlayhead?.hold })}
                  title="Hold keeps this pose until the next key, then snaps"
                  className={`rounded-md px-2 py-1 text-[10px] font-bold disabled:opacity-40 ${
                    keyAtPlayhead?.hold ? 'bg-amber-400/25 text-amber-200' : 'bg-white/5 text-slate-200 hover:bg-white/10'
                  }`}
                >
                  {keyAtPlayhead?.hold ? 'Hold on' : 'Hold'}
                </button>
                <button
                  type="button"
                  disabled={!keyAtPlayhead || selected.keys.length <= 1}
                  onClick={() =>
                    updateTrack(selected.id, (t) => ({ ...t, keys: t.keys.filter((k) => k !== keyAtPlayhead) }))
                  }
                  className="rounded-md bg-white/5 px-2 py-1 text-[10px] font-bold text-slate-200 hover:bg-white/10 disabled:opacity-40"
                >
                  Delete key
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onChange(tracks.filter((t) => t.id !== selected.id));
                    setSelectedId(null);
                  }}
                  className="ml-auto rounded-md bg-red-500/15 px-2 py-1 text-[10px] font-bold text-red-300 hover:bg-red-500/25"
                >
                  Remove prop
                </button>
              </div>
            </div>
          )}

          {onCameraChange && (
            <div className="flex flex-col gap-2 rounded-lg border border-white/10 bg-white/[0.03] p-2">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-black uppercase tracking-widest text-sky-300">Camera</span>
                <label className="flex items-center gap-1.5 text-[10px] font-bold text-slate-300">
                  <input
                    type="checkbox"
                    checked={cameraActive}
                    onChange={(e) => onCameraActiveChange?.(e.target.checked)}
                  />
                  Follow track
                </label>
              </div>
              <div className="relative h-4 rounded bg-white/5" aria-label="Camera keyframes">
                {cameraTrack.map((k) => (
                  <button
                    key={k.id}
                    type="button"
                    title={`${Math.round(k.time * durationMs)} ms${k.hold ? ' (hold)' : ''}`}
                    onClick={() => onSeek?.(k.time)}
                    className={`absolute top-1/2 h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rotate-45 rounded-[2px] ${
                      k.hold ? 'bg-amber-300' : 'bg-sky-300'
                    }`}
                    style={{ left: `${k.time * 100}%` }}
                  >
                    <span className="sr-only">Camera key at {Math.round(k.time * durationMs)} ms</span>
                  </button>
                ))}
                <div
                  className="pointer-events-none absolute inset-y-0 w-px bg-emerald-300"
                  style={{ left: `${playhead * 100}%` }}
                />
              </div>
              <p className="text-[10px] leading-relaxed text-slate-400">
                Orbit the view where you want it, then press Key camera. Turn on Follow track to play it back.
              </p>
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    const view = captureCamera?.();
                    if (!view) return;
                    const existing = cameraTrack.find((k) => Math.abs(k.time - playhead) < KEY_EPSILON);
                    const created: CameraTrackKey = {
                      id: existing?.id ?? uid('ck'),
                      time: existing?.time ?? playhead,
                      easing: existing?.easing,
                      hold: existing?.hold,
                      position: view.position,
                      target: view.target,
                    };
                    const rest = cameraTrack.filter((k) => k !== existing);
                    onCameraChange([...rest, created].sort((a, b) => a.time - b.time));
                  }}
                  className="rounded-md bg-sky-500/20 px-2 py-1 text-[10px] font-bold text-sky-200 hover:bg-sky-500/30"
                >
                  Key camera
                </button>
                <button
                  type="button"
                  disabled={!cameraTrack.some((k) => Math.abs(k.time - playhead) < KEY_EPSILON)}
                  onClick={() =>
                    onCameraChange(
                      cameraTrack.map((k) => (Math.abs(k.time - playhead) < KEY_EPSILON ? { ...k, hold: !k.hold } : k))
                    )
                  }
                  className="rounded-md bg-white/5 px-2 py-1 text-[10px] font-bold text-slate-200 hover:bg-white/10 disabled:opacity-40"
                >
                  Cut (hold)
                </button>
                <button
                  type="button"
                  disabled={!cameraTrack.some((k) => Math.abs(k.time - playhead) < KEY_EPSILON)}
                  onClick={() =>
                    onCameraChange(cameraTrack.filter((k) => Math.abs(k.time - playhead) >= KEY_EPSILON))
                  }
                  className="rounded-md bg-white/5 px-2 py-1 text-[10px] font-bold text-slate-200 hover:bg-white/10 disabled:opacity-40"
                >
                  Delete key
                </button>
              </div>
            </div>
          )}

          {onMarkersChange && (
            <div className="flex flex-col gap-2 rounded-lg border border-white/10 bg-white/[0.03] p-2">
              <span className="text-[10px] font-black uppercase tracking-widest text-fuchsia-300">Markers</span>
              <div className="relative h-4 rounded bg-white/5" aria-label="Markers">
                {markers.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    title={`${m.name} at ${Math.round(m.time * durationMs)} ms`}
                    onClick={() => onSeek?.(m.time)}
                    className="absolute top-0 h-4 w-1 -translate-x-1/2 rounded-sm bg-fuchsia-400"
                    style={{ left: `${m.time * 100}%` }}
                  >
                    <span className="sr-only">Marker {m.name}</span>
                  </button>
                ))}
                <div
                  className="pointer-events-none absolute inset-y-0 w-px bg-emerald-300"
                  style={{ left: `${playhead * 100}%` }}
                />
              </div>
              <button
                type="button"
                onClick={() =>
                  onMarkersChange(
                    [...markers, { id: uid('mk'), time: playhead, name: `cue ${markers.length + 1}` }].sort(
                      (a, b) => a.time - b.time
                    )
                  )
                }
                className="self-start rounded-md bg-fuchsia-500/20 px-2 py-1 text-[10px] font-bold text-fuchsia-200 hover:bg-fuchsia-500/30"
              >
                Add marker at playhead
              </button>
              {markers.map((m) => (
                <div key={m.id} className="flex items-center gap-1.5">
                  <input
                    value={m.name}
                    aria-label="Marker name"
                    onChange={(e) =>
                      onMarkersChange(markers.map((x) => (x.id === m.id ? { ...x, name: e.target.value } : x)))
                    }
                    className="min-w-0 flex-1 rounded-md border border-white/10 bg-slate-900/80 px-2 py-1 text-[11px] text-slate-100 outline-none focus:border-fuchsia-400/60"
                  />
                  <span className="font-mono text-[10px] text-slate-400">{Math.round(m.time * durationMs)}ms</span>
                  <button
                    type="button"
                    aria-label={`Delete marker ${m.name}`}
                    onClick={() => onMarkersChange(markers.filter((x) => x.id !== m.id))}
                    className="rounded-md bg-red-500/15 px-1.5 py-0.5 text-[10px] font-bold text-red-300 hover:bg-red-500/25"
                  >
                    x
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
