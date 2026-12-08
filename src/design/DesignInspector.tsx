import { ImagePlus, Trash2 } from 'lucide-react';
import { useId, useState, type ReactNode } from 'react';
import { FxGroups } from './FxInspector';
import { TypeText } from './TypeText';
import {
  ANIMS,
  FONTS,
  FX_PRESETS,
  fxPatch,
  type Block,
  type FrameStyle,
  type Page,
  type TypeStyle,
} from './designTypes';

const label = 'text-xs font-semibold uppercase tracking-wide text-[#f3ead3]/70';
const field =
  'w-full rounded-lg border border-[#f3ead3]/15 bg-[#0e1d18] px-3 py-2 text-sm text-[#f3ead3] focus-visible:outline-2 focus-visible:outline-[#f2b84b]';

export function Slider({
  name,
  value,
  min,
  max,
  step = 1,
  unit = '',
  onChange,
}: {
  name: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  unit?: string;
  onChange: (v: number) => void;
}) {
  const id = useId();
  return (
    <div className="flex flex-col gap-1">
      <div className="flex items-center justify-between">
        <label htmlFor={id} className="text-sm text-[#f3ead3]">
          {name}
        </label>
        <span className="text-xs tabular-nums text-[#f3ead3]/70">
          {Math.round(value * 100) / 100}
          {unit}
        </span>
      </div>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="h-2 w-full cursor-pointer accent-[#f2b84b]"
      />
    </div>
  );
}

export function Color({ name, value, onChange }: { name: string; value: string; onChange: (v: string) => void }) {
  const id = useId();
  const hex = /^#[0-9a-f]{6}$/i.test(value) ? value : '#ffffff';
  return (
    <div className="flex items-center justify-between gap-3">
      <label htmlFor={id} className="text-sm text-[#f3ead3]">
        {name}
      </label>
      <input
        id={id}
        type="color"
        value={hex}
        onChange={(e) => onChange(e.target.value)}
        className="h-8 w-14 cursor-pointer rounded-md border border-[#f3ead3]/20 bg-transparent"
      />
    </div>
  );
}

export function Toggle({ name, on, onChange }: { name: string; on: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={() => onChange(!on)}
      className={`rounded-lg px-3 py-1.5 text-sm font-semibold transition focus-visible:outline-2 focus-visible:outline-[#f2b84b] ${
        on ? 'bg-[#f2b84b] text-[#0e1d18]' : 'bg-[#0e1d18] text-[#f3ead3] ring-1 ring-[#f3ead3]/15 hover:ring-[#f2b84b]'
      }`}
    >
      {name}
    </button>
  );
}

