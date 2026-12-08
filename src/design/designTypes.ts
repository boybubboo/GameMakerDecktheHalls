export type BlockKind =
  | 'heading'
  | 'text'
  | 'quote'
  | 'button'
  | 'image'
  | 'gallery'
  | 'columns'
  | 'bubble'
  | 'divider'
  | 'spacer';

export type AnimId = 'none' | 'float' | 'pulse' | 'wobble' | 'wave' | 'glow' | 'rainbow' | 'bounce';

export type CharAnim = 'none' | 'rise' | 'fade' | 'drop' | 'flicker';

export interface MotionKey {
  t: number;
  x: number;
  y: number;
  scale: number;
  rotate: number;
  opacity: number;
  blur: number;
}

export interface MotionSpec {
  preset: string;
  duration: number;
  delay: number;
  loop: boolean;
  easing: 'ease' | 'linear' | 'ease-in-out' | 'spring';
  keys: MotionKey[];
  run: number;
}

export interface TypeStyle {
  font: string;
  size: number;
  weight: number;
  italic: boolean;
  uppercase: boolean;
  underline: boolean;
  letterSpacing: number;
  lineHeight: number;
  wordSpacing: number;
  align: 'left' | 'center' | 'right' | 'justify';
  color: string;
  gradient: boolean;
  gradA: string;
  gradB: string;
  gradAngle: number;
  strokeW: number;
  strokeColor: string;
  shadowOn: boolean;
  shadowX: number;
  shadowY: number;
  shadowBlur: number;
  shadowColor: string;
  extrude: number;
  extrudeColor: string;
  extrudeAngle: number;
  glow: number;
  glowColor: string;
  rotateX: number;
  rotateY: number;
  skewX: number;
  anim: AnimId;
  texture: string;
  rough: number;
  charAnim: CharAnim;
  particles: string;
  particleCount: number;
  particleColor: string;
  motion: MotionSpec | null;
}

export interface GalleryImage {
  src: string;
  caption: string;
}

export interface ColumnItem {
  title: string;
  body: string;
}

export type FrameStyle = 'none' | 'rounded' | 'circle' | 'polaroid' | 'border';

export interface Block {
  id: string;
  kind: BlockKind;
  text: string;
  /** Page id a button opens. */
  linkTo?: string;
  type: TypeStyle;
  widthPct: number;
  alignSelf: 'left' | 'center' | 'right';
  moveX: number;
  moveY: number;
  rotate: number;
  scale: number;
  opacity: number;
  padX: number;
  padY: number;
  bgOn: boolean;
  bg: string;
  radius: number;
  borderW: number;
  borderColor: string;
  boxShadow: number;
  images: GalleryImage[];
  cols: number;
  gap: number;
  aspect: string;
  fit: 'cover' | 'contain';
  frame: FrameStyle;
  items: ColumnItem[];
  btnBg: string;
  btnFg: string;
  spaceH: number;
}

export interface Page {
  id: string;
  name: string;
  bgMode: 'solid' | 'gradient';
  bgA: string;
  bgB: string;
  bgAngle: number;
  maxWidth: number;
  padY: number;
  blocks: Block[];
  /** Page this one hangs from on the site map. Missing means it hangs from Home. */
  parentId?: string | null;
  /** Shown in the main menu unless explicitly false. */
  inMenu?: boolean;
  inFooter?: boolean;
}

export interface DesignDoc {
  pages: Page[];
  activeId: string;
}

export const uid = () => Math.random().toString(36).slice(2, 9);

