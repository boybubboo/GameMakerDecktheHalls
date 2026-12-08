import { useRef, useState } from 'react';
import {
  BookOpen,
  Brush,
  ChevronLeft,
  ChevronRight,
  CloudSun,
  Home as HomeIcon,
  Laptop,
  Monitor,
  Mountain,
  PawPrint,
  Route,
  Rocket,
  Sparkles,
  Wand2,
  Sprout,
  Tablet,
  Smartphone,
  Trees,
  Waves,
  Hand,
  Flower2,
  Eraser,
  PersonStanding,
  Hammer,
  Shirt,
  Smile,
  Zap,
  type LucideIcon,
} from 'lucide-react';
import { StudioCharactersPanel, type CharacterSectionId } from './StudioCharactersPanel';
import { StudioMakerPanel } from './StudioMakerPanel';
import { CharacterMakerModal } from '../world/CharacterMakerModal';
import { MonsterBuilderModal } from '../shared/MonsterBuilderModal';
import type { CharacterPresetId } from '../../types/maker/character';
import type { MakerStore } from '../../store/useMakerStore';
import type { WorldDomainId } from '../../types/maker/world';
import { WorldStage } from '../stages/WorldStage';
import { MotionStage } from '../stages/MotionStage';
import { AudioStage } from '../stages/AudioStage';
import { DesignStudio } from '../../design/DesignStudio';
import { SiteMap } from '../../design/SiteMap';
import { MagicDrawer, type MagicTopic } from './MagicDrawer';
import { getCameraPose, setCameraPose, type CameraPose } from '../world/cameraBridge';
import { STUDIO_FORMATS, type StudioFormatId } from './studioTypes';

type AreaId = 'pages' | 'world' | 'characters' | 'life' | 'look';

const AREAS: { id: AreaId; label: string; tagline: string; icon: LucideIcon }[] = [
  { id: 'pages', label: 'Pages', tagline: 'Shape your site', icon: BookOpen },
  { id: 'world', label: 'World', tagline: 'Paint the land', icon: Mountain },
  { id: 'characters', label: 'Characters', tagline: 'Meet your cast', icon: PawPrint },
  { id: 'life', label: 'Life', tagline: 'Make it breathe', icon: Sparkles },
  { id: 'look', label: 'Look and Feel', tagline: 'Set the mood', icon: Brush },
];

const FORMAT_ICONS: Record<StudioFormatId, LucideIcon> = {
  desktop: Monitor,
  laptop: Laptop,
  tablet: Tablet,
  phone: Smartphone,
};

const DOMAINS: { id: WorldDomainId; label: string; hint: string; icon: LucideIcon }[] = [
  { id: 'select', label: 'Select', hint: 'Pick and arrange', icon: Hand },
  { id: 'mountains', label: 'Mountains', hint: 'Hills and cliffs', icon: Mountain },
  { id: 'water', label: 'Water', hint: 'Lakes and streams', icon: Waves },
  { id: 'grass', label: 'Grass', hint: 'Meadows', icon: Sprout },
  { id: 'dirtRoads', label: 'Paths', hint: 'Dirt and stone', icon: Route },
  { id: 'flora', label: 'Flora', hint: 'Trees and flowers', icon: Flower2 },
  { id: 'buildings', label: 'Buildings', hint: 'Walls and roofs', icon: HomeIcon },
  { id: 'particleFx', label: 'Sparkles', hint: 'Fireflies and mist', icon: Sparkles },
  { id: 'atmosphere', label: 'Sky', hint: 'Time and weather', icon: CloudSun },
];

const CHARACTER_SECTIONS: { id: CharacterSectionId; label: string; hint: string; icon: LucideIcon }[] = [
  { id: 'maker', label: 'Maker', hint: 'Build any creature', icon: Hammer },
  { id: 'look', label: 'Looks', hint: 'Name and colours', icon: Shirt },
  { id: 'personality', label: 'Personality', hint: 'Pick a hero type', icon: Smile },
  { id: 'skills', label: 'Skills', hint: 'Strengths and quirks', icon: Zap },
];

