import React, { useState } from 'react';
import {
  Clapperboard,
  Lightbulb,
  ListChecks,
  Play,
  Plus,
  Sparkles,
  Trash2,
  Workflow,
  Wand2,
} from 'lucide-react';
import {
  requestOpenContextualAiModal,
  setContextualAiPanelOpen,
  useContextualAiPanelState,
} from '../../ai/studioBridge';
import {
  BehaviorVocabulary,
  EntityKindMeta,
  RecipeLibrary,
} from '../../data/registries';
import type { MakerStore } from '../../store/useMakerStore';
import type { AudioClipMeta, BehaviorCard, LevelEntity } from '../../types/maker';
import { uid } from '../../utils/terrain';
import { useAudioLibrary } from '../../utils/useAudioLibrary';
import { ContextualAiPanel } from '../shared/ContextualAiModal';
import { LogicFlowWorkspace } from '../shared/LogicFlowModal';
import { EmptyHint, IconBadge, MakerCard } from '../shared/MakerUI';
import {
  DrawnLogicIcon,
  EMBOSSED_PANEL_CLASS,
  EMBOSSED_TAB_BASE,
  EMBOSSED_TAB_DARK,
  EMBOSSED_TAB_DARKER,
  EMBOSSED_TAB_GREEN,
  EMBOSSED_TAB_YELLOW,
} from '../world/DrawnWorldIcons';
import { LogicCharacterViewport3D } from './LogicCharacterViewport3D';