export const FONTS: { name: string; group: string }[] = [
  { name: 'Playfair Display', group: 'Elegant' },
  { name: 'DM Serif Display', group: 'Elegant' },
  { name: 'Cormorant Garamond', group: 'Elegant' },
  { name: 'Cinzel', group: 'Elegant' },
  { name: 'Lora', group: 'Elegant' },
  { name: 'Abril Fatface', group: 'Bold' },
  { name: 'Archivo Black', group: 'Bold' },
  { name: 'Bungee', group: 'Bold' },
  { name: 'Rubik Mono One', group: 'Bold' },
  { name: 'Shrikhand', group: 'Bold' },
  { name: 'Righteous', group: 'Bold' },
  { name: 'Fredoka', group: 'Friendly' },
  { name: 'Baloo 2', group: 'Friendly' },
  { name: 'Quicksand', group: 'Friendly' },
  { name: 'Outfit', group: 'Friendly' },
  { name: 'Patrick Hand', group: 'Handwritten' },
  { name: 'Caveat', group: 'Handwritten' },
  { name: 'Pacifico', group: 'Handwritten' },
  { name: 'Lobster', group: 'Handwritten' },
  { name: 'Permanent Marker', group: 'Handwritten' },
  { name: 'Bangers', group: 'Fun' },
  { name: 'UnifrakturMaguntia', group: 'Fun' },
  { name: 'Press Start 2P', group: 'Fun' },
  { name: 'Silkscreen', group: 'Fun' },
  { name: 'Orbitron', group: 'Tech' },
  { name: 'Chakra Petch', group: 'Tech' },
  { name: 'Space Grotesk', group: 'Tech' },
  { name: 'JetBrains Mono', group: 'Tech' },
  { name: 'Inter', group: 'Clean' },
  { name: 'Montserrat', group: 'Clean' },
  { name: 'Raleway', group: 'Clean' },
  { name: 'Plus Jakarta Sans', group: 'Clean' },
  { name: 'Rubik Dirt', group: 'Weathered' },
  { name: 'Rubik Distressed', group: 'Weathered' },
  { name: 'Rock Salt', group: 'Weathered' },
  { name: 'Special Elite', group: 'Weathered' },
  { name: 'Londrina Solid', group: 'Weathered' },
  { name: 'Londrina Sketch', group: 'Weathered' },
  { name: 'Cabin Sketch', group: 'Weathered' },
  { name: 'Fredericka the Great', group: 'Weathered' },
  { name: 'Rubik Wet Paint', group: 'Weathered' },
  { name: 'Gloria Hallelujah', group: 'Weathered' },
  { name: 'Amatic SC', group: 'Weathered' },
  { name: 'Almendra', group: 'Fantasy' },
  { name: 'MedievalSharp', group: 'Fantasy' },
  { name: 'Uncial Antiqua', group: 'Fantasy' },
  { name: 'Pirata One', group: 'Fantasy' },
  { name: 'Mystery Quest', group: 'Fantasy' },
  { name: 'Creepster', group: 'Fantasy' },
  { name: 'Jolly Lodger', group: 'Fantasy' },
  { name: 'Henny Penny', group: 'Fantasy' },
  { name: 'Eagle Lake', group: 'Fantasy' },
  { name: 'Cinzel Decorative', group: 'Fantasy' },
  { name: 'Bevan', group: 'Retro' },
  { name: 'Alfa Slab One', group: 'Retro' },
  { name: 'Fontdiner Swanky', group: 'Retro' },
  { name: 'Atomic Age', group: 'Retro' },
  { name: 'Limelight', group: 'Retro' },
  { name: 'Poiret One', group: 'Retro' },
  { name: 'Federo', group: 'Retro' },
  { name: 'Monoton', group: 'Retro' },
  { name: 'Bowlby One', group: 'Retro' },
  { name: 'Chango', group: 'Retro' },
  { name: 'Sancreek', group: 'Retro' },
  { name: 'Rye', group: 'Retro' },
  { name: 'Bungee Shade', group: 'Retro' },
  { name: 'Bungee Inline', group: 'Retro' },
  { name: 'Yeseva One', group: 'Elegant' },
  { name: 'Josefin Sans', group: 'Clean' },
  { name: 'Lilita One', group: 'Friendly' },
  { name: 'Sniglet', group: 'Friendly' },
  { name: 'Frijole', group: 'Fun' },
];

