import { useMemo, useRef, useState } from 'react';
import { Home, PanelBottom, PanelTop, Pencil, Plus, Trash2, X } from 'lucide-react';
import type { Page } from './designTypes';
import { useDesignDoc } from './useDesignDoc';

const TILE_W = 172;
const TILE_H = 104;
const COL_W = 204;
const ROW_H = 168;
const RAIL_H = 52;
const TREE_TOP = RAIL_H + 56;
const SNAP = 36;

interface Node {
  page: Page;
  col: number;
  depth: number;
}

function buildTree(pages: Page[]) {
  const home = pages[0];
  const ids = new Set(pages.map((p) => p.id));
  const parentOf = (p: Page) => (p.id === home.id ? null : p.parentId && ids.has(p.parentId) && p.parentId !== p.id ? p.parentId : home.id);
  // A page that would sit under its own descendant falls back to Home.
  const safeParent = new Map<string, string | null>();
  for (const p of pages) {
    let cur = parentOf(p);
    let hops = 0;
    let cycle = false;
    while (cur && hops < pages.length + 1) {
      if (cur === p.id) {
        cycle = true;
        break;
      }
      cur = parentOf(pages.find((x) => x.id === cur)!);
      hops++;
    }
    safeParent.set(p.id, cycle ? home.id : parentOf(p));
  }
  const kids = new Map<string, Page[]>();
  for (const p of pages) {
    const par = safeParent.get(p.id);
    if (par) kids.set(par, [...(kids.get(par) ?? []), p]);
  }
  const nodes = new Map<string, Node>();
  let rows = 1;
  const place = (p: Page, depth: number, start: number): number => {
    rows = Math.max(rows, depth + 1);
    const children = kids.get(p.id) ?? [];
    if (!children.length) {
      nodes.set(p.id, { page: p, col: start, depth });
      return 1;
    }
    let used = 0;
    for (const c of children) used += place(c, depth + 1, start + used);
    const first = nodes.get(children[0].id)!.col;
    const last = nodes.get(children[children.length - 1].id)!.col;
    nodes.set(p.id, { page: p, col: (first + last) / 2, depth });
    return used;
  };
  const cols = place(home, 0, 0);
  return { nodes, cols, rows, parentOf: (id: string) => safeParent.get(id) ?? null };
}

const nodeX = (n: Node) => n.col * COL_W + (COL_W - TILE_W) / 2;
const nodeY = (n: Node) => TREE_TOP + n.depth * ROW_H;

type Hover = { kind: 'page'; id: string } | { kind: 'menu' } | { kind: 'footer' } | null;

