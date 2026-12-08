import { MOTION_BY_ID, PARTICLE_BY_ID, TEXTURE_BY_ID, motionFromPreset } from './designFx';
import { RECIPE_BY_ID, capabilityCatalog, pickKnowledge } from './designKnowledge';
import {
  ANIMS,
  FONTS,
  FX_PRESETS,
  fxPatch,
  KIND_INFO,
  makeBlockWithText,
  type AnimId,
  type CharAnim,
  type MotionKey,
  type MotionSpec,
  type Block,
  type BlockKind,
  type Page,
  type TypeStyle,
} from './designTypes';

const HEX = /^#[0-9a-f]{3,8}$/i;
const FONT_NAMES = new Set(FONTS.map((f) => f.name));
const ANIM_IDS = new Set<string>(ANIMS.map((a) => a.id));
const FX_BY_ID = new Map(FX_PRESETS.map((p) => [p.id, fxPatch(p)]));
const KINDS = new Set(Object.keys(KIND_INFO));

const num = (v: unknown, min: number, max: number): number | undefined =>
  typeof v === 'number' && Number.isFinite(v) ? Math.max(min, Math.min(max, v)) : undefined;
const hex = (v: unknown): string | undefined => (typeof v === 'string' && HEX.test(v.trim()) ? v.trim() : undefined);
const str = (v: unknown, max: number): string | undefined =>
  typeof v === 'string' && v.trim() ? v.trim().slice(0, max) : undefined;
const rec = (v: unknown): Record<string, unknown> =>
  v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : {};

function motionPatch(raw: unknown): MotionSpec | null | undefined {
  if (raw === 'none' || raw === null) return null;
  if (typeof raw === 'string') return MOTION_BY_ID.has(raw) ? motionFromPreset(raw, Date.now() % 100000) : undefined;
  const m = rec(raw);
  const presetId = typeof m.preset === 'string' ? m.preset : '';
  const base = MOTION_BY_ID.has(presetId) ? motionFromPreset(presetId, Date.now() % 100000) : null;
  const keysRaw = Array.isArray(m.keys) ? m.keys.slice(0, 8) : [];
  const keys: MotionKey[] = keysRaw.map((k) => {
    const r = rec(k);
    return {
      t: num(r.t, 0, 100) ?? 0,
      x: num(r.x, -400, 400) ?? 0,
      y: num(r.y, -400, 400) ?? 0,
      scale: num(r.scale, 0.1, 3) ?? 1,
      rotate: num(r.rotate, -180, 180) ?? 0,
      opacity: num(r.opacity, 0, 1) ?? 1,
      blur: num(r.blur, 0, 30) ?? 0,
    };
  });
  if (!base && keys.length < 2) return undefined;
  const easing = m.easing === 'linear' || m.easing === 'ease-in-out' || m.easing === 'spring' || m.easing === 'ease' ? m.easing : base?.easing ?? 'ease';
  return {
    preset: base ? base.preset : 'custom',
    duration: num(m.duration, 0.2, 20) ?? base?.duration ?? 1.2,
    delay: num(m.delay, 0, 10) ?? 0,
    loop: typeof m.loop === 'boolean' ? m.loop : base?.loop ?? false,
    easing,
    keys: keys.length >= 2 ? keys : base?.keys ?? [],
    run: Date.now() % 100000,
  };
}

