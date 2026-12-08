import React from 'react';
import { Plus, Sparkles, X } from 'lucide-react';
import { EntityKindMeta, EntitySectionMeta } from '../../data/registries';
import { MONSTER_PRESETS } from '../../three/quadrupedMonsterBuilder';
import type { EntityKind, MonsterBlueprint } from '../../types/maker';
import { AssetThumbnail } from './AssetThumbnail';

export const AddEntityModal: React.FC<{
  onClose: () => void;
  onAdd: (kind: EntityKind, name: string) => void;
  savedMonsters?: MonsterBlueprint[];
  onOpenMonsterStudio?: () => void;
  onSpawnMonster?: (bp: MonsterBlueprint) => void;
}> = ({ onClose, onAdd, savedMonsters, onOpenMonsterStudio, onSpawnMonster }) => {
  const allKinds = Object.keys(EntityKindMeta) as EntityKind[];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl bg-slate-50 dark:bg-[#11241E] text-slate-900 dark:text-[#F9F7F4] rounded-3xl shadow-2xl border border-slate-200/80 dark:border-white/[0.1] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 py-4 bg-white dark:bg-[#162922] border-b border-slate-200/80 dark:border-white/[0.08]">
          <div>
            <h2 className="text-lg font-extrabold">Add to this level</h2>
            <p className="text-xs text-slate-500 dark:text-[#B0A894]">
              Pick anything to drop onto your island.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-xl bg-slate-100 dark:bg-[#1C352D] flex items-center justify-center text-slate-500 dark:text-[#B0A894] hover:text-slate-900 dark:hover:text-white"
          >
            <X size={16} />
          </button>
        </div>

        <div className="p-6 space-y-5 max-h-[75vh] overflow-y-auto maker-scroll">
          {(onOpenMonsterStudio || onSpawnMonster) && (
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <div className="text-xs font-extrabold uppercase tracking-wider text-slate-500 dark:text-[#ABA28E]">
                  4-Legged Animals &amp; Custom Monsters
                </div>
                {onOpenMonsterStudio && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenMonsterStudio();
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-[#E07A5F]/15 text-[#E07A5F] hover:bg-[#E07A5F]/25 text-xs font-extrabold"
                  >
                    <Sparkles size={12} />
                    <span>Open Creature Maker</span>
                  </button>
                )}
              </div>

              {onSpawnMonster && (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  {[
                    ...(savedMonsters ?? []).map((bp) => ({
                      key: bp.id,
                      bp,
                      subtitle: 'Custom Design',
                    })),
                    ...MONSTER_PRESETS.slice(0, 6).map((p) => ({
                      key: p.id,
                      bp: {
                        ...p.blueprint,
                        id: `mon_${p.id}_${Date.now().toString(36)}`,
                      },
                      subtitle: `${p.blueprint.legPairs * 2}L · ${p.blueprint.headCount}H${
                        p.blueprint.canFly ? ' · Flies' : ''
                      }`,
                    })),
                  ].map(({ key, bp, subtitle }) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => {
                        onSpawnMonster(bp);
                        onClose();
                      }}
                      className="flex items-center gap-2.5 p-2.5 rounded-2xl bg-white dark:bg-[#162922] border border-slate-200/80 dark:border-white/[0.08] hover:border-[#E07A5F] text-left transition-all group"
                    >
                      <AssetThumbnail
                        entity={{
                          kind: bp.role === 'baddie' ? 'baddie' : 'npc',
                          name: bp.name,
                          isBoss: Boolean(bp.isBoss),
                          platformPreset: 'stoneLift',
                          monsterConfig: bp,
                        }}
                        size={46}
                        rounded="rounded-xl"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-bold truncate">{bp.name}</div>
                        <div className="text-[11px] text-slate-500 dark:text-[#ABA28E] truncate">
                          {subtitle}
                        </div>
                      </div>
                      <Plus
                        size={14}
                        className="shrink-0 text-slate-400 dark:text-[#6A8678] group-hover:text-[#E07A5F]"
                      />
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {EntitySectionMeta.map((section) => {
            const kinds = allKinds.filter(
              (k) => EntityKindMeta[k].section === section.id && EntityKindMeta[k].isAddable
            );
            if (kinds.length === 0) return null;
            return (
              <div key={section.id} className="space-y-2">
                <div className="text-xs font-extrabold uppercase tracking-wider text-slate-500 dark:text-[#ABA28E]">
                  {section.title}
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  {kinds.map((kind) => {
                    const meta = EntityKindMeta[kind];
                    return (
                      <button
                        key={kind}
                        type="button"
                        onClick={() => {
                          onAdd(kind, meta.defaultName);
                          onClose();
                        }}
                        className="flex items-center gap-2.5 p-2.5 rounded-2xl bg-white dark:bg-[#162922] border border-slate-200/80 dark:border-white/[0.08] hover:border-[#F2B84B] text-left transition-all group"
                      >
                        <AssetThumbnail kind={kind} size={46} rounded="rounded-xl" />
                        <div className="min-w-0 flex-1">
                          <div className="text-xs font-bold truncate">{meta.defaultName}</div>
                          <div className="text-[11px] text-slate-500 dark:text-[#ABA28E] truncate">
                            {meta.title}
                          </div>
                        </div>
                        <Plus
                          size={14}
                          className="shrink-0 text-slate-400 dark:text-[#6A8678] group-hover:text-[#F2B84B]"
                        />
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