export const defaultType = (over: Partial<TypeStyle> = {}): TypeStyle => ({
  font: 'Fredoka',
  size: 20,
  weight: 500,
  italic: false,
  uppercase: false,
  underline: false,
  letterSpacing: 0,
  lineHeight: 1.4,
  wordSpacing: 0,
  align: 'left',
  color: '#f3ead3',
  gradient: false,
  gradA: '#f2b84b',
  gradB: '#e0553b',
  gradAngle: 180,
  strokeW: 0,
  strokeColor: '#16302a',
  shadowOn: false,
  shadowX: 4,
  shadowY: 6,
  shadowBlur: 10,
  shadowColor: 'rgba(0,0,0,0.45)',
  extrude: 0,
  extrudeColor: '#8a5f19',
  extrudeAngle: 135,
  glow: 0,
  glowColor: '#f2b84b',
  rotateX: 0,
  rotateY: 0,
  skewX: 0,
  anim: 'none',
  texture: 'none',
  rough: 0,
  charAnim: 'none',
  particles: 'none',
  particleCount: 14,
  particleColor: '',
  motion: null,
  ...over,
});

export const fullType = (t: Partial<TypeStyle>): TypeStyle => ({ ...defaultType(), ...t });

export interface FxPreset {
  id: string;
  label: string;
  patch: Partial<TypeStyle>;
}

export const FX_PRESETS: FxPreset[] = [
  { id: 'plain', label: 'Plain', patch: { gradient: false, strokeW: 0, shadowOn: false, extrude: 0, glow: 0, rotateX: 0, rotateY: 0, skewX: 0, particles: 'none', charAnim: 'none' } },
  {
    id: 'storybook',
    label: 'Storybook',
    patch: { font: 'Abril Fatface', color: '#fff3d0', gradient: false, strokeW: 0, extrude: 7, extrudeColor: '#8a3b1e', extrudeAngle: 135, shadowOn: true, shadowX: 6, shadowY: 10, shadowBlur: 12, shadowColor: 'rgba(40,16,8,0.5)', glow: 0 },
  },
  {
    id: 'gold',
    label: 'Gold foil',
    patch: { font: 'Playfair Display', weight: 900, gradient: true, gradA: '#fff1b0', gradB: '#c8821a', gradAngle: 180, strokeW: 0, extrude: 5, extrudeColor: '#6b430c', extrudeAngle: 120, shadowOn: true, shadowX: 3, shadowY: 8, shadowBlur: 10, shadowColor: 'rgba(0,0,0,0.5)', glow: 0 },
  },
  {
    id: 'retro',
    label: 'Retro 3D',
    patch: { font: 'Shrikhand', color: '#ffe066', gradient: false, strokeW: 0, extrude: 14, extrudeColor: '#e0553b', extrudeAngle: 135, shadowOn: true, shadowX: 12, shadowY: 14, shadowBlur: 0, shadowColor: '#16302a', glow: 0, rotateX: 0, rotateY: 0, skewX: -6 },
  },
  {
    id: 'neon',
    label: 'Neon',
    patch: { font: 'Orbitron', weight: 800, color: '#eafff6', gradient: false, strokeW: 0, extrude: 0, shadowOn: false, glow: 22, glowColor: '#2fd9a0' },
  },
  {
    id: 'comic',
    label: 'Comic pop',
    patch: { font: 'Bangers', color: '#ffe14d', gradient: false, strokeW: 3, strokeColor: '#16302a', extrude: 8, extrudeColor: '#16302a', extrudeAngle: 135, shadowOn: false, glow: 0, letterSpacing: 2, skewX: -8 },
  },
  {
    id: 'candy',
    label: 'Candy',
    patch: { font: 'Fredoka', weight: 700, gradient: true, gradA: '#ff8fb1', gradB: '#ffb86b', gradAngle: 160, strokeW: 0, extrude: 6, extrudeColor: '#c2477a', extrudeAngle: 135, shadowOn: true, shadowX: 0, shadowY: 10, shadowBlur: 14, shadowColor: 'rgba(194,71,122,0.45)', glow: 0 },
  },
  {
    id: 'ice',
    label: 'Frost',
    patch: { font: 'Montserrat', weight: 800, gradient: true, gradA: '#ffffff', gradB: '#7fd0ff', gradAngle: 180, strokeW: 0, extrude: 0, shadowOn: false, glow: 16, glowColor: '#7fd0ff' },
  },
  {
    id: 'fire',
    label: 'Ember',
    patch: { font: 'Archivo Black', gradient: true, gradA: '#fff27a', gradB: '#e0391b', gradAngle: 0, strokeW: 0, extrude: 0, shadowOn: false, glow: 20, glowColor: '#ff7a1a' },
  },
  {
    id: 'outline',
    label: 'Outline',
    patch: { font: 'Montserrat', weight: 900, color: 'transparent', gradient: false, strokeW: 2, strokeColor: '#f3ead3', extrude: 0, shadowOn: false, glow: 0, letterSpacing: 3 },
  },
  {
    id: 'soft',
    label: 'Soft shadow',
    patch: { font: 'Outfit', weight: 700, color: '#f3ead3', gradient: false, strokeW: 0, extrude: 0, shadowOn: true, shadowX: 0, shadowY: 8, shadowBlur: 18, shadowColor: 'rgba(0,0,0,0.5)', glow: 0 },
  },
  {
    id: 'tilt',
    label: '3D tilt',
    patch: { font: 'Rubik Mono One', color: '#f2b84b', gradient: false, strokeW: 0, extrude: 18, extrudeColor: '#7a4a10', extrudeAngle: 150, shadowOn: true, shadowX: 14, shadowY: 20, shadowBlur: 22, shadowColor: 'rgba(0,0,0,0.5)', glow: 0, rotateX: 22, rotateY: -24, skewX: 0 },
  },
];

