import { useState } from 'react';
import {
  BookOpen,
  Brush,
  Image as ImageIcon,
  Mail,
  Mountain,
  PawPrint,
  Plus,
  Rocket,
  Sparkles,
  Trees,
  X,
  Home as HomeIcon,
  Hourglass,
  Info,
  type LucideIcon,
} from 'lucide-react';

type PageKind = 'home' | 'loading' | 'about' | 'gallery' | 'contact';

interface SitePage {
  id: string;
  kind: PageKind;
  title: string;
}

const PAGE_META: Record<PageKind, { label: string; hint: string; icon: LucideIcon }> = {
  home: { label: 'Home', hint: 'Where visitors arrive', icon: HomeIcon },
  loading: { label: 'Loading screen', hint: 'Appears first, in under a second', icon: Hourglass },
  about: { label: 'About', hint: 'Signs, books and speech bubbles', icon: Info },
  gallery: { label: 'Gallery', hint: 'Frames to show your illustrations', icon: ImageIcon },
  contact: { label: 'Contact', hint: 'A post box and a friendly form', icon: Mail },
};

interface ToolArea {
  id: string;
  label: string;
  tagline: string;
  icon: LucideIcon;
  actions: { id?: string; label: string; hint: string }[];
}

const AREAS: ToolArea[] = [
  {
    id: 'pages',
    label: 'Pages',
    tagline: 'Shape your site',
    icon: BookOpen,
    actions: [
      { label: 'Add a page', hint: 'Home, gallery, contact and more' },
      { label: 'Choose a starter scene', hint: 'Forest, village, hollow' },
      { label: 'Link pages with doors', hint: 'Signposts, portals and paths' },
    ],
  },
  {
    id: 'world',
    label: 'World',
    tagline: 'Paint the land',
    icon: Mountain,
    actions: [
      { id: 'terrain', label: 'Paint terrain', hint: 'Hills, paths, moss and rock' },
      { label: 'Plant trees and flowers', hint: 'Oaks, conifers, mushrooms' },
      { label: 'Add water', hint: 'Streams, ponds and puddles' },
      { label: 'Build cottages', hint: 'Houses, fences and yards' },
    ],
  },
  {
    id: 'characters',
    label: 'Characters',
    tagline: 'Meet your cast',
    icon: PawPrint,
    actions: [
      { label: 'Make a character', hint: 'Build from parts' },
      { label: 'Bring in a GLB', hint: 'Rigs and Mixamo moves recognised' },
      { label: 'Teach a move', hint: 'Wave, walk, sit, read' },
    ],
  },
  {
    id: 'life',
    label: 'Life',
    tagline: 'Make it breathe',
    icon: Sparkles,
    actions: [
      { label: 'Daily routine', hint: 'Wander, sit, wait, sleep' },
      { label: 'Weather and time of day', hint: 'Mist, rain, dusk, fireflies' },
      { label: 'Sound and music', hint: 'Birdsong, wind, a gentle tune' },
      { label: 'When a visitor arrives', hint: 'Wave hello, look at the cursor' },
    ],
  },
  {
    id: 'look',
    label: 'Look and Feel',
    tagline: 'Set the mood',
    icon: Brush,
    actions: [
      { label: 'Cursor and controls', hint: 'Walk, fly or storybook view' },
      { label: 'Menus and speech bubbles', hint: 'Fonts, colours, frames' },
      { label: 'Loading style', hint: 'A tiny scene that loads first' },
    ],
  },
];

const TEMPLATES = [
  { id: 'forest', title: 'Living Forest', blurb: 'Stumps, oaks, mushrooms and fireflies', img: '/site-maker/tpl-forest.png' },
  { id: 'village', title: 'Storybook Village', blurb: 'Cottages, paths and wandering folk', img: '/site-maker/tpl-village.png' },
  { id: 'gallery', title: 'Gallery in a Forest', blurb: 'Your artwork hung among the trees', img: '/site-maker/tpl-gallery.png' },
  { id: 'hollow', title: 'Tree Hollow Room', blurb: 'A warm room with the forest outside', img: '/site-maker/tpl-hollow.png' },
];

const START_PAGES: SitePage[] = [
  { id: 'p-loading', kind: 'loading', title: 'Loading screen' },
  { id: 'p-home', kind: 'home', title: 'Home' },
];

