import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react';
import { TEXTURE_BY_ID, roughFilter } from './designFx';
import { ParticleLayer, ensureRoughFilters, useMotion } from './TypeFx';
import { fullType, type TypeStyle } from './designTypes';

function extrusionShadows(t: TypeStyle): string[] {
  const rad = (t.extrudeAngle * Math.PI) / 180;
  const dx = Math.cos(rad);
  const dy = Math.sin(rad);
  const out: string[] = [];
  for (let i = 1; i <= t.extrude; i += 1) {
    out.push(`${(dx * i).toFixed(2)}px ${(dy * i).toFixed(2)}px 0 ${t.extrudeColor}`);
  }
  return out;
}

function backShadows(t: TypeStyle): string[] {
  const list = extrusionShadows(t);
  if (t.shadowOn) {
    const off = t.extrude;
    const rad = (t.extrudeAngle * Math.PI) / 180;
    list.push(
      `${t.shadowX + Math.cos(rad) * off}px ${t.shadowY + Math.sin(rad) * off}px ${t.shadowBlur}px ${t.shadowColor}`,
    );
  }
  if (t.glow > 0) {
    list.push(`0 0 ${t.glow}px ${t.glowColor}`, `0 0 ${t.glow * 2}px ${t.glowColor}`);
  }
  return list;
}

function renderChars(text: string, mode: string): ReactNode {
  if (mode === 'none') return text;
  const cls = mode === 'wave' ? 'dz-wave-char' : `dz-char dz-char-${mode}`;
  const step = mode === 'wave' ? 0.08 : mode === 'flicker' ? 0.23 : 0.045;
  let n = 0;
  return text.split(/(\s+)/).map((word, wi) =>
    /^\s+$/.test(word) ? (
      word
    ) : (
      <span key={wi} style={{ display: 'inline-block', whiteSpace: 'nowrap' }}>
        {[...word].map((ch, ci) => {
          const delay = (n++ * step).toFixed(2);
          return (
            <span key={ci} className={cls} style={{ animationDelay: `${delay}s` }}>
              {ch}
            </span>
          );
        })}
      </span>
    ),
  );
}

export function TypeText({ text, t: raw, className }: { text: string; t: TypeStyle; className?: string }) {
  const t = fullType(raw);
  const motionRef = useRef<HTMLDivElement>(null);
  useMotion(motionRef, t.motion);
  useEffect(() => {
    if (t.rough > 0) ensureRoughFilters();
  }, [t.rough]);

  const base: CSSProperties = {
    fontFamily: `'${t.font}', system-ui, sans-serif`,
    fontSize: t.size,
    fontWeight: t.weight,
    fontStyle: t.italic ? 'italic' : 'normal',
    textTransform: t.uppercase ? 'uppercase' : 'none',
    textDecoration: t.underline ? 'underline' : 'none',
    letterSpacing: `${t.letterSpacing}px`,
    wordSpacing: `${t.wordSpacing}px`,
    lineHeight: t.lineHeight,
    textAlign: t.align,
    whiteSpace: 'pre-wrap',
    overflowWrap: 'anywhere',
    margin: 0,
  };

  const texture = TEXTURE_BY_ID.get(t.texture);
  const textured = !!texture && texture.id !== 'none';

  const front: CSSProperties = { ...base, position: 'relative' };
  if (textured) {
    front.backgroundImage = texture.image;
    front.backgroundSize = texture.size;
    front.WebkitBackgroundClip = 'text';
    front.backgroundClip = 'text';
    front.color = 'transparent';
    front.WebkitTextFillColor = 'transparent';
  } else if (t.gradient) {
    front.backgroundImage = `linear-gradient(${t.gradAngle}deg, ${t.gradA}, ${t.gradB})`;
    front.WebkitBackgroundClip = 'text';
    front.backgroundClip = 'text';
    front.color = 'transparent';
    front.WebkitTextFillColor = 'transparent';
  } else {
    front.color = t.color;
  }
  if (t.strokeW > 0) {
    front.WebkitTextStroke = `${t.strokeW}px ${t.strokeColor}`;
    front.paintOrder = 'stroke fill';
  }

  const shadows = backShadows(t);
  const hasBack = shadows.length > 0;
  const back: CSSProperties = {
    ...base,
    position: 'absolute',
    inset: 0,
    pointerEvents: 'none',
    color: t.extrude > 0 ? t.extrudeColor : t.gradient ? t.gradB : t.color,
    textShadow: shadows.join(', '),
  };
  if (t.strokeW > 0) back.WebkitTextStroke = `${t.strokeW}px ${t.extrude > 0 ? t.extrudeColor : t.strokeColor}`;

  const tilt = t.rotateX !== 0 || t.rotateY !== 0 || t.skewX !== 0;
  const outer: CSSProperties = tilt
    ? {
        transform: `perspective(900px) rotateX(${t.rotateX}deg) rotateY(${t.rotateY}deg) skewX(${t.skewX}deg)`,
        transformOrigin: 'center',
        position: 'relative',
      }
    : { position: 'relative' };
  const charMode = t.anim === 'wave' ? 'wave' : t.charAnim;
  const simpleAnim = t.anim !== 'none' && t.anim !== 'wave';
  const filter = roughFilter(t.rough);
  const hasParticles = t.particles !== 'none';

  return (
    <div style={outer} className={className}>
      <div ref={motionRef}>
        <div className={simpleAnim ? `dz-anim-${t.anim}` : undefined}>
          <div style={{ position: 'relative' }}>
            <div style={filter ? { filter } : undefined}>
              <div style={{ position: 'relative' }}>
                {hasBack && (
                  <div style={back} aria-hidden="true">
                    {renderChars(text, charMode)}
                  </div>
                )}
                <div style={front}>{renderChars(text, charMode)}</div>
              </div>
            </div>
            {hasParticles && <ParticleLayer id={t.particles} count={t.particleCount} color={t.particleColor} />}
          </div>
        </div>
      </div>
    </div>
  );
}
