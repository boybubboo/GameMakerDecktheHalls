import { ImagePlus } from 'lucide-react';
import type { CSSProperties, PointerEvent } from 'react';
import { TypeText } from './TypeText';
import type { Block, GalleryImage } from './designTypes';

interface Props {
  block: Block;
  selected: boolean;
  editable: boolean;
  onSelect: () => void;
  onMove: (x: number, y: number) => void;
  onPickImage: (index: number) => void;
}

function Picture({
  img,
  b,
  onPick,
  editable,
}: {
  img: GalleryImage;
  b: Block;
  onPick: () => void;
  editable: boolean;
}) {
  const polaroid = b.frame === 'polaroid';
  const wrap: CSSProperties = {
    margin: 0,
    background: polaroid ? '#fffaf0' : 'transparent',
    padding: polaroid ? '10px 10px 14px' : 0,
    borderRadius: b.frame === 'rounded' ? 18 : polaroid ? 4 : 0,
    border: b.frame === 'border' ? `6px solid ${b.borderColor}` : undefined,
    boxShadow: b.boxShadow ? `0 ${b.boxShadow}px ${b.boxShadow * 2}px rgba(0,0,0,0.45)` : undefined,
    transform: polaroid ? `rotate(${(img.caption.length % 5) - 2}deg)` : undefined,
  };
  const frame: CSSProperties = {
    aspectRatio: b.aspect,
    width: '100%',
    overflow: 'hidden',
    borderRadius: b.frame === 'circle' ? '50%' : b.frame === 'rounded' ? 12 : 0,
  };
  return (
    <figure style={wrap}>
      <div style={frame}>
        {img.src ? (
          <img
            src={img.src}
            alt={img.caption}
            draggable={false}
            style={{ width: '100%', height: '100%', objectFit: b.fit, display: 'block' }}
          />
        ) : (
          <button
            type="button"
            disabled={!editable}
            onClick={(e) => {
              e.stopPropagation();
              onPick();
            }}
            className="flex size-full flex-col items-center justify-center gap-2 border-2 border-dashed border-[#f2b84b]/70 bg-[#16302a] text-[#f2b84b] focus-visible:outline-2 focus-visible:outline-[#f2b84b]"
          >
            <ImagePlus className="size-8" aria-hidden="true" />
            <span className="text-sm font-semibold">Add a picture</span>
          </button>
        )}
      </div>
      {img.caption && (b.frame === 'polaroid' || b.type.size > 0) && (
        <figcaption style={{ marginTop: polaroid ? 10 : 8 }}>
          <TypeText text={img.caption} t={{ ...b.type, align: 'center' }} />
        </figcaption>
      )}
    </figure>
  );
}