export const fxPatch = (p: FxPreset): Partial<TypeStyle> => ({ texture: 'none', rough: 0, ...p.patch });

export const ANIMS: { id: AnimId; label: string }[] = [
  { id: 'none', label: 'None' },
  { id: 'float', label: 'Float' },
  { id: 'bounce', label: 'Bounce' },
  { id: 'pulse', label: 'Pulse' },
  { id: 'wobble', label: 'Wobble' },
  { id: 'wave', label: 'Wave' },
  { id: 'glow', label: 'Glow' },
  { id: 'rainbow', label: 'Rainbow' },
];

export const KIND_INFO: Record<BlockKind, { label: string; hint: string }> = {
  heading: { label: 'Heading', hint: 'Big title with effects' },
  text: { label: 'Paragraph', hint: 'Body text' },
  quote: { label: 'Quote', hint: 'Pull quote' },
  button: { label: 'Button', hint: 'A link or call to action' },
  image: { label: 'Picture', hint: 'One framed image' },
  gallery: { label: 'Gallery', hint: 'A grid of pictures' },
  columns: { label: 'Columns', hint: 'Side-by-side text' },
  bubble: { label: 'Speech bubble', hint: 'A character talking' },
  divider: { label: 'Divider', hint: 'A line between parts' },
  spacer: { label: 'Space', hint: 'Breathing room' },
};

const baseBlock = (kind: BlockKind, over: Partial<Block> = {}): Block => ({
  id: uid(),
  kind,
  text: '',
  type: defaultType(),
  widthPct: 100,
  alignSelf: 'center',
  moveX: 0,
  moveY: 0,
  rotate: 0,
  scale: 1,
  opacity: 1,
  padX: 0,
  padY: 0,
  bgOn: false,
  bg: '#16302a',
  radius: 16,
  borderW: 0,
  borderColor: '#f2b84b',
  boxShadow: 0,
  images: [],
  cols: 3,
  gap: 16,
  aspect: '4/3',
  fit: 'cover',
  frame: 'rounded',
  items: [],
  btnBg: '#f2b84b',
  btnFg: '#0e1d18',
  spaceH: 48,
  ...over,
});

const FX = (id: string) => FX_PRESETS.find((p) => p.id === id)!.patch;

