import React, { useEffect, useMemo, useState } from 'react';
import { Film, Package, Play, Plus, Search, Star, Trash2, Upload, RotateCcw, Crosshair } from 'lucide-react';
import type { CustomClipSlot, PropTrack } from '../../types/motion';
import { PROP_MOTION_TEMPLATES } from '../../three/propMotionTemplates';

export interface MotionLibraryItem {
  id: string;
  name: string;
  source: 'builtin' | 'mixamo' | 'custom' | 'ai';
  slot: CustomClipSlot;
  slotLabel: string;
  duration: number;
  keys: number;
  isDefault: boolean;
  deletable: boolean;
}

interface MotionLibraryPanelProps {
  actors: { id: string; label: string }[];
  selectedActorId: string;
  selectedActorLabel: string;
  onSelectActor: (id: string) => void;
  items: MotionLibraryItem[];
  allItems: MotionLibraryItem[];
  activeItemId: string | null;
  playheadSec: number;
  onPreview: (id: string) => void;
  onAssignToTimeline: (id: string) => void;
  onSetDefault: (id: string) => void;
  onClearDefault: (slot: CustomClipSlot) => void;
  onDelete: (id: string) => void;
  onImport: () => void;
  propTracks: PropTrack[];
  selectedPropTrackId: string | null;
  onSelectPropTrack: (id: string) => void;
  onApplyPropMotion: (templateId: string) => void;
}

const SOURCE_STYLE: Record<MotionLibraryItem['source'], { label: string; cls: string }> = {
  builtin: { label: 'Built-in', cls: 'bg-slate-200 text-slate-700 dark:bg-white/10 dark:text-[#CDC2A6]' },
  mixamo: { label: 'Mixamo', cls: 'bg-[#3B82F6]/15 text-[#2563EB] dark:text-[#93C5FD]' },
  custom: { label: 'Mine', cls: 'bg-[#20B46A]/15 text-[#16A34A] dark:text-[#34D399]' },
  ai: { label: 'AI', cls: 'bg-[#A855F7]/15 text-[#9333EA] dark:text-[#D8B4FE]' },
};

type SourceFilter = 'all' | MotionLibraryItem['source'];