export function SiteMap({ projectId, onEditPage }: { projectId: string; onEditPage: (id: string) => void }) {
  const d = useDesignDoc(projectId);
  const pages = d.doc.pages;
  const home = pages[0];
  const tree = useMemo(() => buildTree(pages), [pages]);
  const canvasRef = useRef<HTMLDivElement>(null);
  const [drag, setDrag] = useState<{ id: string; x: number; y: number; ox: number; oy: number } | null>(null);
  const [hover, setHover] = useState<Hover>(null);

  const width = Math.max(tree.cols * COL_W, 640);
  const footerY = TREE_TOP + tree.rows * ROW_H + 8;
  const height = footerY + RAIL_H + 24;

  const descendants = (id: string) => {
    const out = new Set<string>();
    const walk = (pid: string) => {
      for (const p of pages) if (tree.parentOf(p.id) === pid && !out.has(p.id)) (out.add(p.id), walk(p.id));
    };
    walk(id);
    return out;
  };

  const hitTest = (px: number, py: number, id: string): Hover => {
    if (py < RAIL_H + 8) return { kind: 'menu' };
    if (py > footerY - 8) return { kind: 'footer' };
    const banned = descendants(id);
    banned.add(id);
    let best: { id: string; dist: number } | null = null;
    for (const n of tree.nodes.values()) {
      if (banned.has(n.page.id)) continue;
      const cx = nodeX(n) + TILE_W / 2;
      const cy = nodeY(n) + TILE_H;
      const dist = Math.hypot(px - cx, py - cy);
      const inside = px > nodeX(n) - SNAP && px < nodeX(n) + TILE_W + SNAP && py > nodeY(n) - SNAP && py < nodeY(n) + TILE_H + SNAP;
      if ((inside || dist < SNAP * 2.5) && (!best || dist < best.dist)) best = { id: n.page.id, dist };
    }
    return best ? { kind: 'page', id: best.id } : null;
  };

  const toCanvas = (e: React.PointerEvent) => {
    const r = canvasRef.current!.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };

  const startDrag = (e: React.PointerEvent, n: Node) => {
    if (n.page.id === home.id || (e.target as HTMLElement).closest('button,input,select')) return;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    const c = toCanvas(e);
    setDrag({ id: n.page.id, x: c.x, y: c.y, ox: c.x - nodeX(n), oy: c.y - nodeY(n) });
  };

  const moveDrag = (e: React.PointerEvent) => {
    if (!drag) return;
    const c = toCanvas(e);
    setDrag({ ...drag, x: c.x, y: c.y });
    setHover(hitTest(c.x, c.y, drag.id));
  };

  const endDrag = (e: React.PointerEvent) => {
    if (!drag) return;
    const c = toCanvas(e);
    const target = hitTest(c.x, c.y, drag.id);
    if (target?.kind === 'page') d.patchPageById(drag.id, { parentId: target.id === home.id ? null : target.id });
    else if (target?.kind === 'menu') d.patchPageById(drag.id, { inMenu: true });
    else if (target?.kind === 'footer') d.patchPageById(drag.id, { inFooter: true });
    setDrag(null);
    setHover(null);
  };

  const menuPages = pages.filter((p) => p.inMenu !== false);
  const footerPages = pages.filter((p) => p.inFooter === true);

  const links = [...tree.nodes.values()]
    .map((n) => {
      const par = tree.parentOf(n.page.id);
      const pn = par ? tree.nodes.get(par) : null;
      return pn && !(drag && drag.id === n.page.id) ? { from: pn, to: n } : null;
    })
    .filter((l): l is { from: Node; to: Node } => !!l);

  const addUnder = (parentId: string | null) => {
    d.addPageUnder(parentId);
  };

  const Rail = ({ kind, y, items, icon: Icon, label }: { kind: 'menu' | 'footer'; y: number; items: Page[]; icon: typeof PanelTop; label: string }) => {
    const lit = hover?.kind === kind;
    return (
      <div
        className={`absolute left-0 flex items-center gap-2 rounded-2xl border-2 border-dashed px-4 transition ${
          lit ? 'border-[#f2b84b] bg-[#f2b84b]/20' : 'border-[#f3ead3]/20 bg-[#16302a]/60'
        }`}
        style={{ top: y, width, height: RAIL_H }}
        aria-label={label}
      >
        <Icon className="size-5 shrink-0 text-[#f2b84b]" aria-hidden="true" />
        <span className="mr-2 font-serif text-sm font-bold">{label}</span>
        {items.length === 0 && <span className="text-xs text-[#f3ead3]/55">Drop a page here to add it</span>}
        {items.map((p) => (
          <span key={p.id} className="flex items-center gap-1 rounded-full bg-[#f2b84b] py-1 pl-3 pr-1 text-xs font-bold text-[#0e1d18]">
            {p.name}
            {p.id !== home.id || kind === 'footer' ? (
              <button
                type="button"
                aria-label={`Remove ${p.name} from the ${label.toLowerCase()}`}
                onClick={() => d.patchPageById(p.id, kind === 'menu' ? { inMenu: false } : { inFooter: false })}
                className="flex size-5 items-center justify-center rounded-full hover:bg-[#0e1d18]/20 focus-visible:outline-2 focus-visible:outline-[#0e1d18]"
              >
                <X className="size-3" aria-hidden="true" />
              </button>
            ) : (
              <span className="w-2" />
            )}
          </span>
        ))}
      </div>
    );
  };

  return (
    <div className="flex size-full flex-col gap-2 overflow-hidden rounded-3xl bg-[#0e1d18]/90 p-4">
      <p className="shrink-0 text-sm text-[#f3ead3]/75">
        Drag a page under another to connect it. Drop it on the Main menu or Footer to list it there. Buttons in Look and Feel pick their targets from these pages.
      </p>
      <div className="min-h-0 flex-1 overflow-auto">
        <div ref={canvasRef} className="relative mx-auto select-none" style={{ width, height, touchAction: 'none' }}>
          <Rail kind="menu" y={0} items={menuPages} icon={PanelTop} label="Main menu" />
          <Rail kind="footer" y={footerY} items={footerPages} icon={PanelBottom} label="Footer" />

          <svg className="pointer-events-none absolute left-0 top-0" width={width} height={height} aria-hidden="true">
            {links.map(({ from, to }) => {
              const x1 = nodeX(from) + TILE_W / 2;
              const y1 = nodeY(from) + TILE_H + 8;
              const x2 = nodeX(to) + TILE_W / 2;
              const y2 = nodeY(to) - 8;
              const mid = (y1 + y2) / 2;
              return <path key={to.page.id} d={`M${x1} ${y1} C${x1} ${mid} ${x2} ${mid} ${x2} ${y2}`} fill="none" stroke="#f2b84b" strokeWidth="3" strokeLinecap="round" />;
            })}
          </svg>

          {[...tree.nodes.values()].map((n) => {
            const isHome = n.page.id === home.id;
            const isDrag = drag?.id === n.page.id;
            const lit = hover?.kind === 'page' && hover.id === n.page.id;
            const active = d.doc.activeId === n.page.id;
            const left = isDrag ? drag!.x - drag!.ox : nodeX(n);
            const top = isDrag ? drag!.y - drag!.oy : nodeY(n);
            return (
              <div
                key={n.page.id}
                onPointerDown={(e) => startDrag(e, n)}
                onPointerMove={moveDrag}
                onPointerUp={endDrag}
                onPointerCancel={() => {
                  setDrag(null);
                  setHover(null);
                }}
                className={`absolute rounded-2xl border-2 bg-[#16302a] p-2.5 shadow-lg shadow-black/40 ${
                  isDrag ? 'z-20 cursor-grabbing opacity-90' : 'z-10 transition-[left,top] duration-200'
                } ${isHome ? '' : 'cursor-grab'} ${lit ? 'border-[#f2b84b] ring-4 ring-[#f2b84b]/40' : active ? 'border-[#f2b84b]/70' : 'border-[#f3ead3]/20'}`}
                style={{ left, top, width: TILE_W, height: TILE_H }}
              >
                {!isHome && <span className="absolute -top-2.5 left-1/2 size-5 -translate-x-1/2 rounded-full border-2 border-[#f3ead3]/20 bg-[#0e1d18]" aria-hidden="true" />}
                <span className="absolute -bottom-2.5 left-1/2 size-5 -translate-x-1/2 rounded-full bg-[#f2b84b]" aria-hidden="true" />
                <div className="flex items-center gap-1.5">
                  {isHome && <Home className="size-4 shrink-0 text-[#f2b84b]" aria-hidden="true" />}
                  <input
                    value={n.page.name}
                    onChange={(e) => d.patchPageById(n.page.id, { name: e.target.value })}
                    aria-label={`Name of ${n.page.name}`}
                    className="min-w-0 flex-1 rounded bg-transparent font-serif text-base font-bold focus:bg-[#0e1d18] focus-visible:outline-2 focus-visible:outline-[#f2b84b]"
                  />
                </div>
                <p className="mt-0.5 truncate text-xs text-[#f3ead3]/60">
                  {n.page.blocks.length ? `${n.page.blocks.length} blocks` : 'Needs content'}
                  {n.page.inMenu !== false ? ' · Menu' : ''}
                  {n.page.inFooter ? ' · Footer' : ''}
                </p>
                <div className="mt-2 flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      d.setActive(n.page.id);
                      window.setTimeout(() => onEditPage(n.page.id), 60);
                    }}
                    className="flex items-center gap-1 rounded-full bg-[#f2b84b] px-2.5 py-1 text-xs font-bold text-[#0e1d18] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f3ead3]"
                  >
                    <Pencil className="size-3" aria-hidden="true" />
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => addUnder(n.page.id)}
                    aria-label={`Add a page under ${n.page.name}`}
                    className="flex size-6 items-center justify-center rounded-full bg-[#0e1d18] text-[#f2b84b] hover:bg-[#f2b84b] hover:text-[#0e1d18] focus-visible:outline-2 focus-visible:outline-[#f2b84b]"
                  >
                    <Plus className="size-3.5" aria-hidden="true" />
                  </button>
                  {!isHome && (
                    <>
                      <select
                        value={tree.parentOf(n.page.id) ?? home.id}
                        onChange={(e) => d.patchPageById(n.page.id, { parentId: e.target.value === home.id ? null : e.target.value })}
                        aria-label={`Parent of ${n.page.name}`}
                        className="min-w-0 flex-1 rounded bg-[#0e1d18] px-1 py-1 text-xs text-[#f3ead3] focus-visible:outline-2 focus-visible:outline-[#f2b84b]"
                      >
                        {pages
                          .filter((p) => p.id !== n.page.id && !descendants(n.page.id).has(p.id))
                          .map((p) => (
                            <option key={p.id} value={p.id}>
                              Under {p.name}
                            </option>
                          ))}
                      </select>
                      <button
                        type="button"
                        onClick={() => d.deletePageById(n.page.id)}
                        aria-label={`Delete ${n.page.name}`}
                        className="flex size-6 items-center justify-center rounded-full text-[#f3ead3]/70 hover:bg-red-500/80 hover:text-white focus-visible:outline-2 focus-visible:outline-[#f2b84b]"
                      >
                        <Trash2 className="size-3.5" aria-hidden="true" />
                      </button>
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
