import {
  ArrowDown,
  ArrowUp,
  Columns3,
  Copy,
  GalleryHorizontal,
  Heading1,
  Image as ImageIcon,
  Minus,
  MousePointerClick,
  MessageCircle,
  MoveVertical,
  Pilcrow,
  Plus,
  Quote,
  Redo2,
  Trash2,
  Undo2,
  Monitor,
  Tablet,
  Smartphone,
  type LucideIcon,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { registerDesignBridge } from './designBridge';
import { BlockView } from './BlockView';
import { DesignInspector } from './DesignInspector';
import { KIND_INFO, type BlockKind } from './designTypes';
import { useDesignDoc } from './useDesignDoc';

const ICONS: Record<BlockKind, LucideIcon> = {
  heading: Heading1,
  text: Pilcrow,
  quote: Quote,
  button: MousePointerClick,
  image: ImageIcon,
  gallery: GalleryHorizontal,
  columns: Columns3,
  bubble: MessageCircle,
  divider: Minus,
  spacer: MoveVertical,
};

const DEVICES = [
  { id: 'desktop', label: 'Desktop', width: 0, icon: Monitor },
  { id: 'tablet', label: 'Tablet', width: 768, icon: Tablet },
  { id: 'phone', label: 'Phone', width: 390, icon: Smartphone },
] as const;

function downscale(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const max = 1400;
      const k = Math.min(1, max / Math.max(img.width, img.height));
      const c = document.createElement('canvas');
      c.width = Math.round(img.width * k);
      c.height = Math.round(img.height * k);
      c.getContext('2d')?.drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      resolve(c.toDataURL('image/jpeg', 0.82));
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Could not read that picture'));
    };
    img.src = url;
  });
}

const iconBtn =
  'flex size-9 items-center justify-center rounded-lg text-[#f3ead3] transition hover:bg-[#f3ead3]/10 disabled:opacity-30 disabled:hover:bg-transparent focus-visible:outline-2 focus-visible:outline-[#f2b84b]';

