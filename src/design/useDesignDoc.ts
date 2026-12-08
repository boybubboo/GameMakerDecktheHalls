import { useCallback, useEffect, useRef, useState } from 'react';
import {
  type Block,
  type BlockKind,
  type DesignDoc,
  type Page,
  type TypeStyle,
  makeBlock,
  makePage,
  starterDoc,
  uid,
} from './designTypes';

const keyFor = (projectId: string) => `maker.design.v1.${projectId}`;

function load(projectId: string): DesignDoc {
  try {
    const raw = localStorage.getItem(keyFor(projectId));
    if (raw) {
      const doc = JSON.parse(raw) as DesignDoc;
      if (doc.pages?.length) return doc;
    }
  } catch {
    /* fall through to a fresh starter page */
  }
  return starterDoc();
}

export function useDesignDoc(projectId: string) {
  const [doc, setDoc] = useState<DesignDoc>(() => load(projectId));
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [saveError, setSaveError] = useState(false);
  const past = useRef<DesignDoc[]>([]);
  const future = useRef<DesignDoc[]>([]);
  const lastPush = useRef(0);

  useEffect(() => {
    setDoc(load(projectId));
    setSelectedId(null);
    past.current = [];
    future.current = [];
  }, [projectId]);

  const docRef = useRef(doc);
  docRef.current = doc;
  useEffect(
    () => () => {
      try {
        localStorage.setItem(keyFor(projectId), JSON.stringify(docRef.current));
      } catch {
        /* the debounced save reports storage errors */
      }
    },
    [projectId],
  );

  useEffect(() => {
    const t = window.setTimeout(() => {
      try {
        localStorage.setItem(keyFor(projectId), JSON.stringify(doc));
        setSaveError(false);
      } catch {
        setSaveError(true);
      }
    }, 400);
    return () => window.clearTimeout(t);
  }, [doc, projectId]);

  const commit = useCallback((fn: (d: DesignDoc) => DesignDoc) => {
    setDoc((cur) => {
      const next = fn(cur);
      if (next === cur) return cur;
      const now = Date.now();
      if (now - lastPush.current > 500) {
        past.current = [...past.current.slice(-49), cur];
        future.current = [];
      }
      lastPush.current = now;
      return next;
    });
  }, []);

  const undo = useCallback(() => {
    setDoc((cur) => {
      const prev = past.current[past.current.length - 1];
      if (!prev) return cur;
      past.current = past.current.slice(0, -1);
      future.current = [...future.current, cur];
      lastPush.current = 0;
      return prev;
    });
  }, []);

  const redo = useCallback(() => {
    setDoc((cur) => {
      const nxt = future.current[future.current.length - 1];
      if (!nxt) return cur;
      future.current = future.current.slice(0, -1);
      past.current = [...past.current, cur];
      lastPush.current = 0;
      return nxt;
    });
  }, []);

  const page: Page = doc.pages.find((p) => p.id === doc.activeId) ?? doc.pages[0];
  const selected = page.blocks.find((b) => b.id === selectedId) ?? null;

  const mapPage = (fn: (p: Page) => Page) =>
    commit((d) => ({ ...d, pages: d.pages.map((p) => (p.id === d.activeId ? fn(p) : p)) }));

  return {
    doc,
    page,
    transformPage: mapPage,
    selected,
    selectedId,
    saveError,
    canUndo: past.current.length > 0,
    canRedo: future.current.length > 0,
    undo,
    redo,
    select: setSelectedId,
    setActive: (id: string) => {
      commit((d) => ({ ...d, activeId: id }));
      setSelectedId(null);
    },
    addPage: () => {
      const p = makePage(`Page ${doc.pages.length + 1}`);
      p.blocks = [makeBlock('heading')];
      commit((d) => ({ ...d, pages: [...d.pages, p], activeId: p.id }));
      setSelectedId(null);
    },
    duplicatePage: () => {
      const copy: Page = {
        ...page,
        id: uid(),
        name: `${page.name} copy`,
        blocks: page.blocks.map((b) => ({ ...b, id: uid() })),
      };
      commit((d) => ({ ...d, pages: [...d.pages, copy], activeId: copy.id }));
    },
    removePage: () => {
      if (doc.pages.length < 2) return;
      commit((d) => {
        const pages = d.pages.filter((p) => p.id !== d.activeId);
        return { pages, activeId: pages[0].id };
      });
      setSelectedId(null);
    },
    updatePage: (patch: Partial<Page>) => mapPage((p) => ({ ...p, ...patch })),
    patchPageById: (id: string, patch: Partial<Page>) =>
      commit((d) => ({ ...d, pages: d.pages.map((p) => (p.id === id ? { ...p, ...patch } : p)) })),
    addPageUnder: (parentId: string | null) => {
      const home = doc.pages[0]?.id;
      const p = makePage(`Page ${doc.pages.length + 1}`);
      p.blocks = [makeBlock('heading')];
      p.parentId = parentId && parentId !== home ? parentId : null;
      p.inMenu = true;
      commit((d) => ({ ...d, pages: [...d.pages, p] }));
      return p.id;
    },
    deletePageById: (id: string) =>
      commit((d) => {
        if (d.pages[0]?.id === id) return d;
        const gone = d.pages.find((p) => p.id === id);
        const pages = d.pages
          .filter((p) => p.id !== id)
          .map((p) => ({
            ...p,
            parentId: p.parentId === id ? (gone?.parentId ?? null) : p.parentId,
            blocks: p.blocks.map((b) => (b.linkTo === id ? { ...b, linkTo: undefined } : b)),
          }));
        return { pages, activeId: d.activeId === id ? pages[0].id : d.activeId };
      }),
    addBlock: (kind: BlockKind) => {
      const b = makeBlock(kind);
      mapPage((p) => {
        const idx = p.blocks.findIndex((x) => x.id === selectedId);
        const at = idx < 0 ? p.blocks.length : idx + 1;
        const blocks = [...p.blocks];
        blocks.splice(at, 0, b);
        return { ...p, blocks };
      });
      setSelectedId(b.id);
    },
    updateBlock: (id: string, patch: Partial<Block>) =>
      mapPage((p) => ({ ...p, blocks: p.blocks.map((b) => (b.id === id ? { ...b, ...patch } : b)) })),
    updateType: (id: string, patch: Partial<TypeStyle>) =>
      mapPage((p) => ({
        ...p,
        blocks: p.blocks.map((b) => (b.id === id ? { ...b, type: { ...b.type, ...patch } } : b)),
      })),
    removeBlock: (id: string) => {
      mapPage((p) => ({ ...p, blocks: p.blocks.filter((b) => b.id !== id) }));
      setSelectedId(null);
    },
    duplicateBlock: (id: string) => {
      const copyId = uid();
      mapPage((p) => {
        const i = p.blocks.findIndex((b) => b.id === id);
        if (i < 0) return p;
        const blocks = [...p.blocks];
        blocks.splice(i + 1, 0, { ...p.blocks[i], id: copyId, images: p.blocks[i].images.map((x) => ({ ...x })), items: p.blocks[i].items.map((x) => ({ ...x })) });
        return { ...p, blocks };
      });
      setSelectedId(copyId);
    },
    moveBlock: (id: string, dir: -1 | 1) =>
      mapPage((p) => {
        const i = p.blocks.findIndex((b) => b.id === id);
        const j = i + dir;
        if (i < 0 || j < 0 || j >= p.blocks.length) return p;
        const blocks = [...p.blocks];
        [blocks[i], blocks[j]] = [blocks[j], blocks[i]];
        return { ...p, blocks };
      }),
  };
}

export type DesignApi = ReturnType<typeof useDesignDoc>;