export function SiteMakerHome({
  onOpenClassicEditor,
  onOpenTerrain,
}: {
  onOpenClassicEditor: () => void;
  onOpenTerrain: (templateId: string) => void;
}) {
  const [pages, setPages] = useState<SitePage[]>(START_PAGES);
  const [selectedPage, setSelectedPage] = useState('p-home');
  const [openArea, setOpenArea] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [template, setTemplate] = useState('forest');

  const area = AREAS.find((a) => a.id === openArea) ?? null;
  const page = pages.find((p) => p.id === selectedPage) ?? pages[0];

  const addPage = (kind: PageKind) => {
    const id = `p-${kind}-${Date.now()}`;
    setPages((prev) => [...prev, { id, kind, title: PAGE_META[kind].label }]);
    setSelectedPage(id);
    setAdding(false);
  };

  return (
    <div className="relative flex h-dvh flex-col overflow-hidden bg-[#0e1d18] font-sans text-[#f3ead3]">
      <img
        src="/site-maker/hero-forest.png"
        alt="A painted storybook forest at dusk with a lantern glowing in a hollow tree"
        className="absolute inset-0 size-full object-cover"
      />
      <div className="absolute inset-0 bg-gradient-to-t from-[#0e1d18] via-[#0e1d18]/70 to-[#0e1d18]/15" />

      <header className="relative z-30 flex shrink-0 items-center justify-between px-6 py-3 md:px-10">
        <div className="flex items-center gap-3">
          <span className="flex size-10 items-center justify-center rounded-2xl bg-[#f2b84b] text-[#0e1d18]">
            <Trees className="size-5" aria-hidden="true" />
          </span>
          <span className="font-serif text-lg font-bold tracking-wide">Storybook Site Maker</span>
        </div>
        <button
          type="button"
          className="flex items-center gap-2 rounded-full bg-[#f2b84b] px-5 py-2.5 text-base font-bold text-[#0e1d18] shadow-lg shadow-black/30 transition hover:bg-[#ffcb6b] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f3ead3]"
        >
          <Rocket className="size-5" aria-hidden="true" />
          Preview and Publish
        </button>
      </header>

      <main className="relative z-10 mx-auto flex min-h-0 w-full max-w-7xl flex-1 flex-col justify-end gap-[clamp(0.5rem,1.8vh,1.25rem)] px-6 pb-3 md:px-10">
        <div>
          <p className="mb-1 text-xs font-semibold uppercase tracking-[0.25em] text-[#f2b84b]">Your studio</p>
          <h1 className="text-balance font-serif text-[clamp(1.75rem,5.5vh,3.5rem)] font-bold leading-tight">
            What shall we make today?
          </h1>
        </div>

        <nav aria-label="Studio tools" className="grid grid-cols-5 gap-3">
          {AREAS.map((a) => {
            const Icon = a.icon;
            const active = a.id === openArea;
            return (
              <button
                key={a.id}
                type="button"
                aria-pressed={active}
                onClick={() => setOpenArea(active ? null : a.id)}
                className={`flex items-center gap-3 rounded-2xl border p-[clamp(0.5rem,1.6vh,1rem)] text-left backdrop-blur-md transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f2b84b] ${
                  active
                    ? 'border-[#f2b84b] bg-[#f2b84b] text-[#0e1d18]'
                    : 'border-[#f3ead3]/20 bg-[#0e1d18]/65 hover:border-[#f2b84b]/70 hover:bg-[#16302a]/85'
                }`}
              >
                <Icon className={`size-8 shrink-0 ${active ? '' : 'text-[#f2b84b]'}`} aria-hidden="true" />
                <span className="min-w-0">
                  <span className="block truncate font-serif text-lg font-bold">{a.label}</span>
                  <span className={`block truncate text-sm ${active ? 'text-[#0e1d18]/80' : 'text-[#f3ead3]/70'}`}>{a.tagline}</span>
                </span>
              </button>
            );
          })}
        </nav>

        <section aria-labelledby="templates-heading">
          <h2 id="templates-heading" className="mb-2 font-serif text-xl font-bold">
            Begin with a starter scene
            <span className="ml-3 text-sm font-normal text-[#f3ead3]/65">for {page ? `"${page.title}"` : 'your page'}</span>
          </h2>
          <ul className="grid grid-cols-4 gap-3">
            {TEMPLATES.map((t) => {
              const chosen = t.id === template;
              return (
                <li key={t.id}>
                  <button
                    type="button"
                    aria-pressed={chosen}
                    onClick={() => setTemplate(t.id)}
                    className={`group flex w-full overflow-hidden rounded-2xl bg-[#16302a]/90 text-left ring-1 transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f2b84b] ${
                      chosen ? 'ring-2 ring-[#f2b84b]' : 'ring-[#f3ead3]/10 hover:ring-2 hover:ring-[#f2b84b]/70'
                    }`}
                  >
                    <img src={t.img} alt="" className="h-[clamp(4rem,14vh,9rem)] w-[40%] object-cover" />
                    <span className="flex min-w-0 flex-col justify-center p-3">
                      <span className="truncate font-serif text-base font-bold">{t.title}</span>
                      <span className="line-clamp-2 text-sm text-[#f3ead3]/70">{t.blurb}</span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </section>

        <section aria-labelledby="pages-heading" className="flex flex-wrap items-center gap-3">
          <h2 id="pages-heading" className="font-serif text-xl font-bold">Your pages</h2>
          <ul className="flex flex-wrap items-center gap-2">
            {pages.map((p) => {
              const Icon = PAGE_META[p.kind].icon;
              const active = p.id === page?.id;
              return (
                <li key={p.id}>
                  <button
                    type="button"
                    aria-pressed={active}
                    onClick={() => setSelectedPage(p.id)}
                    className={`flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-bold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f2b84b] ${
                      active ? 'border-[#f2b84b] bg-[#1d3b33]' : 'border-[#f3ead3]/20 bg-[#16302a]/80 hover:border-[#7fa86b]'
                    }`}
                  >
                    <Icon className="size-4 text-[#7fa86b]" aria-hidden="true" />
                    {p.title}
                  </button>
                </li>
              );
            })}
          </ul>
          <div className="relative">
            <button
              type="button"
              onClick={() => setAdding((v) => !v)}
              aria-expanded={adding}
              className="flex items-center gap-2 rounded-full border border-[#f2b84b] px-4 py-2 text-sm font-bold text-[#f2b84b] transition hover:bg-[#f2b84b] hover:text-[#0e1d18] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f2b84b]"
            >
              {adding ? <X className="size-4" aria-hidden="true" /> : <Plus className="size-4" aria-hidden="true" />}
              {adding ? 'Close' : 'Add a page'}
            </button>
            {adding && (
              <ul className="absolute bottom-full left-0 z-50 mb-2 grid w-80 gap-2 rounded-2xl bg-[#16302a] p-3 shadow-2xl shadow-black/60">
                {(Object.keys(PAGE_META) as PageKind[]).map((kind) => {
                  const Icon = PAGE_META[kind].icon;
                  return (
                    <li key={kind}>
                      <button
                        type="button"
                        onClick={() => addPage(kind)}
                        className="flex w-full items-center gap-3 rounded-xl bg-[#0e1d18] p-3 text-left transition hover:ring-2 hover:ring-[#f2b84b] focus-visible:outline-2 focus-visible:outline-[#f2b84b]"
                      >
                        <Icon className="size-5 shrink-0 text-[#f2b84b]" aria-hidden="true" />
                        <span>
                          <span className="block font-bold">{PAGE_META[kind].label}</span>
                          <span className="block text-xs text-[#f3ead3]/65">{PAGE_META[kind].hint}</span>
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
          <button type="button" onClick={onOpenClassicEditor} className="ml-auto text-sm text-[#f3ead3]/60 underline underline-offset-4 hover:text-[#f2b84b]">
            Open the original studio
          </button>
        </section>
      </main>

      <aside
        aria-label={area ? `${area.label} tools` : undefined}
        aria-hidden={!area}
        className={`fixed inset-y-0 right-0 z-40 w-full max-w-md transform bg-[#16302a] p-6 shadow-2xl shadow-black/60 transition-transform duration-300 ${
          area ? 'translate-x-0' : 'pointer-events-none translate-x-full'
        }`}
      >
        {area && (
          <>
            <div className="mb-6 flex items-start justify-between">
              <div>
                <p className="text-sm font-semibold uppercase tracking-widest text-[#f2b84b]">{page?.title}</p>
                <h2 className="font-serif text-3xl font-bold">{area.label}</h2>
              </div>
              <button
                type="button"
                onClick={() => setOpenArea(null)}
                aria-label="Close panel"
                className="flex size-11 items-center justify-center rounded-full bg-[#0e1d18] hover:bg-[#f2b84b] hover:text-[#0e1d18] focus-visible:outline-2 focus-visible:outline-[#f2b84b]"
              >
                <X className="size-5" aria-hidden="true" />
              </button>
            </div>
            <ul className="space-y-3">
              {area.actions.map((action) => (
                <li key={action.label}>
                  <button
                    type="button"
                    onClick={() => action.id === 'terrain' && onOpenTerrain(template)}
                    className="w-full rounded-2xl bg-[#0e1d18] p-5 text-left transition hover:ring-2 hover:ring-[#f2b84b] focus-visible:outline-2 focus-visible:outline-[#f2b84b]"
                  >
                    <span className="block text-lg font-bold">{action.label}</span>
                    <span className="mt-1 block text-sm text-[#f3ead3]/65">{action.hint}</span>
                  </button>
                </li>
              ))}
            </ul>
          </>
        )}
      </aside>
    </div>
  );
}