function typePatch(raw: Record<string, unknown>): Partial<TypeStyle> {
  const fx = typeof raw.fx === 'string' ? FX_BY_ID.get(raw.fx) : undefined;
  const recipe = typeof raw.recipe === 'string' ? RECIPE_BY_ID.get(raw.recipe) : undefined;
  const patch: Partial<TypeStyle> = { ...(fx ?? {}), ...(recipe ? { texture: 'none', rough: 0, particles: 'none', charAnim: 'none', ...recipe.patch } : {}) };
  const fx_or_recipe = !!fx || !!recipe;
  if (typeof raw.font === 'string' && FONT_NAMES.has(raw.font)) patch.font = raw.font;
  const size = num(raw.size, 12, 200);
  if (size !== undefined) patch.size = Math.round(size);
  const color = hex(raw.color);
  if (color) {
    patch.color = color;
    if (!fx_or_recipe) patch.gradient = false;
    if (!fx_or_recipe && !(typeof raw.texture === 'string')) patch.texture = 'none';
  }
  if (raw.align === 'left' || raw.align === 'center' || raw.align === 'right' || raw.align === 'justify') patch.align = raw.align;
  if (typeof raw.anim === 'string' && ANIM_IDS.has(raw.anim)) patch.anim = raw.anim as AnimId;
  const weight = num(raw.weight, 300, 900);
  if (weight !== undefined) patch.weight = Math.round(weight / 100) * 100;

  if (typeof raw.texture === 'string' && TEXTURE_BY_ID.has(raw.texture)) patch.texture = raw.texture;
  const rough = num(raw.rough, 0, 10);
  if (rough !== undefined) patch.rough = Math.round(rough);
  if (raw.charAnim === 'none' || raw.charAnim === 'rise' || raw.charAnim === 'fade' || raw.charAnim === 'drop' || raw.charAnim === 'flicker') patch.charAnim = raw.charAnim as CharAnim;

  const pr = raw.particles;
  const pid = typeof pr === 'string' ? pr : typeof rec(pr).id === 'string' ? (rec(pr).id as string) : undefined;
  if (pid && PARTICLE_BY_ID.has(pid)) {
    patch.particles = pid;
    const pc = num(rec(pr).count, 3, 40);
    if (pc !== undefined) patch.particleCount = Math.round(pc);
    const pcol = hex(rec(pr).color);
    if (pcol) patch.particleColor = pcol;
  }
  const mo = motionPatch(raw.motion);
  if (mo !== undefined) patch.motion = mo;

  const t = rec(raw.type);
  const tn = (k: string, min: number, max: number) => num(t[k] ?? raw[k], min, max);
  const th = (k: string) => hex(t[k] ?? raw[k]);
  const assign = <K extends keyof TypeStyle>(k: K, v: TypeStyle[K] | undefined) => {
    if (v !== undefined) patch[k] = v;
  };
  assign('strokeW', tn('strokeW', 0, 10));
  assign('strokeColor', th('strokeColor'));
  assign('extrude', tn('extrude', 0, 30));
  assign('extrudeColor', th('extrudeColor'));
  assign('extrudeAngle', tn('extrudeAngle', 0, 360));
  assign('glow', tn('glow', 0, 50));
  assign('glowColor', th('glowColor'));
  assign('letterSpacing', tn('letterSpacing', -4, 30));
  assign('lineHeight', tn('lineHeight', 0.8, 2.4));
  assign('skewX', tn('skewX', -30, 30));
  assign('rotateX', tn('rotateX', -70, 70));
  assign('rotateY', tn('rotateY', -70, 70));
  const gA = th('gradA');
  const gB = th('gradB');
  if (gA && gB) {
    patch.gradient = true;
    patch.gradA = gA;
    patch.gradB = gB;
    patch.texture = 'none';
    const ga = tn('gradAngle', 0, 360);
    if (ga !== undefined) patch.gradAngle = ga;
  }
  if (typeof t.italic === 'boolean') patch.italic = t.italic;
  if (typeof t.uppercase === 'boolean') patch.uppercase = t.uppercase;
  return patch;
}

function boxPatch(raw: Record<string, unknown>): Partial<Block> {
  const out: Partial<Block> = {};
  const bg = hex(raw.bg);
  if (bg) {
    out.bg = bg;
    out.bgOn = true;
  }
  const radius = num(raw.radius, 0, 60);
  if (radius !== undefined) out.radius = Math.round(radius);
  const btnBg = hex(raw.btnBg);
  if (btnBg) out.btnBg = btnBg;
  const btnFg = hex(raw.btnFg);
  if (btnFg) out.btnFg = btnFg;
  return out;
}

export interface DesignPlanResult {
  page: Page;
  summary: string;
}