export const MotionLibraryPanel: React.FC<MotionLibraryPanelProps> = ({
  actors,
  selectedActorId,
  selectedActorLabel,
  onSelectActor,
  items,
  allItems,
  activeItemId,
  playheadSec,
  onPreview,
  onAssignToTimeline,
  onSetDefault,
  onClearDefault,
  onDelete,
  onImport,
  propTracks,
  selectedPropTrackId,
  onSelectPropTrack,
  onApplyPropMotion,
}) => {
  const [tab, setTab] = useState<'character' | 'prop'>('character');
  const [scope, setScope] = useState<'actor' | 'all'>('actor');
  const [query, setQuery] = useState('');
  const [sourceFilter, setSourceFilter] = useState<SourceFilter>('all');
  const [confirmId, setConfirmId] = useState<string | null>(null);

  useEffect(() => {
    setScope('actor');
    setConfirmId(null);
  }, [selectedActorId]);

  const visible = useMemo(() => {
    const base = scope === 'all' ? allItems : items;
    const q = query.trim().toLowerCase();
    return base.filter((it) => {
      if (sourceFilter !== 'all' && it.source !== sourceFilter) return false;
      if (!q) return true;
      return it.name.toLowerCase().includes(q) || it.slotLabel.toLowerCase().includes(q);
    });
  }, [scope, items, allItems, query, sourceFilter]);

  const sourceChips: { id: SourceFilter; label: string }[] = [
    { id: 'all', label: 'All' },
    { id: 'builtin', label: 'Built-in' },
    { id: 'mixamo', label: 'Mixamo' },
    { id: 'custom', label: 'Mine' },
  ];

  const tabBtn = (id: 'character' | 'prop', label: string, icon: React.ReactNode) => (
    <button
      type="button"
      role="tab"
      aria-selected={tab === id}
      onClick={() => setTab(id)}
      className={`flex-1 inline-flex items-center justify-center gap-1.5 px-2 py-1.5 rounded-md text-[11px] font-black tracking-[0.1em] uppercase transition-colors ${
        tab === id
          ? 'bg-[#F2B84B]/20 text-[#D97706] dark:text-[#FBBF24]'
          : 'text-slate-400 dark:text-[#A9AE9A] hover:text-slate-700 dark:hover:text-white'
      }`}
    >
      {icon}
      <span>{label}</span>
    </button>
  );

  return (
    <div className="flex flex-col min-h-0 h-full">
      <div className="shrink-0 pb-2 mb-2.5 border-b border-slate-200/75 dark:border-white/[0.08]">
        <div className="text-[10px] font-black tracking-[0.14em] uppercase text-slate-400 dark:text-[#A9AE9A] mb-1.5">
          Motion Library
        </div>
        <div role="tablist" aria-label="Motion library" className="flex items-center gap-1">
          {tabBtn('character', 'Character', <Film size={12} />)}
          {tabBtn('prop', 'Prop', <Package size={12} />)}
        </div>
      </div>

      {tab === 'character' ? (
        <>
          <div className="shrink-0 space-y-2 mb-2.5">
            <div className="flex items-center gap-1.5">
              <select
                value={scope === 'all' ? 'all' : selectedActorId}
                onChange={(e) => {
                  if (e.target.value === 'all') setScope('all');
                  else {
                    setScope('actor');
                    onSelectActor(e.target.value);
                  }
                }}
                aria-label="Filter motions by character"
                className="flex-1 min-w-0 px-2 py-1.5 rounded-lg bg-slate-100 dark:bg-[#1E3A31] border border-slate-200/70 dark:border-white/[0.08] text-xs font-bold"
              >
                <option value="all">All characters</option>
                {actors.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.label}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={onImport}
                title="Import a Mixamo library. Imported motions are saved to the project."
                className="px-2 py-1.5 rounded-lg bg-[#3B82F6] hover:bg-[#2563EB] text-white text-[10px] font-extrabold inline-flex items-center gap-1 shrink-0"
              >
                <Upload size={11} />
                <span>Mixamo</span>
              </button>
            </div>
            <div className="relative">
              <Search size={12} className="absolute left-2 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search motions"
                aria-label="Search motions"
                className="w-full pl-7 pr-2 py-1.5 rounded-lg bg-slate-100 dark:bg-[#1E3A31] border border-slate-200/70 dark:border-white/[0.08] text-xs font-semibold"
              />
            </div>
            <div className="flex flex-wrap gap-1">
              {sourceChips.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setSourceFilter(c.id)}
                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                    sourceFilter === c.id
                      ? 'bg-[#F2B84B] text-[#0E1D18]'
                      : 'bg-slate-100 dark:bg-[#1E3A31] text-slate-600 dark:text-[#CDC2A6]'
                  }`}
                >
                  {c.label}
                </button>
              ))}
            </div>
            <div className="text-[10px] text-slate-500 dark:text-[#A9AE9A] tabular-nums">
              {scope === 'all' ? 'Whole project' : selectedActorLabel} · {visible.length} motions · playhead at{' '}
              {playheadSec.toFixed(2)}s
            </div>
          </div>

          <div className="flex-1 min-h-0 overflow-y-auto maker-scroll pr-0.5 space-y-1.5">
            {visible.length === 0 && (
              <div className="rounded-xl border border-dashed border-slate-300 dark:border-white/[0.1] p-3 text-[11px] text-slate-500 dark:text-[#A9AE9A] leading-relaxed">
                Nothing here yet. Use <strong>Mixamo</strong> to import a library once. It stays in the project.
              </div>
            )}
            {visible.map((it) => {
              const active = activeItemId === it.id;
              const src = SOURCE_STYLE[it.source];
              const confirming = confirmId === it.id;
              return (
                <div
                  key={it.id}
                  className={`p-2 rounded-xl border transition-colors ${
                    active
                      ? 'border-[#F2B84B] bg-[#F2B84B]/10'
                      : 'border-slate-200/75 dark:border-white/[0.08] bg-slate-50 dark:bg-[#0E1D18]'
                  }`}
                >
                  <button type="button" onClick={() => onPreview(it.id)} className="w-full text-left">
                    <div className="flex items-center justify-between gap-1.5">
                      <span className="text-xs font-extrabold truncate text-slate-900 dark:text-white">{it.name}</span>
                      <span className={`px-1.5 py-0.5 rounded text-[9px] font-extrabold shrink-0 ${src.cls}`}>
                        {src.label}
                      </span>
                    </div>
                    <div className="text-[10px] text-slate-500 dark:text-[#A9AE9A] tabular-nums truncate">
                      {it.slotLabel} · {it.duration.toFixed(1)}s{it.keys ? ` · ${it.keys} keys` : ''}
                      {it.isDefault ? ' · default' : ''}
                    </div>
                  </button>

                  {confirming ? (
                    <div className="mt-1.5 p-2 rounded-lg bg-[#F2545B]/12 border border-[#F2545B]/40 space-y-1.5">
                      <div className="text-[11px] font-bold text-[#DC2626] dark:text-[#FCA5A5]">
                        Delete &quot;{it.name}&quot; from the library? This can&apos;t be undone.
                      </div>
                      <div className="flex gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            onDelete(it.id);
                            setConfirmId(null);
                          }}
                          className="flex-1 px-2 py-1 rounded-md bg-[#DC2626] hover:bg-[#B91C1C] text-white text-[10px] font-extrabold"
                        >
                          Yes, delete
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmId(null)}
                          className="flex-1 px-2 py-1 rounded-md bg-slate-200 dark:bg-[#1E3A31] text-slate-700 dark:text-white text-[10px] font-bold"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="mt-1.5 flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => onAssignToTimeline(it.id)}
                        title={`Place on the timeline at ${playheadSec.toFixed(2)}s for ${selectedActorLabel}`}
                        className="flex-1 px-2 py-1 rounded-md bg-[#20B46A] hover:bg-[#1A9E5C] text-white text-[10px] font-extrabold inline-flex items-center justify-center gap-1"
                      >
                        <Crosshair size={10} />
                        <span>Assign to timeline</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => (it.isDefault ? onClearDefault(it.slot) : onSetDefault(it.id))}
                        title={
                          it.isDefault
                            ? `Restore the built-in ${it.slotLabel}`
                            : `Make this the default ${it.slotLabel} for ${selectedActorLabel}`
                        }
                        className={`p-1.5 rounded-md ${
                          it.isDefault
                            ? 'bg-[#F2B84B] text-[#0E1D18]'
                            : 'bg-slate-200/80 dark:bg-[#1E3A31] text-slate-600 dark:text-[#CDC2A6] hover:bg-[#F2B84B] hover:text-[#0E1D18]'
                        }`}
                      >
                        {it.isDefault && it.source === 'builtin' ? <RotateCcw size={11} /> : <Star size={11} className={it.isDefault ? 'fill-current' : ''} />}
                      </button>
                      <button
                        type="button"
                        onClick={() => onPreview(it.id)}
                        title="Preview in the viewport"
                        className="p-1.5 rounded-md bg-slate-200/80 dark:bg-[#1E3A31] text-slate-600 dark:text-[#CDC2A6] hover:text-slate-900 dark:hover:text-white"
                      >
                        <Play size={11} />
                      </button>
                      {it.deletable && (
                        <button
                          type="button"
                          onClick={() => setConfirmId(it.id)}
                          title="Delete from library"
                          className="p-1.5 rounded-md text-slate-400 hover:text-[#F2545B] hover:bg-[#F2545B]/10"
                        >
                          <Trash2 size={11} />
                        </button>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </>
      ) : (
        <>
          <div className="shrink-0 space-y-2 mb-2.5">
            {propTracks.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-300 dark:border-white/[0.1] p-3 text-[11px] text-slate-500 dark:text-[#A9AE9A] leading-relaxed">
                Add a prop in the <strong>Scene Props</strong> tab on the left, then pick a motion here to place it at
                the playhead.
              </div>
            ) : (
              <label className="block space-y-1">
                <span className="text-[10px] font-black tracking-[0.12em] uppercase text-slate-400 dark:text-[#A9AE9A]">
                  Apply to prop
                </span>
                <select
                  value={selectedPropTrackId ?? propTracks[0].id}
                  onChange={(e) => onSelectPropTrack(e.target.value)}
                  className="w-full px-2 py-1.5 rounded-lg bg-slate-100 dark:bg-[#1E3A31] border border-slate-200/70 dark:border-white/[0.08] text-xs font-bold"
                >
                  {propTracks.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name}
                    </option>
                  ))}
                </select>
              </label>
            )}
            <div className="text-[10px] text-slate-500 dark:text-[#A9AE9A] tabular-nums">
              Motions start at the playhead ({playheadSec.toFixed(2)}s) from the prop&apos;s current position
            </div>
          </div>
          <div className="flex-1 min-h-0 overflow-y-auto maker-scroll pr-0.5 space-y-1.5">
            {PROP_MOTION_TEMPLATES.map((tpl) => (
              <div
                key={tpl.id}
                className="p-2 rounded-xl border border-slate-200/75 dark:border-white/[0.08] bg-slate-50 dark:bg-[#0E1D18] flex items-center justify-between gap-2"
              >
                <div className="min-w-0">
                  <div className="text-xs font-extrabold truncate text-slate-900 dark:text-white">{tpl.name}</div>
                  <div className="text-[10px] text-slate-500 dark:text-[#A9AE9A] truncate">
                    {tpl.description} · {tpl.duration.toFixed(1)}s
                  </div>
                </div>
                <button
                  type="button"
                  disabled={propTracks.length === 0}
                  onClick={() => onApplyPropMotion(tpl.id)}
                  className="px-2 py-1 rounded-md bg-[#20B46A] hover:bg-[#1A9E5C] disabled:opacity-40 text-white text-[10px] font-extrabold inline-flex items-center gap-1 shrink-0"
                >
                  <Plus size={10} />
                  <span>Place</span>
                </button>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
};