export function makeBlock(kind: BlockKind): Block {
  switch (kind) {
    case 'heading':
      return baseBlock('heading', {
        text: 'A title worth reading',
        type: defaultType({ size: 64, weight: 700, align: 'center', lineHeight: 1.1, ...FX('storybook') }),
      });
    case 'text':
      return baseBlock('text', {
        text: 'Tell your story here. Pick any words you like, then change the font, size, colour and spacing until it feels just right.',
        widthPct: 70,
        type: defaultType({ size: 20, lineHeight: 1.6, align: 'center' }),
      });
    case 'quote':
      return baseBlock('quote', {
        text: '"The best stories start with a very small door."',
        widthPct: 70,
        padX: 28,
        padY: 22,
        bgOn: true,
        bg: 'rgba(243,234,211,0.08)',
        borderW: 2,
        type: defaultType({ font: 'Lora', size: 28, italic: true, align: 'center', lineHeight: 1.4 }),
      });
    case 'button':
      return baseBlock('button', {
        text: 'Come on in',
        widthPct: 100,
        padX: 34,
        padY: 14,
        radius: 999,
        boxShadow: 12,
        type: defaultType({ font: 'Fredoka', size: 22, weight: 700, color: '#0e1d18', align: 'center' }),
      });
    case 'image':
      return baseBlock('image', {
        widthPct: 60,
        aspect: '3/2',
        frame: 'rounded',
        images: [{ src: '', caption: '' }],
        boxShadow: 14,
      });
    case 'gallery':
      return baseBlock('gallery', {
        cols: 3,
        gap: 16,
        aspect: '1/1',
        frame: 'polaroid',
        images: [
          { src: '', caption: 'Picture one' },
          { src: '', caption: 'Picture two' },
          { src: '', caption: 'Picture three' },
        ],
        type: defaultType({ font: 'Patrick Hand', size: 18, align: 'center', color: '#2a2418' }),
        boxShadow: 10,
      });
    case 'columns':
      return baseBlock('columns', {
        cols: 3,
        gap: 28,
        items: [
          { title: 'Explore', body: 'Wander through the forest and see what you find.' },
          { title: 'Meet', body: 'Say hello to the characters who live here.' },
          { title: 'Make', body: 'Build your own corner of the story.' },
        ],
        type: defaultType({ font: 'Fredoka', size: 18, lineHeight: 1.55, align: 'left' }),
      });
    case 'bubble':
      return baseBlock('bubble', {
        text: 'Hello! I am so glad you came.',
        widthPct: 50,
        alignSelf: 'left',
        padX: 26,
        padY: 20,
        bgOn: true,
        bg: '#fff8e6',
        radius: 28,
        boxShadow: 10,
        type: defaultType({ font: 'Patrick Hand', size: 24, color: '#2a2418', align: 'left' }),
      });
    case 'divider':
      return baseBlock('divider', { widthPct: 40, borderW: 3, borderColor: '#f2b84b', spaceH: 24 });
    case 'spacer':
    default:
      return baseBlock('spacer', { spaceH: 64 });
  }
}

export function makeBlockWithText(kind: BlockKind, text: string, over: Partial<Block> = {}): Block {
  const b = makeBlock(kind);
  return { ...b, text, ...over, type: { ...b.type, ...(over.type ?? {}) } };
}

export function makePage(name: string): Page {
  return {
    id: uid(),
    name,
    bgMode: 'gradient',
    bgA: '#16302a',
    bgB: '#0e1d18',
    bgAngle: 180,
    maxWidth: 960,
    padY: 48,
    blocks: [],
  };
}

export function starterDoc(): DesignDoc {
  const home = makePage('Home');
  home.blocks = [
    makeBlockWithText('heading', 'Welcome to the Whispering Wood', {
      type: { ...makeBlock('heading').type, size: 76 },
    }),
    makeBlockWithText('text', 'A little corner of the forest where every path leads to a story. Take a lantern, follow the fireflies and see who you meet.'),
    makeBlockWithText('button', 'Start the adventure'),
    makeBlock('spacer'),
    {
      ...makeBlock('gallery'),
      images: [
        { src: '/site-maker/tpl-forest.png', caption: 'The Living Forest' },
        { src: '/site-maker/tpl-village.png', caption: 'Storybook Village' },
        { src: '/site-maker/tpl-hollow.png', caption: 'The Tree Hollow' },
      ],
    },
    makeBlock('columns'),
  ];
  return { pages: [home], activeId: home.id };
}