export function applyDesignPlan(page: Page, data: Record<string, unknown>, opts: { existingOnly?: boolean } = {}): DesignPlanResult {
  let next: Page = { ...page };

  const p = rec(data.page);
  const bgA = hex(p.bgA);
  const bgB = hex(p.bgB);
  if (bgA) next.bgA = bgA;
  if (bgB) next.bgB = bgB;
  if (p.bgMode === 'solid' || p.bgMode === 'gradient') next.bgMode = p.bgMode;
  const angle = num(p.bgAngle, 0, 360);
  if (angle !== undefined) next.bgAngle = Math.round(angle);
  const maxWidth = num(p.maxWidth, 480, 1400);
  if (maxWidth !== undefined) next.maxWidth = Math.round(maxWidth);
  const padY = num(p.padY, 0, 160);
  if (padY !== undefined) next.padY = Math.round(padY);

  const blocksRaw = !opts.existingOnly && Array.isArray(data.blocks) ? data.blocks.slice(0, 40) : [];
  const builds: Block[] = [];
  for (const item of blocksRaw) {
    const b = rec(item);
    if (typeof b.kind !== 'string' || !KINDS.has(b.kind)) continue;
    const kind = b.kind as BlockKind;
    const base = makeBlockWithText(kind, str(b.text, 1200) ?? '');
    const over: Partial<Block> = { ...boxPatch(b) };
    if (Array.isArray(b.items) && kind === 'columns') {
      over.items = b.items
        .slice(0, 4)
        .map((it) => ({ title: str(rec(it).title, 80) ?? '', body: str(rec(it).body, 400) ?? '' }));
      over.cols = Math.min(4, Math.max(1, over.items.length));
    }
    if (kind === 'gallery') {
      const count = Math.round(num(b.count, 1, 9) ?? base.images.length);
      over.images = Array.from({ length: count }, (_, i) => base.images[i] ?? { src: '', caption: `Picture ${i + 1}` });
    }
    builds.push({ ...base, ...over, type: { ...base.type, ...typePatch(b) } });
  }

  const styles = rec(data.kindStyles);
  const restyle = (blocks: Block[]) =>
    blocks.map((blk) => {
      const s = rec(styles[blk.kind]);
      if (!Object.keys(s).length) return blk;
      return { ...blk, ...boxPatch(s), type: { ...blk.type, ...typePatch(s) } };
    });

  if (builds.length > 0 && data.mode !== 'restyle') {
    next.blocks = restyle(builds);
  } else {
    next.blocks = restyle(next.blocks);
  }

  const edits = Array.isArray(data.edits) ? data.edits.slice(0, 60) : [];
  if (edits.length > 0) {
    next.blocks = next.blocks.map((blk, i) => {
      const hit = edits.map(rec).filter((e) => e.index === i);
      return hit.reduce<Block>((acc, e) => {
        const textNew = opts.existingOnly ? undefined : str(e.text, 1200);
        return { ...acc, ...boxPatch(e), ...(textNew ? { text: textNew } : {}), type: { ...acc.type, ...typePatch(e) } };
      }, blk);
    });
  }

  const name = str(data.pageName, 40);
  if (name) next.name = name;
  const summary = str(data.summary, 240) ?? 'Your page has a fresh new look.';
  return { page: next, summary };
}