function Inner({ b, onPickImage, editable }: Pick<Props, 'onPickImage' | 'editable'> & { b: Block }) {
  switch (b.kind) {
    case 'heading':
    case 'text':
    case 'quote':
      return <TypeText text={b.text} t={b.type} />;
    case 'button':
      return (
        <span
          style={{
            display: 'inline-block',
            background: b.btnBg,
            padding: `${b.padY}px ${b.padX}px`,
            borderRadius: b.radius,
            boxShadow: b.boxShadow ? `0 ${b.boxShadow / 2}px ${b.boxShadow}px rgba(0,0,0,0.4)` : undefined,
          }}
        >
          <TypeText text={b.text} t={{ ...b.type, color: b.btnFg }} />
        </span>
      );
    case 'image':
      return <Picture img={b.images[0] ?? { src: '', caption: '' }} b={b} editable={editable} onPick={() => onPickImage(0)} />;
    case 'gallery':
      return (
        <div style={{ display: 'grid', gridTemplateColumns: `repeat(${b.cols}, minmax(0, 1fr))`, gap: b.gap }}>
          {b.images.map((img, i) => (
            <Picture key={i} img={img} b={b} editable={editable} onPick={() => onPickImage(i)} />
          ))}
        </div>
      );
    case 'columns':
      return (
        <div style={{ display: 'grid', gridTemplateColumns: `repeat(${b.cols}, minmax(0, 1fr))`, gap: b.gap }}>
          {b.items.slice(0, b.cols).map((it, i) => (
            <div key={i}>
              <TypeText text={it.title} t={{ ...b.type, size: Math.round(b.type.size * 1.5), weight: 700 }} />
              <div style={{ height: 8 }} />
              <TypeText
                text={it.body}
                t={{ ...b.type, gradient: false, extrude: 0, shadowOn: false, glow: 0, strokeW: 0, rotateX: 0, rotateY: 0, skewX: 0, anim: 'none' }}
              />
            </div>
          ))}
        </div>
      );
    case 'bubble':
      return (
        <div style={{ position: 'relative' }}>
          <TypeText text={b.text} t={b.type} />
          <span
            aria-hidden="true"
            style={{
              position: 'absolute',
              left: 36,
              bottom: -b.padY - 14,
              width: 0,
              height: 0,
              borderLeft: '14px solid transparent',
              borderRight: '14px solid transparent',
              borderTop: `18px solid ${b.bg}`,
            }}
          />
        </div>
      );
    case 'divider':
      return <hr style={{ border: 0, borderTop: `${b.borderW}px solid ${b.borderColor}`, margin: `${b.spaceH / 2}px 0` }} />;
    case 'spacer':
    default:
      return <div style={{ height: b.spaceH }} aria-hidden="true" />;
  }
}

export function BlockView({ block: b, selected, editable, onSelect, onMove, onPickImage }: Props) {
  const isBox = b.kind !== 'divider' && b.kind !== 'spacer' && b.kind !== 'button';
  const boxPad = b.kind === 'button' ? 0 : undefined;
  const wrapStyle: CSSProperties = {
    width: `${b.widthPct}%`,
    marginLeft: b.alignSelf === 'left' ? 0 : 'auto',
    marginRight: b.alignSelf === 'right' ? 0 : 'auto',
    transform: `translate(${b.moveX}px, ${b.moveY}px) rotate(${b.rotate}deg) scale(${b.scale})`,
    opacity: b.opacity,
    textAlign: b.kind === 'button' ? b.type.align : undefined,
    position: 'relative',
    cursor: editable ? 'grab' : 'default',
    touchAction: editable ? 'none' : undefined,
  };
  const boxStyle: CSSProperties = {
    padding: boxPad ?? `${b.padY}px ${b.padX}px`,
    background: b.bgOn ? b.bg : undefined,
    borderRadius: b.bgOn || b.borderW ? b.radius : undefined,
    border: b.borderW && isBox ? `${b.borderW}px solid ${b.borderColor}` : undefined,
    boxShadow: b.boxShadow && b.bgOn ? `0 ${b.boxShadow}px ${b.boxShadow * 2}px rgba(0,0,0,0.4)` : undefined,
  };

  const down = (e: PointerEvent<HTMLDivElement>) => {
    if (!editable) return;
    const target = e.target as HTMLElement;
    if (target.closest('button')) return;
    onSelect();
    const sx = e.clientX;
    const sy = e.clientY;
    const ox = b.moveX;
    const oy = b.moveY;
    const move = (ev: globalThis.PointerEvent) =>
      onMove(Math.round(ox + ev.clientX - sx), Math.round(oy + ev.clientY - sy));
    const up = () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
  };

  return (
    <div
      style={wrapStyle}
      onPointerDown={down}
      className={editable ? `group rounded-md ${selected ? 'outline-2 outline-offset-4 outline-[#f2b84b]' : 'hover:outline-2 hover:outline-dashed hover:outline-offset-4 hover:outline-[#f2b84b]/50'}` : undefined}
      aria-label={editable ? `${b.kind} block` : undefined}
    >
      <div style={boxStyle}>
        <Inner b={b} onPickImage={onPickImage} editable={editable} />
      </div>
    </div>
  );
}