function Seg<T extends string | number>({
  value,
  options,
  onChange,
  name,
}: {
  value: T;
  options: { id: T; label: string }[];
  onChange: (v: T) => void;
  name: string;
}) {
  return (
    <div role="group" aria-label={name} className="flex gap-1 rounded-lg bg-[#0e1d18] p-1">
      {options.map((o) => (
        <button
          key={String(o.id)}
          type="button"
          aria-pressed={o.id === value}
          onClick={() => onChange(o.id)}
          className={`flex-1 rounded-md px-2 py-1.5 text-xs font-semibold transition focus-visible:outline-2 focus-visible:outline-[#f2b84b] ${
            o.id === value ? 'bg-[#f2b84b] text-[#0e1d18]' : 'text-[#f3ead3] hover:bg-[#f3ead3]/10'
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3 border-b border-[#f3ead3]/10 pb-4">
      <h3 className={label}>{title}</h3>
      {children}
    </section>
  );
}

interface Props {
  block: Block | null;
  page: Page;
  onBlock: (patch: Partial<Block>) => void;
  onType: (patch: Partial<TypeStyle>) => void;
  onPage: (patch: Partial<Page>) => void;
  onDelete: () => void;
  onPickImage: (index: number) => void;
  onAddImageSlot: () => void;
  pages: Page[];
}

type Tab = 'words' | 'type' | 'fx' | 'layout' | 'page';

const hasText = (k: Block['kind']) => ['heading', 'text', 'quote', 'button', 'bubble', 'gallery', 'columns'].includes(k);

export function DesignInspector({ block, page, onBlock, onType, onPage, onDelete, onPickImage, onAddImageSlot, pages }: Props) {
  const [tab, setTab] = useState<Tab>('words');
  const fontId = useId();
  const textId = useId();

  const tabs: { id: Tab; label: string }[] = block
    ? [
        { id: 'words', label: block.kind === 'image' || block.kind === 'gallery' ? 'Pictures' : 'Words' },
        ...(hasText(block.kind) ? [{ id: 'type' as Tab, label: 'Type' }, { id: 'fx' as Tab, label: '3D & FX' }] : []),
        { id: 'layout', label: 'Layout' },
        { id: 'page', label: 'Page' },
      ]
    : [{ id: 'page', label: 'Page' }];
  const active: Tab = block ? (tabs.some((t) => t.id === tab) ? tab : 'words') : 'page';
  const t = block?.type;

  return (
    <div className="flex h-full flex-col">
      <div role="tablist" aria-label="Design controls" className="flex shrink-0 gap-1 border-b border-[#f3ead3]/10 p-2">
        {tabs.map((x) => (
          <button
            key={x.id}
            role="tab"
            type="button"
            aria-selected={active === x.id}
            onClick={() => setTab(x.id)}
            className={`flex-1 rounded-lg px-2 py-2 text-sm font-bold transition focus-visible:outline-2 focus-visible:outline-[#f2b84b] ${
              active === x.id ? 'bg-[#f2b84b] text-[#0e1d18]' : 'text-[#f3ead3] hover:bg-[#f3ead3]/10'
            }`}
          >
            {x.label}
          </button>
        ))}
      </div>

      <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto p-4">
        {!block && active === 'page' && (
          <p className="rounded-xl bg-[#0e1d18] p-3 text-sm text-[#f3ead3]/80">
            Pick something on the page to change its words, type and effects. These controls are for the whole page.
          </p>
        )}

        {block && active === 'words' && (
          <>
            {(block.kind === 'heading' || block.kind === 'text' || block.kind === 'quote' || block.kind === 'button' || block.kind === 'bubble') && (
              <Group title="Words">
                <label htmlFor={textId} className="sr-only">
                  Text
                </label>
                <textarea
                  id={textId}
                  rows={block.kind === 'text' ? 6 : 3}
                  value={block.text}
                  onChange={(e) => onBlock({ text: e.target.value })}
                  className={`${field} resize-y`}
                />
              </Group>
            )}

            {block.kind === 'columns' && (
              <Group title="Columns">
                <Seg
                  name="Number of columns"
                  value={block.cols}
                  options={[1, 2, 3, 4].map((n) => ({ id: n, label: String(n) }))}
                  onChange={(cols) => {
                    const items = [...block.items];
                    while (items.length < cols) items.push({ title: 'New column', body: 'Write something here.' });
                    onBlock({ cols, items });
                  }}
                />
                {block.items.slice(0, block.cols).map((it, i) => (
                  <div key={i} className="flex flex-col gap-2 rounded-xl bg-[#0e1d18] p-3">
                    <input
                      aria-label={`Column ${i + 1} title`}
                      value={it.title}
                      onChange={(e) => onBlock({ items: block.items.map((x, j) => (j === i ? { ...x, title: e.target.value } : x)) })}
                      className={field}
                    />
                    <textarea
                      aria-label={`Column ${i + 1} text`}
                      rows={3}
                      value={it.body}
                      onChange={(e) => onBlock({ items: block.items.map((x, j) => (j === i ? { ...x, body: e.target.value } : x)) })}
                      className={`${field} resize-y`}
                    />
                  </div>
                ))}
              </Group>
            )}

            {(block.kind === 'image' || block.kind === 'gallery') && (
              <>
                <Group title={block.kind === 'image' ? 'Picture' : 'Pictures'}>
                  {block.images.map((img, i) => (
                    <div key={i} className="flex items-center gap-2 rounded-xl bg-[#0e1d18] p-2">
                      <button
                        type="button"
                        onClick={() => onPickImage(i)}
                        aria-label={img.src ? `Replace picture ${i + 1}` : `Add picture ${i + 1}`}
                        className="flex size-14 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-[#16302a] text-[#f2b84b] focus-visible:outline-2 focus-visible:outline-[#f2b84b]"
                      >
                        {img.src ? <img src={img.src} alt="" className="size-full object-cover" /> : <ImagePlus className="size-5" aria-hidden="true" />}
                      </button>
                      <input
                        aria-label={`Caption ${i + 1}`}
                        value={img.caption}
                        placeholder="Caption"
                        onChange={(e) => onBlock({ images: block.images.map((x, j) => (j === i ? { ...x, caption: e.target.value } : x)) })}
                        className={field}
                      />
                      {block.kind === 'gallery' && block.images.length > 1 && (
                        <button
                          type="button"
                          aria-label={`Remove picture ${i + 1}`}
                          onClick={() => onBlock({ images: block.images.filter((_, j) => j !== i) })}
                          className="rounded-md p-2 text-[#f3ead3]/70 hover:bg-[#f3ead3]/10 hover:text-[#f3ead3] focus-visible:outline-2 focus-visible:outline-[#f2b84b]"
                        >
                          <Trash2 className="size-4" aria-hidden="true" />
                        </button>
                      )}
                    </div>
                  ))}
                  {block.kind === 'gallery' && (
                    <button
                      type="button"
                      onClick={onAddImageSlot}
                      className="rounded-lg border-2 border-dashed border-[#f2b84b]/60 py-2 text-sm font-semibold text-[#f2b84b] hover:bg-[#f2b84b]/10 focus-visible:outline-2 focus-visible:outline-[#f2b84b]"
                    >
                      Add another picture
                    </button>
                  )}
                </Group>
                <Group title="Frame">
                  <Seg<FrameStyle>
                    name="Frame style"
                    value={block.frame}
                    options={[
                      { id: 'none', label: 'None' },
                      { id: 'rounded', label: 'Soft' },
                      { id: 'circle', label: 'Circle' },
                      { id: 'polaroid', label: 'Photo' },
                      { id: 'border', label: 'Border' },
                    ]}
                    onChange={(frame) => onBlock({ frame })}
                  />
                  <Seg
                    name="Shape"
                    value={block.aspect}
                    options={[
                      { id: '1/1', label: 'Square' },
                      { id: '4/3', label: '4:3' },
                      { id: '3/2', label: '3:2' },
                      { id: '16/9', label: 'Wide' },
                      { id: '3/4', label: 'Tall' },
                    ]}
                    onChange={(aspect) => onBlock({ aspect })}
                  />
                  <Seg
                    name="Fit"
                    value={block.fit}
                    options={[
                      { id: 'cover', label: 'Fill frame' },
                      { id: 'contain', label: 'Show all' },
                    ]}
                    onChange={(fit) => onBlock({ fit })}
                  />
                  {block.kind === 'gallery' && (
                    <>
                      <Slider name="Columns" value={block.cols} min={1} max={5} onChange={(cols) => onBlock({ cols })} />
                      <Slider name="Gap" value={block.gap} min={0} max={48} unit="px" onChange={(gap) => onBlock({ gap })} />
                    </>
                  )}
                  <Slider name="Shadow" value={block.boxShadow} min={0} max={40} unit="px" onChange={(boxShadow) => onBlock({ boxShadow })} />
                  {block.frame === 'border' && <Color name="Border colour" value={block.borderColor} onChange={(borderColor) => onBlock({ borderColor })} />}
                </Group>
              </>
            )}

            {(block.kind === 'divider' || block.kind === 'spacer') && (
              <Group title={block.kind === 'divider' ? 'Line' : 'Space'}>
                <Slider name="Height" value={block.spaceH} min={8} max={240} unit="px" onChange={(spaceH) => onBlock({ spaceH })} />
                {block.kind === 'divider' && (
                  <>
                    <Slider name="Thickness" value={block.borderW} min={1} max={16} unit="px" onChange={(borderW) => onBlock({ borderW })} />
                    <Color name="Colour" value={block.borderColor} onChange={(borderColor) => onBlock({ borderColor })} />
                  </>
                )}
              </Group>
            )}

            {block.kind === 'button' && (
              <Group title="Where it goes">
                <label className="flex flex-col gap-1 text-sm">
                  <span className="text-[#f3ead3]/80">Opens page</span>
                  <select
                    value={block.linkTo ?? ''}
                    onChange={(e) => onBlock({ linkTo: e.target.value || undefined })}
                    className="rounded-lg bg-[#16302a] px-2 py-2 text-[#f3ead3] focus-visible:outline-2 focus-visible:outline-[#f2b84b]"
                  >
                    <option value="">Nowhere yet</option>
                    {pages.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </label>
              </Group>
            )}

            {block.kind === 'button' && (
              <Group title="Button colours">
                <Color name="Button" value={block.btnBg} onChange={(btnBg) => onBlock({ btnBg })} />
                <Color name="Label" value={block.btnFg} onChange={(btnFg) => onBlock({ btnFg })} />
              </Group>
            )}
          </>
        )}

        {block && t && active === 'type' && (
          <>
            <Group title="Font">
              <label htmlFor={fontId} className="sr-only">
                Font family
              </label>
              <select
                id={fontId}
                value={t.font}
                onChange={(e) => onType({ font: e.target.value })}
                className={field}
                style={{ fontFamily: `'${t.font}'` }}
              >
                {[...new Set(FONTS.map((f) => f.group))].map((g) => (
                  <optgroup key={g} label={g}>
                    {FONTS.filter((f) => f.group === g).map((f) => (
                      <option key={f.name} value={f.name} style={{ fontFamily: `'${f.name}'` }}>
                        {f.name}
                      </option>
                    ))}
                  </optgroup>
                ))}
              </select>
              <Slider name="Size" value={t.size} min={10} max={180} unit="px" onChange={(size) => onType({ size })} />
              <Seg
                name="Weight"
                value={t.weight}
                options={[400, 500, 600, 700, 800, 900].map((w) => ({ id: w, label: String(w) }))}
                onChange={(weight) => onType({ weight })}
              />
              <div className="flex flex-wrap gap-2">
                <Toggle name="Italic" on={t.italic} onChange={(italic) => onType({ italic })} />
                <Toggle name="CAPS" on={t.uppercase} onChange={(uppercase) => onType({ uppercase })} />
                <Toggle name="Underline" on={t.underline} onChange={(underline) => onType({ underline })} />
              </div>
              <Seg
                name="Alignment"
                value={t.align}
                options={[
                  { id: 'left', label: 'Left' },
                  { id: 'center', label: 'Centre' },
                  { id: 'right', label: 'Right' },
                  { id: 'justify', label: 'Justify' },
                ]}
                onChange={(align) => onType({ align })}
              />
            </Group>
            <Group title="Spacing">
              <Slider name="Letter spacing" value={t.letterSpacing} min={-4} max={40} step={0.5} unit="px" onChange={(letterSpacing) => onType({ letterSpacing })} />
              <Slider name="Word spacing" value={t.wordSpacing} min={-4} max={40} unit="px" onChange={(wordSpacing) => onType({ wordSpacing })} />
              <Slider name="Line height" value={t.lineHeight} min={0.8} max={2.6} step={0.05} onChange={(lineHeight) => onType({ lineHeight })} />
            </Group>
            <Group title="Colour">
              <Toggle name="Gradient fill" on={t.gradient} onChange={(gradient) => onType({ gradient })} />
              {t.gradient ? (
                <>
                  <Color name="From" value={t.gradA} onChange={(gradA) => onType({ gradA })} />
                  <Color name="To" value={t.gradB} onChange={(gradB) => onType({ gradB })} />
                  <Slider name="Angle" value={t.gradAngle} min={0} max={360} unit="°" onChange={(gradAngle) => onType({ gradAngle })} />
                </>
              ) : (
                <Color name="Text colour" value={t.color} onChange={(color) => onType({ color })} />
              )}
            </Group>
          </>
        )}

        {block && t && active === 'fx' && (
          <>
            <Group title="Effect presets">
              <div className="grid grid-cols-3 gap-2">
                {FX_PRESETS.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    aria-label={`${p.label} effect`}
                    onClick={() => onType(fxPatch(p))}
                    className="flex h-16 items-center justify-center overflow-hidden rounded-xl bg-[#0e1d18] ring-1 ring-[#f3ead3]/10 transition hover:ring-2 hover:ring-[#f2b84b] focus-visible:outline-2 focus-visible:outline-[#f2b84b]"
                  >
                    <span className="pointer-events-none w-max origin-center scale-[0.4] whitespace-nowrap">
                      <TypeText
                        text={p.label}
                        t={{ ...t, ...p.patch, size: 44, align: 'center', anim: 'none', rotateX: (p.patch.rotateX ?? 0) / 2, rotateY: (p.patch.rotateY ?? 0) / 2 }}
                      />
                    </span>
                  </button>
                ))}
              </div>
            </Group>
            <Group title="3D extrude">
              <Slider name="Depth" value={t.extrude} min={0} max={40} unit="px" onChange={(extrude) => onType({ extrude })} />
              <Slider name="Direction" value={t.extrudeAngle} min={0} max={360} unit="°" onChange={(extrudeAngle) => onType({ extrudeAngle })} />
              <Color name="Side colour" value={t.extrudeColor} onChange={(extrudeColor) => onType({ extrudeColor })} />
            </Group>
            <Group title="Tilt in space">
              <Slider name="Tilt forward / back" value={t.rotateX} min={-70} max={70} unit="°" onChange={(rotateX) => onType({ rotateX })} />
              <Slider name="Turn left / right" value={t.rotateY} min={-70} max={70} unit="°" onChange={(rotateY) => onType({ rotateY })} />
              <Slider name="Slant" value={t.skewX} min={-30} max={30} unit="°" onChange={(skewX) => onType({ skewX })} />
            </Group>
            <Group title="Outline">
              <Slider name="Thickness" value={t.strokeW} min={0} max={10} step={0.5} unit="px" onChange={(strokeW) => onType({ strokeW })} />
              <Color name="Outline colour" value={t.strokeColor} onChange={(strokeColor) => onType({ strokeColor })} />
            </Group>
            <Group title="Shadow and glow">
              <Toggle name="Drop shadow" on={t.shadowOn} onChange={(shadowOn) => onType({ shadowOn })} />
              {t.shadowOn && (
                <>
                  <Slider name="Across" value={t.shadowX} min={-30} max={30} unit="px" onChange={(shadowX) => onType({ shadowX })} />
                  <Slider name="Down" value={t.shadowY} min={-30} max={40} unit="px" onChange={(shadowY) => onType({ shadowY })} />
                  <Slider name="Blur" value={t.shadowBlur} min={0} max={50} unit="px" onChange={(shadowBlur) => onType({ shadowBlur })} />
                </>
              )}
              <Slider name="Glow" value={t.glow} min={0} max={50} unit="px" onChange={(glow) => onType({ glow })} />
              {t.glow > 0 && <Color name="Glow colour" value={t.glowColor} onChange={(glowColor) => onType({ glowColor })} />}
            </Group>
            <Group title="Motion">
              <div className="grid grid-cols-4 gap-1.5">
                {ANIMS.map((a) => (
                  <button
                    key={a.id}
                    type="button"
                    aria-pressed={t.anim === a.id}
                    onClick={() => onType({ anim: a.id })}
                    className={`rounded-lg px-2 py-2 text-xs font-semibold transition focus-visible:outline-2 focus-visible:outline-[#f2b84b] ${
                      t.anim === a.id ? 'bg-[#f2b84b] text-[#0e1d18]' : 'bg-[#0e1d18] text-[#f3ead3] ring-1 ring-[#f3ead3]/15 hover:ring-[#f2b84b]'
                    }`}
                  >
                    {a.label}
                  </button>
                ))}
              </div>
            </Group>
            <FxGroups t={t} onType={onType} />
          </>
        )}

        {block && active === 'layout' && (
          <>
            <Group title="Size and place">
              <Slider name="Width" value={block.widthPct} min={10} max={100} unit="%" onChange={(widthPct) => onBlock({ widthPct })} />
              <Seg
                name="Position"
                value={block.alignSelf}
                options={[
                  { id: 'left', label: 'Left' },
                  { id: 'center', label: 'Centre' },
                  { id: 'right', label: 'Right' },
                ]}
                onChange={(alignSelf) => onBlock({ alignSelf })}
              />
              <Slider name="Move across" value={block.moveX} min={-400} max={400} unit="px" onChange={(moveX) => onBlock({ moveX })} />
              <Slider name="Move up / down" value={block.moveY} min={-300} max={300} unit="px" onChange={(moveY) => onBlock({ moveY })} />
              <Slider name="Rotate" value={block.rotate} min={-180} max={180} unit="°" onChange={(rotate) => onBlock({ rotate })} />
              <Slider name="Scale" value={block.scale} min={0.3} max={2.5} step={0.05} unit="x" onChange={(scale) => onBlock({ scale })} />
              <Slider name="See-through" value={block.opacity} min={0.1} max={1} step={0.05} onChange={(opacity) => onBlock({ opacity })} />
              <p className="text-xs text-[#f3ead3]/60">Tip: you can also drag a block right on the page.</p>
            </Group>
            {block.kind !== 'divider' && block.kind !== 'spacer' && block.kind !== 'image' && (
              <Group title="Box">
                <Toggle name="Background" on={block.bgOn} onChange={(bgOn) => onBlock({ bgOn })} />
                {block.bgOn && <Color name="Fill" value={block.bg} onChange={(bg) => onBlock({ bg })} />}
                <Slider name="Padding across" value={block.padX} min={0} max={120} unit="px" onChange={(padX) => onBlock({ padX })} />
                <Slider name="Padding up / down" value={block.padY} min={0} max={120} unit="px" onChange={(padY) => onBlock({ padY })} />
                <Slider name="Corner roundness" value={block.radius} min={0} max={80} unit="px" onChange={(radius) => onBlock({ radius })} />
                <Slider name="Border" value={block.borderW} min={0} max={12} unit="px" onChange={(borderW) => onBlock({ borderW })} />
                {block.borderW > 0 && <Color name="Border colour" value={block.borderColor} onChange={(borderColor) => onBlock({ borderColor })} />}
                <Slider name="Shadow" value={block.boxShadow} min={0} max={40} unit="px" onChange={(boxShadow) => onBlock({ boxShadow })} />
              </Group>
            )}
          </>
        )}

        {active === 'page' && (
          <Group title="Page background">
            <Seg
              name="Background type"
              value={page.bgMode}
              options={[
                { id: 'solid', label: 'Solid' },
                { id: 'gradient', label: 'Gradient' },
              ]}
              onChange={(bgMode) => onPage({ bgMode })}
            />
            <Color name={page.bgMode === 'solid' ? 'Colour' : 'From'} value={page.bgA} onChange={(bgA) => onPage({ bgA })} />
            {page.bgMode === 'gradient' && (
              <>
                <Color name="To" value={page.bgB} onChange={(bgB) => onPage({ bgB })} />
                <Slider name="Angle" value={page.bgAngle} min={0} max={360} unit="°" onChange={(bgAngle) => onPage({ bgAngle })} />
              </>
            )}
            <Slider name="Content width" value={page.maxWidth} min={480} max={1400} step={10} unit="px" onChange={(maxWidth) => onPage({ maxWidth })} />
            <Slider name="Space top and bottom" value={page.padY} min={0} max={160} unit="px" onChange={(padY) => onPage({ padY })} />
          </Group>
        )}

        {block && (
          <button
            type="button"
            onClick={onDelete}
            className="mt-auto flex items-center justify-center gap-2 rounded-lg border border-[#f2545b]/50 py-2 text-sm font-semibold text-[#f2545b] hover:bg-[#f2545b]/10 focus-visible:outline-2 focus-visible:outline-[#f2545b]"
          >
            <Trash2 className="size-4" aria-hidden="true" />
            Delete this block
          </button>
        )}
      </div>
    </div>
  );
}