export function buildDesignPrompts(
  page: Page,
  request: string,
  opts: { existingOnly?: boolean } = {},
): { systemPrompt: string; userPrompt: string } {
  const anims = ANIMS.map((a) => a.id).join(', ');
  const kinds = Object.keys(KIND_INFO).join(', ');
  const fx = FX_PRESETS.map((f) => f.id).join(', ');

  const modeRules = opts.existingOnly
    ? `- EXISTING ONLY is switched on. Do not add, remove or rewrite blocks and never change their words. Use mode "restyle" and change only what the owner asks for, using "edits" (by block index) or "kindStyles". Leave everything else exactly as it is.`
    : `- mode "restyle" keeps the existing blocks and only changes page colours, kindStyles and edits. Use it when the owner asks to change the mood, colours, fonts or effects.
- mode "build" replaces the page with your "blocks". Use it when the owner asks for new content or a new page. Write warm, vivid, kid-friendly storybook copy, not placeholder text.`;

  const systemPrompt = `You are a senior art director and motion designer for a storybook website builder used by a family storyteller. You restyle one web page, and when asked you write its words. Reply with ONE JSON object only, no prose.

JSON shape (every key optional except summary):
{
  "summary": "one friendly sentence about what you did",
  "mode": "build" | "restyle",
  "pageName": "short page name",
  "page": { "bgMode": "solid"|"gradient", "bgA": "#hex", "bgB": "#hex", "bgAngle": 0-360, "maxWidth": 600-1200, "padY": 16-120 },
  "kindStyles": { "<kind>": <STYLE> },
  "edits": [ { "index": <block number from the current page>, ...<STYLE>, "text": "only when not EXISTING ONLY" } ],
  "blocks": [ { "kind": "<kind>", "text": "words", ...<STYLE>, "count": 1-9, "items": [ { "title": "...", "body": "..." } ] } ]
}

<STYLE> keys (all optional):
{ "recipe": "<recipe id>", "fx": "<preset>", "font": "<font>", "size": 12-200, "weight": 300-900, "color": "#hex", "align": "left|center|right", "anim": "<anim>",
  "texture": "<texture id>", "rough": 0-10, "charAnim": "rise|fade|drop|flicker|none",
  "particles": { "id": "<particle id>", "count": 3-40, "color": "#hex" },
  "motion": "<motion preset id>" or { "duration": 0.2-20, "delay": 0-10, "loop": true|false, "easing": "ease|linear|ease-in-out|spring", "keys": [ { "t": 0-100, "x": px, "y": px, "scale": 0.1-3, "rotate": deg, "opacity": 0-1, "blur": 0-30 } ] },
  "type": { "strokeW": 0-10, "strokeColor": "#hex", "extrude": 0-30, "extrudeColor": "#hex", "extrudeAngle": 0-360, "glow": 0-50, "glowColor": "#hex", "letterSpacing": -4-30, "lineHeight": 0.8-2.4, "skewX": -30-30, "gradA": "#hex", "gradB": "#hex", "gradAngle": 0-360, "italic": true|false, "uppercase": true|false },
  "bg": "#hex", "radius": 0-40, "btnBg": "#hex", "btnFg": "#hex" }

How to work:
- Start from a "recipe" when one fits, then adjust with the other keys so the result is original. Combine a recipe with particles and motion for a finished look.
- Build custom looks from the "type" numbers when no recipe fits: font + texture + rough + extrude + shadow/glow.
${modeRules}
- Allowed kinds: ${kinds}. "count" is only for gallery, "items" is only for columns (2-3 items).
- Allowed fx presets (older simple looks): ${fx}. Allowed simple anim values: ${anims}.
- Keep text readable: strong contrast against the page background, never grey on grey. Texture, roughness and particles are for headings and hero text, not paragraphs.
- Pick 3 to 5 colours for the whole page and reuse them. Use one display font for headings and one calm font for body text.
- Never include image URLs. Image and gallery blocks stay empty for the owner to fill.
- Be honest in the summary: describe the look you made, in plain words.

${capabilityCatalog()}

${pickKnowledge(request)}`;

  const current = {
    pageName: page.name,
    bgMode: page.bgMode,
    bgA: page.bgA,
    bgB: page.bgB,
    blocks: page.blocks.slice(0, 30).map((b, index) => ({
      index,
      kind: b.kind,
      text: b.text.slice(0, 90),
      font: b.type.font,
      size: b.type.size,
      color: b.type.color,
      texture: b.type.texture !== 'none' ? b.type.texture : undefined,
      particles: b.type.particles && b.type.particles !== 'none' ? b.type.particles : undefined,
      motion: b.type.motion ? b.type.motion.preset : undefined,
    })),
  };

  const userPrompt = `Current page:\n${JSON.stringify(current)}\n\nThe owner asks: ${request}`;
  return { systemPrompt, userPrompt };
}