export const LogicStage: React.FC<{ store: MakerStore }> = ({ store }) => {
  const { currentLevel, currentEntity, currentProject } = store;
  const aiPanelState = useContextualAiPanelState();
  const { clips: audioClips } = useAudioLibrary();
  const [activeAction, setActiveAction] = useState<'idle' | 'wave' | 'chat' | 'sweep'>('idle');
  const [speechText, setSpeechText] = useState<string>('Hello neighbor! Welcome to our village.');

  if (!currentLevel || !currentProject) return null;

  const logicMode = store.logicMode;
  const totalRules = currentLevel.entities.reduce((sum, ent) => sum + ent.cards.length, 0);

  const handleTestRuleMotion = (card?: BehaviorCard) => {
    const actionKey = card?.actions[0]?.key ?? 'wave';
    if (actionKey.includes('chat') || actionKey.includes('say')) {
      setActiveAction('chat');
      setSpeechText('Hello neighbor! Nice to see you today.');
    } else if (actionKey.includes('chore') || actionKey.includes('sweep')) {
      setActiveAction('sweep');
      setSpeechText('Sweeping up out front of home!');
    } else {
      setActiveAction('wave');
      setSpeechText('Skipper the Islander waves hello!');
    }
    setTimeout(() => {
      setActiveAction('idle');
    }, 3800);
  };

  return (
    <div className="h-full min-h-0 flex flex-col overflow-hidden">
      {/* Unified Logic Stage Header */}
      <div
        className={`shrink-0 mx-2.5 mt-2.5 sm:mx-3 sm:mt-3 rounded-2xl ${EMBOSSED_PANEL_CLASS} flex flex-wrap items-center justify-between gap-2.5 px-4 py-2.5`}
      >
        <div className="flex flex-wrap items-center gap-2.5 min-w-0">
          <div className="flex items-center gap-2 pr-3 border-r-2 border-[#365B43]">
            <DrawnLogicIcon size={18} className="text-[#D99B26] dark:text-[#F3C454] shrink-0" />
            <span className="text-sm font-black tracking-tight whitespace-nowrap">
              Logic Studio &amp; 3D Viewport
            </span>
          </div>

          <div
            role="tablist"
            aria-label="Logic workspace mode"
            className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#D1E2CE] dark:bg-[#0F1C14] border-2 border-[#365B43]"
          >
            <button
              type="button"
              role="tab"
              aria-selected={logicMode === 'rules'}
              onClick={() => store.setLogicMode('rules')}
              className={`px-3 py-1 rounded-lg text-xs inline-flex items-center gap-1.5 whitespace-nowrap ${EMBOSSED_TAB_BASE} ${
                logicMode === 'rules' ? EMBOSSED_TAB_YELLOW : EMBOSSED_TAB_DARKER
              }`}
            >
              <ListChecks size={13} />
              <span>Logic Flow Rows</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={logicMode === 'flow'}
              onClick={() => store.setLogicMode('flow')}
              className={`px-3 py-1 rounded-lg text-xs inline-flex items-center gap-1.5 whitespace-nowrap ${EMBOSSED_TAB_BASE} ${
                logicMode === 'flow' ? EMBOSSED_TAB_YELLOW : EMBOSSED_TAB_DARKER
              }`}
            >
              <Workflow size={13} />
              <span>Flow Graph</span>
            </button>
          </div>

          <span className="hidden sm:inline text-xs font-bold text-slate-600 dark:text-[#AFC3B4] tabular-nums">
            {currentLevel.name} · {totalRules} rule{totalRules === 1 ? '' : 's'}
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => requestOpenContextualAiModal('logic')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs whitespace-nowrap ${EMBOSSED_TAB_BASE} ${EMBOSSED_TAB_DARK}`}
          >
            <Wand2 size={13} className="text-[#D99B26] dark:text-[#F3C454]" />
            <Sparkles size={11} className="text-[#F59E0B]" />
            <span>AI Game Planner</span>
          </button>
          <button
            type="button"
            onClick={() => store.setShowingDirector(true)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs whitespace-nowrap ${EMBOSSED_TAB_BASE} ${EMBOSSED_TAB_DARK}`}
          >
            <Clapperboard size={13} className="text-[#F59E0B]" />
            <span>Story Director</span>
          </button>
          {currentEntity && (
            <button
              type="button"
              onClick={() => {
                store.addEmptyCard(currentEntity.id);
                if (logicMode !== 'rules') store.setLogicMode('rules');
              }}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs whitespace-nowrap ${EMBOSSED_TAB_BASE} ${EMBOSSED_TAB_GREEN}`}
            >
              <Plus size={13} />
              <span>+ Add new rule row</span>
            </button>
          )}
        </div>
      </div>

      {logicMode === 'flow' ? (
        <div className="flex-1 min-h-0 flex flex-col lg:flex-row overflow-hidden">
          {aiPanelState.isOpen && (
            <aside
              className={`w-full lg:w-80 shrink-0 lg:my-3 lg:ml-3 lg:h-[calc(100%-1.5rem)] lg:min-h-0 rounded-2xl ${EMBOSSED_PANEL_CLASS} overflow-hidden flex flex-col`}
            >
              <ContextualAiPanel
                store={store}
                initialContext={aiPanelState.preferredContext ?? 'logic'}
                embedded
                onClose={() => setContextualAiPanelOpen(false)}
              />
            </aside>
          )}
          <div className="flex-1 min-h-0 flex flex-col overflow-hidden p-2.5 sm:p-3">
            <div className="flex-1 min-h-0 rounded-2xl overflow-hidden border-[3px] border-[#E0A82C] dark:border-[#F3C454] shadow-[0_5px_0_rgba(10,20,14,0.45)] flex flex-col">
              <LogicFlowWorkspace
                store={store}
                embedded
                onSwitchToRules={() => store.setLogicMode('rules')}
              />
            </div>
          </div>
        </div>
      ) : (
        <div className="flex-1 min-h-0 flex flex-col lg:flex-row overflow-y-auto lg:overflow-hidden maker-scroll">
          {/* Left Sidebar: Rule Followers List */}
          <aside
            className={`w-full lg:w-72 shrink-0 lg:my-3 lg:ml-3 lg:h-[calc(100%-1.5rem)] lg:min-h-0 rounded-2xl ${EMBOSSED_PANEL_CLASS} lg:overflow-y-auto maker-scroll p-4 space-y-3`}
          >
            <div className="flex items-center justify-between">
              <h2 className="text-base font-black tracking-tight">Rule Followers</h2>
              <span className="text-[11px] font-bold px-2 py-0.5 rounded-lg bg-[#F3C454]/20 text-amber-800 dark:text-[#F3C454]">
                {currentLevel.entities.length} characters
              </span>
            </div>
            {currentLevel.entities.length === 0 ? (
              <p className="text-xs text-slate-600 dark:text-[#AFC3B4]">
                Add characters in the Cast tab and they will appear here.
              </p>
            ) : (
              <div className="space-y-1.5">
                {currentLevel.entities.map((ent) => {
                  const meta = EntityKindMeta[ent.kind];
                  const selected = ent.id === store.selectedEntityID;
                  return (
                    <button
                      key={ent.id}
                      type="button"
                      onClick={() => {
                        store.setSelectedEntityID(ent.id);
                        setActiveAction('idle');
                      }}
                      className={`w-full flex items-center gap-2.5 p-2.5 rounded-xl border-2 text-left transition-all ${
                        selected
                          ? 'bg-[#F3C454]/20 border-[#F3C454] shadow-[0_2px_0_rgba(240,196,84,0.4)]'
                          : 'bg-[#D1E2CE] dark:bg-[#0F1C14] border-[#365B43] hover:border-[#F3C454]/60'
                      }`}
                    >
                      <IconBadge symbol={meta.symbol} tint={meta.tint} size={32} />
                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-bold truncate">{ent.name}</div>
                        <div className="text-[11px] text-slate-600 dark:text-[#AFC3B4]">
                          {ent.cards.length} rule row{ent.cards.length === 1 ? '' : 's'}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}

            <div className="pt-3 border-t-2 border-[#365B43] space-y-2">
              <div className="flex items-center gap-2 text-[11px] text-slate-600 dark:text-[#AFC3B4]">
                <Lightbulb size={14} className="text-[#F3C454] shrink-0" />
                <span>Touch any rule row below to act out the logic flow in 3D.</span>
              </div>
            </div>
          </aside>

          {/* Main Content: Flat-Ground 3D Character Viewport + Compact Rule Flow Rows */}
          <main className="shrink-0 lg:shrink lg:flex-1 lg:h-full lg:min-h-0 lg:min-w-0 lg:overflow-y-auto maker-scroll p-4 sm:p-6 space-y-5">
            {currentEntity ? (
              <>
                {/* Clean Flat-Ground 3D Character Viewport (No conifer trees, no curves) */}
                <MakerCard className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <h2 className="text-sm font-extrabold">
                        3D Character Viewport — {currentEntity.name}
                      </h2>
                      <p className="text-[11px] text-slate-500 dark:text-[#AFC3B4]">
                        Touch any rule row below to play its logic flow in 3D with the mannequin partner.
                      </p>
                    </div>
                  </div>

                  <div className="rounded-2xl overflow-hidden border-[3px] border-[#E0A82C] dark:border-[#F3C454] shadow-[0_5px_0_rgba(10,20,14,0.45)] h-[280px]">
                    <LogicCharacterViewport3D
                      project={currentProject}
                      level={currentLevel}
                      customAssets={store.customAssets}
                      selectedEntity={currentEntity}
                      activeAction={activeAction}
                      speechText={speechText}
                    />
                  </div>
                </MakerCard>

                {/* Compact Active Rule Rows */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-black tracking-tight">Logic Flow Rows ({currentEntity.cards.length})</h3>
                    <button
                      type="button"
                      onClick={() => store.addEmptyCard(currentEntity.id)}
                      className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs ${EMBOSSED_TAB_BASE} ${EMBOSSED_TAB_GREEN}`}
                    >
                      <Plus size={13} />
                      <span>+ Add new rule row</span>
                    </button>
                  </div>

                  {currentEntity.cards.length === 0 ? (
                    <MakerCard>
                      <EmptyHint
                        symbol="arrow.triangle.branch"
                        title={`${currentEntity.name} has no rule rows yet`}
                        message="Click '+ Add new rule row' above to start creating compact dropdown logic flows."
                        actionTitle="Add first rule row"
                        onAction={() => store.addEmptyCard(currentEntity.id)}
                      />
                    </MakerCard>
                  ) : (
                    <div className="space-y-2.5">
                      {currentEntity.cards.map((card, idx) => (
                        <RuleCardRow
                          key={card.id}
                          entity={currentEntity}
                          card={card}
                          number={idx + 1}
                          store={store}
                          onTriggerMotion={() => handleTestRuleMotion(card)}
                        />
                      ))}
                    </div>
                  )}
                </div>
              </>
            ) : (
              <MakerCard>
                <EmptyHint
                  symbol="arrow.triangle.branch"
                  title="Pick a rule follower"
                  message="Choose anyone from the left sidebar to inspect and build their logic flows."
                />
              </MakerCard>
            )}
          </main>
        </div>
      )}
    </div>
  );
};