export function DesignStudio({ projectId }: { projectId: string }) {
  const d = useDesignDoc(projectId);
  const { page, selected } = d;
  const [device, setDevice] = useState<(typeof DEVICES)[number]['id']>('desktop');
  const [preview, setPreview] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const pickFor = useRef<{ blockId: string; index: number } | null>(null);
  const [imgError, setImgError] = useState('');
  const latest = useRef(d);
  latest.current = d;

  useEffect(
    () =>
      registerDesignBridge({
        getPage: () => latest.current.page,
        transformPage: (fn) => latest.current.transformPage(fn),
      }),
    []
  );

  const pageBg =
    page.bgMode === 'solid' ? page.bgA : `linear-gradient(${page.bgAngle}deg, ${page.bgA}, ${page.bgB})`;
  const frameWidth = DEVICES.find((x) => x.id === device)?.width ?? 0;

  const requestPick = (blockId: string, index: number) => {
    pickFor.current = { blockId, index };
    fileRef.current?.click();
  };

  const onFile = async (files: FileList | null) => {
    const target = pickFor.current;
    if (!files?.length || !target) return;
    const block = page.blocks.find((b) => b.id === target.blockId);
    if (!block) return;
    setImgError('');
    try {
      const sources = await Promise.all([...files].map(downscale));
      const images = [...block.images];
      sources.forEach((src, k) => {
        const at = target.index + k;
        if (images[at]) images[at] = { ...images[at], src };
        else if (block.kind === 'gallery') images.push({ src, caption: '' });
      });
      d.updateBlock(block.id, { images });
    } catch (e) {
      setImgError(e instanceof Error ? e.message : 'Could not add that picture');
    }
    if (fileRef.current) fileRef.current.value = '';
  };

  return (
    <div className="grid size-full grid-cols-[260px_minmax(0,1fr)_340px] bg-[#0e1d18]/90 text-[#f3ead3]">
      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        multiple
        className="sr-only"
        aria-label="Choose pictures"
        onChange={(e) => void onFile(e.target.files)}
      />

      <aside aria-label="Pages and blocks" className="flex min-h-0 flex-col gap-4 overflow-y-auto border-r border-[#f3ead3]/10 p-4">
        <section aria-labelledby="pages-h" className="flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <h2 id="pages-h" className="font-serif text-lg font-bold">
              Pages
            </h2>
            <div className="flex">
              <button type="button" onClick={d.addPage} aria-label="Add a page" className={iconBtn}>
                <Plus className="size-4" aria-hidden="true" />
              </button>
              <button type="button" onClick={d.duplicatePage} aria-label="Duplicate this page" className={iconBtn}>
                <Copy className="size-4" aria-hidden="true" />
              </button>
              <button type="button" onClick={d.removePage} disabled={d.doc.pages.length < 2} aria-label="Delete this page" className={iconBtn}>
                <Trash2 className="size-4" aria-hidden="true" />
              </button>
            </div>
          </div>
          <ul className="flex flex-col gap-1">
            {d.doc.pages.map((p) => (
              <li key={p.id}>
                {p.id === page.id ? (
                  <input
                    aria-label="Page name"
                    value={p.name}
                    onChange={(e) => d.updatePage({ name: e.target.value })}
                    className="w-full rounded-lg bg-[#f2b84b] px-3 py-2 text-sm font-bold text-[#0e1d18] focus-visible:outline-2 focus-visible:outline-[#f3ead3]"
                  />
                ) : (
                  <button
                    type="button"
                    onClick={() => d.setActive(p.id)}
                    className="w-full rounded-lg bg-[#16302a] px-3 py-2 text-left text-sm font-semibold hover:ring-2 hover:ring-[#f2b84b]/70 focus-visible:outline-2 focus-visible:outline-[#f2b84b]"
                  >
                    {p.name}
                  </button>
                )}
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="add-h" className="flex flex-col gap-2">
          <h2 id="add-h" className="font-serif text-lg font-bold">
            Add to the page
          </h2>
          <ul className="grid grid-cols-2 gap-2">
            {(Object.keys(KIND_INFO) as BlockKind[]).map((k) => {
              const Icon = ICONS[k];
              return (
                <li key={k}>
                  <button
                    type="button"
                    onClick={() => d.addBlock(k)}
                    title={KIND_INFO[k].hint}
                    className="flex w-full flex-col items-center gap-1 rounded-xl bg-[#16302a] px-2 py-3 text-xs font-semibold transition hover:bg-[#f2b84b] hover:text-[#0e1d18] focus-visible:outline-2 focus-visible:outline-[#f2b84b]"
                  >
                    <Icon className="size-5" aria-hidden="true" />
                    {KIND_INFO[k].label}
                  </button>
                </li>
              );
            })}
          </ul>
        </section>

        <section aria-labelledby="layers-h" className="flex flex-col gap-2">
          <h2 id="layers-h" className="font-serif text-lg font-bold">
            Layers
          </h2>
          <ol className="flex flex-col gap-1">
            {page.blocks.map((b) => {
              const Icon = ICONS[b.kind];
              const on = b.id === d.selectedId;
              return (
                <li key={b.id} className={`flex items-center gap-1 rounded-lg ${on ? 'bg-[#f2b84b] text-[#0e1d18]' : 'bg-[#16302a]'}`}>
                  <button
                    type="button"
                    aria-pressed={on}
                    onClick={() => d.select(b.id)}
                    className="flex min-w-0 flex-1 items-center gap-2 px-2 py-2 text-left text-sm focus-visible:outline-2 focus-visible:outline-[#f2b84b]"
                  >
                    <Icon className="size-4 shrink-0" aria-hidden="true" />
                    <span className="truncate">{b.text || KIND_INFO[b.kind].label}</span>
                  </button>
                  {on && (
                    <>
                      <button type="button" aria-label="Move up" onClick={() => d.moveBlock(b.id, -1)} className="p-1.5 focus-visible:outline-2 focus-visible:outline-[#0e1d18]">
                        <ArrowUp className="size-4" aria-hidden="true" />
                      </button>
                      <button type="button" aria-label="Move down" onClick={() => d.moveBlock(b.id, 1)} className="p-1.5 focus-visible:outline-2 focus-visible:outline-[#0e1d18]">
                        <ArrowDown className="size-4" aria-hidden="true" />
                      </button>
                      <button type="button" aria-label="Duplicate block" onClick={() => d.duplicateBlock(b.id)} className="p-1.5 focus-visible:outline-2 focus-visible:outline-[#0e1d18]">
                        <Copy className="size-4" aria-hidden="true" />
                      </button>
                    </>
                  )}
                </li>
              );
            })}
          </ol>
        </section>
      </aside>

      <section aria-label="Page canvas" className="flex min-h-0 min-w-0 flex-col">
        <div className="flex shrink-0 items-center justify-between gap-2 border-b border-[#f3ead3]/10 px-4 py-2">
          <div className="flex">
            <button type="button" onClick={d.undo} disabled={!d.canUndo} aria-label="Undo" className={iconBtn}>
              <Undo2 className="size-4" aria-hidden="true" />
            </button>
            <button type="button" onClick={d.redo} disabled={!d.canRedo} aria-label="Redo" className={iconBtn}>
              <Redo2 className="size-4" aria-hidden="true" />
            </button>
          </div>
          <div role="group" aria-label="Preview size" className="flex gap-1 rounded-full bg-[#16302a] p-1">
            {DEVICES.map((x) => (
              <button
                key={x.id}
                type="button"
                aria-pressed={device === x.id}
                aria-label={x.label}
                onClick={() => setDevice(x.id)}
                className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold transition focus-visible:outline-2 focus-visible:outline-[#f2b84b] ${
                  device === x.id ? 'bg-[#f2b84b] text-[#0e1d18]' : 'text-[#f3ead3] hover:bg-[#f3ead3]/10'
                }`}
              >
                <x.icon className="size-4" aria-hidden="true" />
                {x.label}
              </button>
            ))}
          </div>
          <button
            type="button"
            aria-pressed={preview}
            onClick={() => {
              setPreview((v) => !v);
              d.select(null);
            }}
            className={`rounded-full px-4 py-1.5 text-sm font-bold transition focus-visible:outline-2 focus-visible:outline-[#f2b84b] ${
              preview ? 'bg-[#f2b84b] text-[#0e1d18]' : 'bg-[#16302a] text-[#f3ead3] hover:ring-2 hover:ring-[#f2b84b]'
            }`}
          >
            {preview ? 'Back to editing' : 'Preview'}
          </button>
        </div>

        <div className="min-h-0 flex-1 overflow-auto bg-[#0a1411] p-4" onPointerDown={(e) => e.target === e.currentTarget && d.select(null)}>
          <div
            className="mx-auto min-h-full overflow-hidden rounded-2xl shadow-2xl ring-1 ring-[#f3ead3]/10"
            style={{ background: pageBg, width: frameWidth || '100%', maxWidth: '100%' }}
            onPointerDown={(e) => e.target === e.currentTarget && d.select(null)}
          >
            <div
              className="mx-auto flex flex-col gap-6 px-6"
              style={{ maxWidth: page.maxWidth, paddingTop: page.padY, paddingBottom: page.padY }}
              onPointerDown={(e) => e.target === e.currentTarget && d.select(null)}
            >
              {d.doc.pages.some((p) => p.inMenu !== false) && d.doc.pages.length > 1 && (
                <nav aria-label="Main menu" className="flex flex-wrap justify-center gap-x-6 gap-y-1 border-b border-[#f3ead3]/15 pb-3">
                  {d.doc.pages
                    .filter((p) => p.inMenu !== false)
                    .map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        aria-current={p.id === page.id ? 'page' : undefined}
                        onClick={() => d.setActive(p.id)}
                        className={`font-serif text-base font-bold focus-visible:outline-2 focus-visible:outline-[#f2b84b] ${
                          p.id === page.id ? 'text-[#f2b84b] underline underline-offset-4' : 'text-[#f3ead3]/80 hover:text-[#f2b84b]'
                        }`}
                      >
                        {p.name}
                      </button>
                    ))}
                </nav>
              )}
              {page.blocks.length === 0 && (
                <p className="rounded-xl border-2 border-dashed border-[#f2b84b]/50 p-8 text-center text-[#f3ead3]/80">
                  This page is empty. Add a heading, a picture or a gallery from the left.
                </p>
              )}
              {page.blocks.map((b) => (
                <div
                  key={b.id}
                  onClickCapture={() => {
                    if (preview && b.kind === 'button' && b.linkTo && d.doc.pages.some((p) => p.id === b.linkTo)) d.setActive(b.linkTo);
                  }}
                >
                  <BlockView
                    block={b}
                    editable={!preview}
                    selected={!preview && b.id === d.selectedId}
                    onSelect={() => d.select(b.id)}
                    onMove={(x, y) => d.updateBlock(b.id, { moveX: x, moveY: y })}
                    onPickImage={(i) => requestPick(b.id, i)}
                  />
                </div>
              ))}
            </div>
          </div>
        </div>
        {(imgError || d.saveError) && (
          <p role="alert" className="shrink-0 bg-[#f2545b]/20 px-4 py-2 text-sm text-[#f3ead3]">
            {imgError || 'Your browser is full, so the latest pictures could not be saved. Try smaller pictures.'}
          </p>
        )}
      </section>

      <aside aria-label="Design controls" className="min-h-0 border-l border-[#f3ead3]/10 bg-[#0e1d18]">
        <DesignInspector
          block={selected}
          page={page}
          pages={d.doc.pages}
          onBlock={(patch) => selected && d.updateBlock(selected.id, patch)}
          onType={(patch) => selected && d.updateType(selected.id, patch)}
          onPage={d.updatePage}
          onDelete={() => selected && d.removeBlock(selected.id)}
          onPickImage={(i) => selected && requestPick(selected.id, i)}
          onAddImageSlot={() =>
            selected && d.updateBlock(selected.id, { images: [...selected.images, { src: '', caption: `Picture ${selected.images.length + 1}` }] })
          }
        />
      </aside>
    </div>
  );
}