const TEMPLATES = [
  { id: 'forest', title: 'Living Forest', blurb: 'Stumps, oaks, mushrooms and fireflies', img: '/site-maker/tpl-forest.png' },
  { id: 'village', title: 'Storybook Village', blurb: 'Cottages, paths and wandering folk', img: '/site-maker/tpl-village.png' },
  { id: 'gallery', title: 'Gallery in a Forest', blurb: 'Your artwork hung among the trees', img: '/site-maker/tpl-gallery.png' },
  { id: 'hollow', title: 'Tree Hollow Room', blurb: 'A warm room with the forest outside', img: '/site-maker/tpl-hollow.png' },
];

const POSES_KEY = 'studio.formatPoses.v1';
const readPoses = (): Partial<Record<StudioFormatId, CameraPose>> => {
  try {
    return JSON.parse(localStorage.getItem(POSES_KEY) ?? '{}');
  } catch {
    return {};
  }
};

export function StudioShell({
  store,
  hasProject,
  onStart,
  onOpenClassicEditor,
}: {
  store: MakerStore;
  hasProject: boolean;
  onStart: (templateId: string) => void;
  onOpenClassicEditor: () => void;
}) {
  const [area, setArea] = useState<AreaId>('pages');
  const [template, setTemplate] = useState('forest');
  const [format, setFormat] = useState<StudioFormatId>('desktop');
  const [mannequin, setMannequin] = useState(true);
  const [leftEl, setLeftEl] = useState<HTMLElement | null>(null);
  const [rightEl, setRightEl] = useState<HTMLElement | null>(null);
  const [toolsOpen, setToolsOpen] = useState(true);
  const formatRef = useRef(format);

  const domain = store.activeWorldDomain;
  const inWorld = hasProject && area === 'world';
  const inCharacters = hasProject && area === 'characters';
  const [charSection, setCharSection] = useState<CharacterSectionId>('maker');
  const embedMaker = inCharacters && charSection === 'maker' && (store.characterMakerOpen || store.monsterMakerOpen);
  const [characterPreset, setCharacterPreset] = useState<CharacterPresetId | null>(null);
  const [makerLoadCount, setMakerLoadCount] = useState(0);
  const [lifeTab, setLifeTab] = useState<'motion' | 'audio'>('motion');
  const inLife = hasProject && area === 'life';
  const inLook = hasProject && area === 'look';
  const [magicOpen, setMagicOpen] = useState(false);
  const magicTopic: MagicTopic | undefined = !hasProject
    ? undefined
    : area === 'world'
      ? 'world'
      : area === 'characters'
        ? 'character'
        : area === 'look'
          ? 'look'
          : area === 'life'
            ? lifeTab === 'audio'
              ? 'audio'
              : 'motion'
            : undefined;
  const leftOpen = inWorld || inCharacters;
  const charSectionMeta = CHARACTER_SECTIONS.find((s) => s.id === charSection) ?? CHARACTER_SECTIONS[0];

  const switchFormat = (next: StudioFormatId) => {
    if (next === format) return;
    const poses = readPoses();
    const here = getCameraPose();
    if (here) poses[formatRef.current] = here;
    localStorage.setItem(POSES_KEY, JSON.stringify(poses));
    formatRef.current = next;
    setFormat(next);
    const saved = poses[next];
    if (saved) {
      window.setTimeout(() => setCameraPose(saved), 250);
    } else if (here) {
      const prevRatio = STUDIO_FORMATS.find((f) => f.id === format)?.ratio ?? 16 / 9;
      const nextRatio = STUDIO_FORMATS.find((f) => f.id === next)?.ratio ?? 16 / 9;
      const factor = Math.min(2.2, Math.max(0.6, Math.sqrt(prevRatio / nextRatio)));
      const pose = {
        target: here.target,
        pos: [
          here.target[0] + (here.pos[0] - here.target[0]) * factor,
          here.target[1] + (here.pos[1] - here.target[1]) * factor,
          here.target[2] + (here.pos[2] - here.target[2]) * factor,
        ] as [number, number, number],
      };
      window.setTimeout(() => setCameraPose(pose), 250);
    }
  };

  const ratio = STUDIO_FORMATS.find((f) => f.id === format)?.ratio ?? 16 / 9;

  const showStarter = !inWorld && !inCharacters && (area === 'pages' || !hasProject);

  const formatButtons = STUDIO_FORMATS.map((f) => {
    const Icon = FORMAT_ICONS[f.id];
    const active = f.id === format;
    return (
      <button
        key={f.id}
        type="button"
        aria-pressed={active}
        aria-label={f.label}
        title={f.label}
        onClick={() => switchFormat(f.id)}
        className={`flex items-center gap-2 rounded-full px-3 py-1.5 text-sm font-bold transition focus-visible:outline-2 focus-visible:outline-[#f2b84b] ${
          active ? 'bg-[#f2b84b] text-[#0e1d18]' : 'bg-[#16302a] text-[#f3ead3] hover:ring-2 hover:ring-[#f2b84b]'
        }`}
      >
        <Icon className="size-4" aria-hidden="true" />
        {active && f.label}
      </button>
    );
  });

  return (
    <div className="studio-skin relative flex h-dvh flex-col overflow-hidden bg-[#0e1d18] font-sans text-[#f3ead3]">
      <img src="/site-maker/hero-forest.png" alt="" className="absolute inset-0 size-full object-cover opacity-30" />
      <div className="absolute inset-0 bg-gradient-to-b from-[#0e1d18]/80 via-[#0e1d18]/90 to-[#0e1d18]" />

      <header className="relative z-20 flex shrink-0 items-center gap-6 px-6 pt-3">
        <div className="flex items-center gap-3">
          <span
            className="flex size-10 items-center justify-center rounded-full bg-[#f2b84b] font-serif text-xl font-bold text-[#0e1d18]"
            aria-hidden="true"
          >
            1
          </span>
          <div className="leading-tight">
            <p className="text-[11px] font-semibold uppercase tracking-[0.25em] text-[#f2b84b]">Your studio</p>
            <h1 className="font-serif text-2xl font-bold">What shall we make today?</h1>
          </div>
        </div>

        <nav aria-label="Studio tools" className="mx-auto flex flex-1 justify-center gap-2">
          {AREAS.map((a) => {
            const Icon = a.icon;
            const active = a.id === area;
            return (
              <button
                key={a.id}
                type="button"
                aria-pressed={active}
                onClick={() => {
                  store.setCharacterMakerOpen(false);
                  store.setMonsterMakerOpen(false);
                  setArea(a.id);
                }}
                className={`flex min-w-0 items-center gap-3.5 rounded-2xl border px-5 py-2.5 text-left transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f2b84b] ${
                  active
                    ? 'border-[#f2b84b] bg-[#f2b84b] text-[#0e1d18]'
                    : 'border-[#f3ead3]/20 bg-[#0e1d18]/65 hover:border-[#f2b84b]/70 hover:bg-[#16302a]'
                }`}
              >
                <Icon className={`size-11 shrink-0 ${active ? '' : 'text-[#f2b84b]'}`} strokeWidth={1.75} aria-hidden="true" />
                <span className="min-w-0">
                  <span className="block truncate font-serif text-sm font-bold">{a.label}</span>
                  <span className={`block truncate text-xs ${active ? 'text-[#0e1d18]/80' : 'text-[#f3ead3]/70'}`}>{a.tagline}</span>
                </span>
              </button>
            );
          })}
        </nav>

        <div className="flex shrink-0 items-center gap-2">
          {magicTopic && (
            <button
              type="button"
              aria-expanded={magicOpen}
              onClick={() => setMagicOpen((o) => !o)}
              className={`flex items-center gap-2 rounded-full border-2 border-[#f2b84b] px-5 py-2.5 text-base font-bold shadow-lg shadow-black/30 transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f3ead3] ${
                magicOpen ? 'bg-[#f2b84b] text-[#0e1d18]' : 'bg-[#16302a] text-[#f2b84b] hover:bg-[#f2b84b] hover:text-[#0e1d18]'
              }`}
            >
              <Wand2 className="size-5" aria-hidden="true" />
              Magic AI
            </button>
          )}
          <button
            type="button"
            className="flex items-center gap-1.5 rounded-full bg-[#f2b84b] px-3.5 py-1.5 text-sm font-bold text-[#0e1d18] shadow-md shadow-black/30 transition hover:bg-[#ffcb6b] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f3ead3]"
          >
            <Rocket className="size-4" aria-hidden="true" />
            Preview and Publish
          </button>
        </div>
      </header>

      {magicTopic && <MagicDrawer store={store} open={magicOpen} topic={magicTopic} onClose={() => setMagicOpen(false)} />}

      <div className="relative z-10 flex min-h-0 flex-1 gap-3 px-4 py-3">
        <aside
          aria-label="Context tools"
          className={`shrink-0 overflow-hidden rounded-3xl bg-[#16302a]/95 shadow-xl shadow-black/40 transition-[width] duration-300 ${leftOpen ? 'w-[21rem]' : 'w-0'}`}
        >
          <div className="dark h-full w-[21rem] overflow-y-auto [&_aside]:!h-auto [&_aside]:!w-full [&_aside]:!border-0 [&_aside]:!bg-transparent">
            <div className="flex items-center gap-3 border-b border-[#f3ead3]/10 px-4 py-3">
              {(() => {
                const d = inCharacters ? charSectionMeta : (DOMAINS.find((x) => x.id === domain) ?? DOMAINS[0]);
                const Icon = d.icon;
                return (
                  <>
                    <Icon className="size-6 text-[#f2b84b]" aria-hidden="true" />
                    <div>
                      <p className="font-serif text-lg font-bold leading-tight">{d.label}</p>
                      <p className="text-xs text-[#f3ead3]/65">{d.hint}</p>
                    </div>
                  </>
                );
              })()}
            </div>
            <div ref={setLeftEl} className={inWorld ? '' : 'hidden'} />
            {inCharacters && charSection === 'maker' && (
              <StudioMakerPanel
                store={store}
                onOpenCharacter={(presetId) => {
                  setCharacterPreset(presetId);
                  setMakerLoadCount((n) => n + 1);
                  store.openCharacterMaker();
                }}
                onOpenCreature={(blueprint) => {
                  setMakerLoadCount((n) => n + 1);
                  store.openMonsterMaker({ blueprint });
                }}
              />
            )}
            {inCharacters && charSection !== 'maker' && <StudioCharactersPanel store={store} section={charSection} />}
          </div>
        </aside>

        <section aria-label="World view" className="relative flex min-w-0 flex-1 flex-col gap-2">
          <div className={`flex shrink-0 items-center justify-center gap-1.5 ${inLife || inLook || showStarter ? 'hidden' : ''}`} role="group" aria-label="Screen format">
            {!showStarter && formatButtons}
            {hasProject && (
              <button
                type="button"
                aria-pressed={mannequin}
                onClick={() => setMannequin((v) => !v)}
                className={`ml-3 flex items-center gap-2 rounded-full px-3 py-1.5 text-sm font-bold transition focus-visible:outline-2 focus-visible:outline-[#f2b84b] ${
                  mannequin ? 'bg-[#f2b84b] text-[#0e1d18]' : 'bg-[#16302a] text-[#f3ead3] hover:ring-2 hover:ring-[#f2b84b]'
                }`}
              >
                <PersonStanding className="size-4" aria-hidden="true" />
                Stand-in {mannequin ? 'on' : 'off'}
              </button>
            )}
          </div>

          <div className="relative min-h-0 flex-1">
            {embedMaker ? (
              store.characterMakerOpen ? (
                <CharacterMakerModal
                  key={`character-${makerLoadCount}`}
                  embedded
                  store={store}
                  initialAssetId={store.characterMakerTargetAssetId}
                  initialPresetId={characterPreset}
                  onClose={() => store.setCharacterMakerOpen(false)}
                />
              ) : (
                <MonsterBuilderModal
                  key={`creature-${makerLoadCount}`}
                  embedded
                  store={store}
                  initialBlueprint={store.monsterMakerInitialBlueprint}
                  editingEntityId={store.monsterMakerTargetEntityId}
                  onClose={() => store.setMonsterMakerOpen(false)}
                />
              )
            ) : inLife ? (
              <div className="flex size-full flex-col gap-2">
                <div className="flex shrink-0 justify-center gap-1.5" role="group" aria-label="Life tools">
                  {([['motion', 'Motion', Zap], ['audio', 'Sound', Sparkles]] as const).map(([id, label, Icon]) => (
                    <button
                      key={id}
                      type="button"
                      aria-pressed={lifeTab === id}
                      onClick={() => setLifeTab(id)}
                      className={`flex items-center gap-2 rounded-full px-4 py-1.5 text-sm font-bold transition focus-visible:outline-2 focus-visible:outline-[#f2b84b] ${
                        lifeTab === id ? 'bg-[#f2b84b] text-[#0e1d18]' : 'bg-[#16302a] text-[#f3ead3] hover:ring-2 hover:ring-[#f2b84b]'
                      }`}
                    >
                      <Icon className="size-4" aria-hidden="true" />
                      {label}
                    </button>
                  ))}
                </div>
                <div className="dark min-h-0 flex-1 overflow-hidden rounded-3xl bg-[#0e1d18]/90">
                  {lifeTab === 'motion' ? <MotionStage store={store} /> : <AudioStage store={store} />}
                </div>
              </div>
            ) : inLook ? (
              <div className="size-full overflow-hidden rounded-3xl">
                <DesignStudio projectId={store.currentProject?.id ?? 'default'} />
              </div>
            ) : hasProject && area === 'pages' ? (
              <SiteMap projectId={store.currentProject?.id ?? 'default'} onEditPage={() => setArea('look')} />
            ) : hasProject ? (
              <WorldStage store={store} studio={{ leftEl, rightEl, aspect: format, mannequin, heroColors: store.currentProject?.heroColors }} />
            ) : (
              <div className="flex size-full items-center justify-center [container-type:size]">
                <div
                  className="relative overflow-hidden rounded-[28px] border-4 border-[#f2b84b] shadow-2xl shadow-black/50"
                  style={{ width: `min(100cqw, calc(100cqh * ${ratio}))`, height: `min(100cqh, calc(100cqw / ${ratio}))` }}
                >
                  <img
                    src="/site-maker/hero-forest.png"
                    alt="A painted storybook forest at dusk with a lantern glowing in a hollow tree"
                    className="size-full object-cover"
                  />
                </div>
              </div>
            )}
          </div>
        </section>

        <aside
          aria-label="Painting tools"
          className={`relative shrink-0 rounded-3xl bg-[#16302a]/95 shadow-xl shadow-black/40 transition-[width] duration-300 ${
            inWorld ? (toolsOpen ? 'w-24' : 'w-12') : 'w-0 overflow-hidden'
          }`}
        >
          <button
            type="button"
            onClick={() => setToolsOpen((v) => !v)}
            aria-label={toolsOpen ? 'Collapse tools' : 'Expand tools'}
            aria-expanded={toolsOpen}
            className="absolute -left-3 top-4 z-10 flex size-7 items-center justify-center rounded-full bg-[#f2b84b] text-[#0e1d18] shadow-md focus-visible:outline-2 focus-visible:outline-[#f3ead3]"
          >
            {toolsOpen ? <ChevronRight className="size-4" aria-hidden="true" /> : <ChevronLeft className="size-4" aria-hidden="true" />}
          </button>
          <div ref={setRightEl} className={`h-full overflow-y-auto ${toolsOpen ? '' : 'invisible'}`} />
        </aside>
      </div>

      <footer className="relative z-10 shrink-0 px-6 pb-4">
        {inWorld ? (
          <section aria-labelledby="dock-heading">
            <h2 id="dock-heading" className="sr-only">
              What would you like to paint?
            </h2>
            <ul className="grid grid-cols-9 gap-3">
              {DOMAINS.map((d) => {
                const Icon = d.icon;
                const active = d.id === domain;
                return (
                  <li key={d.id}>
                    <button
                      type="button"
                      aria-pressed={active}
                      onClick={() => store.setActiveWorldDomain(d.id)}
                      className={`flex w-full flex-col items-center gap-1.5 rounded-2xl border px-2 py-3 transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f2b84b] ${
                        active
                          ? 'border-[#f2b84b] bg-[#f2b84b] text-[#0e1d18]'
                          : 'border-[#f3ead3]/20 bg-[#16302a]/90 hover:border-[#f2b84b]/70'
                      }`}
                    >
                      <Icon className={`size-9 ${active ? '' : 'text-[#f2b84b]'}`} aria-hidden="true" />
                      <span className="font-serif text-base font-bold leading-none">{d.label}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>
        ) : inCharacters ? (
          <section aria-labelledby="char-dock-heading">
            <h2 id="char-dock-heading" className="sr-only">
              What would you like to change about your hero?
            </h2>
            <ul className="mx-auto grid max-w-3xl grid-cols-4 gap-3">
              {CHARACTER_SECTIONS.map((s) => {
                const Icon = s.icon;
                const active = s.id === charSection;
                return (
                  <li key={s.id}>
                    <button
                      type="button"
                      aria-pressed={active}
                      onClick={() => {
                        store.setCharacterMakerOpen(false);
                        store.setMonsterMakerOpen(false);
                        setCharSection(s.id);
                      }}
                      className={`flex w-full flex-col items-center gap-1.5 rounded-2xl border px-2 py-3 transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f2b84b] ${
                        active
                          ? 'border-[#f2b84b] bg-[#f2b84b] text-[#0e1d18]'
                          : 'border-[#f3ead3]/20 bg-[#16302a]/90 hover:border-[#f2b84b]/70'
                      }`}
                    >
                      <Icon className={`size-9 ${active ? '' : 'text-[#f2b84b]'}`} aria-hidden="true" />
                      <span className="font-serif text-base font-bold leading-none">{s.label}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>
        ) : area === 'pages' || !hasProject ? (
          <section aria-labelledby="start-heading">
            <div className="mb-2 flex items-center justify-between gap-4">
              <h2 id="start-heading" className="flex items-center font-serif text-xl font-bold">
                <span
                  className="mr-3 flex size-8 shrink-0 items-center justify-center rounded-full bg-[#f2b84b] font-serif text-lg font-bold text-[#0e1d18]"
                  aria-hidden="true"
                >
                  2
                </span>
                Begin with a starter scene
                <span className="ml-3 text-sm font-normal text-[#f3ead3]/65">or start with an empty field</span>
              </h2>
              <div className="flex items-center gap-1.5" role="group" aria-label="Screen format">
                {formatButtons}
              </div>
            </div>
            <ul className="grid grid-cols-5 gap-3">
              <li>
                <button
                  type="button"
                  onClick={() => onStart('scratch')}
                  className="flex h-20 w-full items-center gap-3 overflow-hidden rounded-2xl border-2 border-dashed border-[#f2b84b] bg-[#f2b84b]/10 px-3 text-left transition hover:bg-[#f2b84b] hover:text-[#0e1d18] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f2b84b]"
                >
                  <Eraser className="size-7 shrink-0" aria-hidden="true" />
                  <span className="flex min-w-0 flex-col justify-center">
                    <span className="truncate font-serif text-sm font-bold">Start from scratch</span>
                    <span className="line-clamp-2 text-xs opacity-80">Flat earth and open sky</span>
                  </span>
                </button>
              </li>
              {TEMPLATES.map((t) => {
                const chosen = t.id === template;
                return (
                  <li key={t.id}>
                    <button
                      type="button"
                      aria-pressed={chosen}
                      onClick={() => {
                        setTemplate(t.id);
                        onStart(t.id);
                      }}
                      className={`flex w-full overflow-hidden rounded-2xl bg-[#16302a]/90 text-left ring-1 transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f2b84b] ${
                        chosen ? 'ring-2 ring-[#f2b84b]' : 'ring-[#f3ead3]/10 hover:ring-2 hover:ring-[#f2b84b]/70'
                      }`}
                    >
                      <img src={t.img} alt="" className="h-20 w-[38%] object-cover" />
                      <span className="flex min-w-0 flex-col justify-center p-2.5">
                        <span className="truncate font-serif text-sm font-bold">{t.title}</span>
                        <span className="line-clamp-2 text-xs text-[#f3ead3]/70">{t.blurb}</span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>
        ) : inLife || inLook ? null : (
          <p className="rounded-2xl bg-[#16302a]/90 px-5 py-4 text-center font-serif text-lg">
            {AREAS.find((a) => a.id === area)?.label} is coming soon. Head to World to keep painting.
          </p>
        )}
        <button type="button" onClick={onOpenClassicEditor} className="mt-2 text-xs text-[#f3ead3]/50 underline underline-offset-4 hover:text-[#f2b84b]">
          Open the original studio
        </button>
      </footer>

      {store.characterMakerOpen && !embedMaker && (
        <CharacterMakerModal
          store={store}
          initialAssetId={store.characterMakerTargetAssetId}
          initialPresetId={characterPreset}
          onClose={() => store.setCharacterMakerOpen(false)}
        />
      )}
      {store.monsterMakerOpen && !embedMaker && (
        <MonsterBuilderModal
          store={store}
          initialBlueprint={store.monsterMakerInitialBlueprint}
          editingEntityId={store.monsterMakerTargetEntityId}
          onClose={() => store.setMonsterMakerOpen(false)}
        />
      )}
    </div>
  );
}