const RuleCardRow: React.FC<{
  entity: LevelEntity;
  card: BehaviorCard;
  number: number;
  store: MakerStore;
  onTriggerMotion: () => void;
}> = ({ entity, card, number, store, onTriggerMotion }) => {
  const updateCard = (updater: (c: BehaviorCard) => BehaviorCard, recordUndo = true) => {
    store.updateEntity(
      entity.id,
      'edit rule',
      (ent) => ({
        ...ent,
        cards: ent.cards.map((c) => (c.id === card.id ? updater(c) : c)),
      }),
      recordUndo
    );
  };

  const deleteCard = () => {
    store.updateEntity(entity.id, 'delete rule', (ent) => ({
      ...ent,
      cards: ent.cards.filter((c) => c.id !== card.id),
    }));
  };

  const whenDef = BehaviorVocabulary.events.find((e) => e.key === card.when.key);

  const rowThemes = [
    'bg-[#EFE7D2] dark:bg-[#1E3023] border-[#C8B185]',
    'bg-[#E2EBE5] dark:bg-[#192E22] border-[#365B43]',
    'bg-[#F4E6D8] dark:bg-[#33231A] border-[#C28552]',
    'bg-[#E4E4F4] dark:bg-[#202033] border-[#5252C2]',
  ];
  const theme = rowThemes[(number - 1) % rowThemes.length];

  return (
    <div
      onClick={onTriggerMotion}
      className={`rounded-2xl p-3 sm:px-4 sm:py-3 ${theme} border-[3px] shadow-[0_3px_0_rgba(10,20,14,0.3)] flex flex-wrap items-center gap-3 cursor-pointer hover:border-[#F3C454] transition-all`}
      title="Touch to play this logic flow in the 3D viewport"
    >
      <div className="flex items-center gap-2 shrink-0">
        <span className="w-6 h-6 rounded-full bg-[#F3C454] text-[#171C18] text-xs font-black flex items-center justify-center shadow">
          {number}
        </span>
      </div>

      {/* When Dropdown */}
      <div className="flex-1 min-w-[150px] space-y-0.5" onClick={(e) => e.stopPropagation()}>
        <div className="text-[10px] font-black uppercase tracking-wider text-amber-800 dark:text-[#F3C454]">
          When
        </div>
        <select
          value={card.when.key}
          onChange={(e) =>
            updateCard((c) => ({ ...c, when: { ...c.when, key: e.target.value } }))
          }
          className="w-full px-2.5 py-1.5 rounded-xl bg-white dark:bg-[#15251B] border-2 border-[#365B43] text-xs font-bold focus:outline-none"
        >
          {BehaviorVocabulary.events.map((ev) => (
            <option key={ev.key} value={ev.key}>
              {ev.label}
            </option>
          ))}
        </select>
        {whenDef?.needsDetail && (
          <input
            type="text"
            value={card.when.detail}
            placeholder={whenDef.detailHint}
            onChange={(e) =>
              updateCard((c) => ({ ...c, when: { ...c.when, detail: e.target.value } }), false)
            }
            className="w-full px-2 py-1 rounded-lg bg-white dark:bg-[#15251B] border border-[#365B43] text-[11px]"
          />
        )}
      </div>

      {/* If Condition Dropdown */}
      <div className="flex-1 min-w-[140px] space-y-0.5" onClick={(e) => e.stopPropagation()}>
        <div className="text-[10px] font-black uppercase tracking-wider text-amber-700 dark:text-[#F59E0B]">
          If
        </div>
        <select
          value={card.conditions[0]?.key ?? ''}
          onChange={(e) => {
            const val = e.target.value;
            updateCard((c) => ({
              ...c,
              conditions: val ? [{ id: uid(), key: val, detail: '' }] : [],
            }));
          }}
          className="w-full px-2.5 py-1.5 rounded-xl bg-white dark:bg-[#15251B] border-2 border-[#365B43] text-xs font-bold focus:outline-none"
        >
          <option value="">(No condition)</option>
          {BehaviorVocabulary.conditions.map((cd) => (
            <option key={cd.key} value={cd.key}>
              {cd.label}
            </option>
          ))}
        </select>
      </div>

      {/* Then Action Dropdown */}
      <div className="flex-1 min-w-[150px] space-y-0.5" onClick={(e) => e.stopPropagation()}>
        <div className="text-[10px] font-black uppercase tracking-wider text-emerald-800 dark:text-[#2BB673]">
          Then
        </div>
        <select
          value={card.actions[0]?.key ?? 'say'}
          onChange={(e) => {
            const val = e.target.value;
            updateCard((c) => ({
              ...c,
              actions: [{ id: uid(), key: val, detail: val === 'say' ? 'Hello neighbor!' : '' }],
            }));
          }}
          className="w-full px-2.5 py-1.5 rounded-xl bg-white dark:bg-[#15251B] border-2 border-[#365B43] text-xs font-bold focus:outline-none"
        >
          {BehaviorVocabulary.actions.map((ad) => (
            <option key={ad.key} value={ad.key}>
              {ad.label}
            </option>
          ))}
        </select>
      </div>

      <div className="flex items-center gap-1.5 shrink-0" onClick={(e) => e.stopPropagation()}>
        <button
          type="button"
          onClick={onTriggerMotion}
          className="px-3 py-1.5 rounded-xl bg-[#F3C454] text-[#171C18] text-xs font-black shadow hover:bg-[#e0b045]"
          title="Play in 3D viewport"
        >
          ▶ Play
        </button>
        <button
          type="button"
          onClick={deleteCard}
          className="p-1.5 rounded-xl text-slate-500 hover:text-[#F2545B]"
          title="Delete row"
        >
          <Trash2 size={15} />
        </button>
      </div>
    </div>
  );
};
