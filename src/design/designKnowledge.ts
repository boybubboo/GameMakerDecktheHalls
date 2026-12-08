import { MOTION_PRESETS, PARTICLES, TEXTURES } from './designFx';
import { FONTS, type TypeStyle } from './designTypes';

export interface Recipe {
  id: string;
  label: string;
  keywords: string[];
  patch: Partial<TypeStyle>;
  note: string;
}

const P = (patch: Partial<TypeStyle>) => patch;

export const RECIPES: Recipe[] = [
  {
    id: 'weathered-wood',
    label: 'Weathered wood',
    keywords: ['wood', 'wooden', 'weathered', 'plank', 'rustic', 'barn', 'timber', 'cabin'],
    note: 'Heavy slab face, wood grain fill, dark carved edge, rough outline.',
    patch: P({ font: 'Alfa Slab One', weight: 400, texture: 'wood', rough: 3, extrude: 4, extrudeColor: '#3a2412', extrudeAngle: 120, shadowOn: true, shadowX: 2, shadowY: 6, shadowBlur: 8, shadowColor: 'rgba(0,0,0,0.5)', strokeW: 0, glow: 0 }),
  },
  {
    id: 'twig-letters',
    label: 'Made of sticks',
    keywords: ['stick', 'sticks', 'twig', 'twigs', 'branch', 'branches', 'driftwood', 'bark'],
    note: 'Thin rough strokes with bark texture and strong roughness so edges look broken like branches. Pair with moss or leaves.',
    patch: P({ font: 'Londrina Solid', weight: 900, texture: 'bark', rough: 8, letterSpacing: 2, extrude: 3, extrudeColor: '#24180e', extrudeAngle: 135, shadowOn: true, shadowX: 2, shadowY: 5, shadowBlur: 7, shadowColor: 'rgba(0,0,0,0.55)', strokeW: 1, strokeColor: '#2b1d10', glow: 0 }),
  },
  {
    id: 'carved-stone',
    label: 'Carved stone',
    keywords: ['stone', 'rock', 'carved', 'granite', 'ancient', 'ruin', 'monument', 'castle'],
    note: 'Roman capitals, stone fill, deep dark extrusion like cut letters.',
    patch: P({ font: 'Cinzel', weight: 900, uppercase: true, texture: 'stone', rough: 2, extrude: 6, extrudeColor: '#35383a', extrudeAngle: 135, shadowOn: true, shadowX: 4, shadowY: 8, shadowBlur: 10, shadowColor: 'rgba(0,0,0,0.5)', letterSpacing: 3, glow: 0 }),
  },
  {
    id: 'mossy-ruin',
    label: 'Mossy ruin',
    keywords: ['moss', 'mossy', 'overgrown', 'ruin', 'jungle', 'forgotten'],
    note: 'Stone letterforms covered with moss tones.',
    patch: P({ font: 'Cinzel Decorative', weight: 900, texture: 'moss', rough: 3, extrude: 5, extrudeColor: '#26331f', extrudeAngle: 135, shadowOn: true, shadowX: 3, shadowY: 7, shadowBlur: 9, shadowColor: 'rgba(0,0,0,0.5)', glow: 0 }),
  },
  {
    id: 'rusted-iron',
    label: 'Rusted iron',
    keywords: ['rust', 'rusty', 'iron', 'industrial', 'steampunk', 'factory', 'metal'],
    note: 'Heavy gothic slab, rust texture, hard edge.',
    patch: P({ font: 'Rubik Distressed', weight: 400, texture: 'rust', rough: 3, extrude: 4, extrudeColor: '#2a140a', extrudeAngle: 135, shadowOn: true, shadowX: 3, shadowY: 6, shadowBlur: 6, shadowColor: 'rgba(0,0,0,0.6)', glow: 0 }),
  },
  {
    id: 'gold-leaf',
    label: 'Gold leaf',
    keywords: ['gold', 'golden', 'luxury', 'royal', 'treasure', 'gilded', 'regal', 'foil'],
    note: 'High contrast serif, gold fill, soft shadow, thin dark extrusion.',
    patch: P({ font: 'Playfair Display', weight: 900, texture: 'gold', rough: 0, extrude: 4, extrudeColor: '#5a3a08', extrudeAngle: 120, shadowOn: true, shadowX: 2, shadowY: 8, shadowBlur: 12, shadowColor: 'rgba(0,0,0,0.5)', glow: 6, glowColor: '#ffd36b' }),
  },
  {
    id: 'polished-silver',
    label: 'Polished silver',
    keywords: ['silver', 'chrome', 'steel', 'metallic', 'platinum', 'sleek'],
    note: 'Clean geometric face with chrome gradient fill.',
    patch: P({ font: 'Montserrat', weight: 900, texture: 'silver', rough: 0, extrude: 3, extrudeColor: '#3b434a', extrudeAngle: 120, shadowOn: true, shadowX: 0, shadowY: 8, shadowBlur: 12, shadowColor: 'rgba(0,0,0,0.5)', glow: 0 }),
  },
  {
    id: 'copper-brass',
    label: 'Brushed copper',
    keywords: ['copper', 'brass', 'bronze', 'victorian', 'steam', 'antique'],
    note: 'Warm brushed metal on a slab or serif.',
    patch: P({ font: 'Bevan', weight: 400, texture: 'copper', rough: 1, extrude: 4, extrudeColor: '#4a2410', extrudeAngle: 125, shadowOn: true, shadowX: 2, shadowY: 7, shadowBlur: 10, shadowColor: 'rgba(0,0,0,0.5)', glow: 0 }),
  },
  {
    id: 'neon-sign',
    label: 'Neon sign',
    keywords: ['neon', 'glowing', 'night', 'arcade', 'cyber', 'synthwave', 'vegas', 'sign'],
    note: 'Thin tube face, bright core and strong coloured glow.',
    patch: P({ font: 'Monoton', weight: 400, texture: 'none', gradient: false, color: '#fff5fb', glow: 26, glowColor: '#ff2fa4', extrude: 0, shadowOn: false, strokeW: 0, rough: 0 }),
  },
  {
    id: 'chalkboard',
    label: 'Chalk on a board',
    keywords: ['chalk', 'chalkboard', 'school', 'classroom', 'blackboard', 'cafe', 'menu'],
    note: 'Hand-lettered chalk with a little roughness. Use a dark green or black page.',
    patch: P({ font: 'Fredericka the Great', weight: 400, texture: 'chalk', rough: 2, extrude: 0, shadowOn: false, glow: 0, strokeW: 0 }),
  },
  {
    id: 'frozen',
    label: 'Frosted ice',
    keywords: ['ice', 'icy', 'frost', 'frozen', 'winter', 'snow', 'arctic', 'crystal'],
    note: 'Bold clean face with crystal fill and a cold glow. Add snow.',
    patch: P({ font: 'Montserrat', weight: 900, texture: 'ice', rough: 1, glow: 14, glowColor: '#8fd3f4', extrude: 2, extrudeColor: '#3a7fa6', extrudeAngle: 120, shadowOn: false }),
  },
  {
    id: 'molten',
    label: 'Molten lava',
    keywords: ['lava', 'molten', 'volcano', 'fire', 'fiery', 'hot', 'dragon', 'inferno'],
    note: 'Heavy display face, lava fill, orange glow. Add embers.',
    patch: P({ font: 'Archivo Black', weight: 400, texture: 'lava', rough: 3, glow: 22, glowColor: '#ff6a00', extrude: 3, extrudeColor: '#4a0f05', extrudeAngle: 135, shadowOn: false }),
  },
  {
    id: 'slime',
    label: 'Gooey slime',
    keywords: ['slime', 'goo', 'gooey', 'toxic', 'swamp', 'monster', 'ooze'],
    note: 'Round bubbly face, toxic green gradient and shine.',
    patch: P({ font: 'Chango', weight: 400, texture: 'none', gradient: true, gradA: '#d9ff5a', gradB: '#35b81a', gradAngle: 180, extrude: 5, extrudeColor: '#1a6a0c', extrudeAngle: 100, shadowOn: true, shadowX: 0, shadowY: 12, shadowBlur: 14, shadowColor: 'rgba(40,120,10,0.5)', glow: 10, glowColor: '#9cff3a', rough: 1 }),
  },
  {
    id: 'candy',
    label: 'Candy gloss',
    keywords: ['candy', 'sweet', 'bubblegum', 'cute', 'pastel', 'bakery', 'dessert', 'toy', 'kawaii'],
    note: 'Fat rounded face, pink gradient, soft tall extrusion.',
    patch: P({ font: 'Lilita One', weight: 400, texture: 'none', gradient: true, gradA: '#ff9ac1', gradB: '#ffb976', gradAngle: 160, extrude: 7, extrudeColor: '#c2477a', extrudeAngle: 105, shadowOn: true, shadowX: 0, shadowY: 12, shadowBlur: 14, shadowColor: 'rgba(194,71,122,0.45)', glow: 0, rough: 0 }),
  },
  {
    id: 'midcentury',
    label: 'Mid-century modern',
    keywords: ['mid century', 'midcentury', 'mid-century', '1950', '1960', 'atomic', 'retro', 'eames', 'diner', 'jetsons', 'googie'],
    note: 'Atomic-age display face, mustard and teal, offset hard shadow, optimistic slant.',
    patch: P({ font: 'Atomic Age', weight: 400, texture: 'none', gradient: false, color: '#f2b233', extrude: 5, extrudeColor: '#0e6a73', extrudeAngle: 135, shadowOn: true, shadowX: 6, shadowY: 8, shadowBlur: 0, shadowColor: '#2a3a3c', skewX: -4, rough: 0, glow: 0 }),
  },
  {
    id: 'diner-script',
    label: 'Retro diner script',
    keywords: ['diner', 'soda', 'fifties', 'rockabilly', 'milkshake', 'jukebox', 'drive-in'],
    note: 'Chunky swanky script with red fill and cream outline.',
    patch: P({ font: 'Fontdiner Swanky', weight: 400, texture: 'none', gradient: false, color: '#e8452c', strokeW: 3, strokeColor: '#fff3d6', extrude: 6, extrudeColor: '#1f5a66', extrudeAngle: 135, shadowOn: false, glow: 0, rough: 0 }),
  },
  {
    id: 'art-deco',
    label: 'Art deco gilt',
    keywords: ['art deco', 'deco', 'gatsby', '1920', 'roaring', 'elegant', 'speakeasy', 'jazz'],
    note: 'Geometric high contrast capitals, gold on black or deep green, wide spacing.',
    patch: P({ font: 'Limelight', weight: 400, uppercase: true, texture: 'gold', letterSpacing: 4, extrude: 2, extrudeColor: '#3a2606', extrudeAngle: 120, shadowOn: false, glow: 0, rough: 0 }),
  },
  {
    id: 'art-nouveau',
    label: 'Art nouveau flourish',
    keywords: ['art nouveau', 'nouveau', 'mucha', 'floral', 'botanical', 'belle epoque', 'organic'],
    note: 'Flowing display serif, muted olive and rose, soft shadow.',
    patch: P({ font: 'Yeseva One', weight: 400, texture: 'none', gradient: true, gradA: '#e8c27a', gradB: '#b4673e', gradAngle: 180, extrude: 2, extrudeColor: '#4a2a18', extrudeAngle: 135, shadowOn: true, shadowX: 2, shadowY: 5, shadowBlur: 8, shadowColor: 'rgba(0,0,0,0.4)', rough: 0, glow: 0 }),
  },
  {
    id: 'victorian-poster',
    label: 'Victorian poster',
    keywords: ['victorian', 'circus', 'carnival', 'poster', 'wanted', 'vintage', 'steampunk', 'fair'],
    note: 'Heavy slab or tuscan face, cream on deep red, hard shadow.',
    patch: P({ font: 'Rye', weight: 400, texture: 'none', gradient: false, color: '#f7e9c4', extrude: 5, extrudeColor: '#4a0e0e', extrudeAngle: 135, shadowOn: true, shadowX: 4, shadowY: 6, shadowBlur: 0, shadowColor: '#1a0505', rough: 1, glow: 0 }),
  },
  {
    id: 'western',
    label: 'Wild west',
    keywords: ['western', 'cowboy', 'saloon', 'wild west', 'desert', 'frontier', 'sheriff'],
    note: 'Wood-type face, tan on dark leather, rough edges.',
    patch: P({ font: 'Sancreek', weight: 400, texture: 'paper', rough: 2, extrude: 4, extrudeColor: '#3a1e0c', extrudeAngle: 135, shadowOn: true, shadowX: 3, shadowY: 5, shadowBlur: 0, shadowColor: '#1e0f06', glow: 0 }),
  },
  {
    id: 'pirate-map',
    label: 'Pirate map ink',
    keywords: ['pirate', 'treasure map', 'map', 'sea', 'ship', 'voyage', 'nautical', 'explorer'],
    note: 'Blackletter-ish ink on aged paper tones.',
    patch: P({ font: 'Pirata One', weight: 400, texture: 'none', gradient: false, color: '#3a2412', rough: 2, extrude: 0, shadowOn: true, shadowX: 1, shadowY: 2, shadowBlur: 3, shadowColor: 'rgba(60,30,10,0.5)', glow: 0 }),
  },
  {
    id: 'parchment-fantasy',
    label: 'Fantasy storybook',
    keywords: ['fantasy', 'fairy', 'fairytale', 'wizard', 'magic', 'medieval', 'knight', 'dragon', 'elf', 'enchanted'],
    note: 'Uncial or medieval face, warm gold on forest green or parchment, gentle glow. Add fireflies or sparkles.',
    patch: P({ font: 'Almendra', weight: 400, texture: 'none', gradient: true, gradA: '#fff0b8', gradB: '#e0a93a', gradAngle: 180, extrude: 3, extrudeColor: '#4a2f0c', extrudeAngle: 135, shadowOn: true, shadowX: 2, shadowY: 6, shadowBlur: 10, shadowColor: 'rgba(0,0,0,0.5)', glow: 10, glowColor: '#ffd36b', rough: 0 }),
  },
  {
    id: 'haunted',
    label: 'Haunted and spooky',
    keywords: ['spooky', 'haunted', 'ghost', 'halloween', 'horror', 'creepy', 'witch', 'graveyard', 'scary'],
    note: 'Dripping or jagged face, sickly green or orange glow, flicker.',
    patch: P({ font: 'Creepster', weight: 400, texture: 'none', gradient: false, color: '#d7ff7a', glow: 16, glowColor: '#7aff2a', extrude: 4, extrudeColor: '#1a0a2a', extrudeAngle: 135, shadowOn: false, rough: 2, charAnim: 'flicker' }),
  },
  {
    id: 'comic-burst',
    label: 'Comic burst',
    keywords: ['comic', 'superhero', 'pow', 'cartoon', 'action', 'bam'],
    note: 'Bold italic comic face with thick black outline and offset shadow.',
    patch: P({ font: 'Bangers', weight: 400, texture: 'none', gradient: false, color: '#ffe14d', strokeW: 3, strokeColor: '#16120a', extrude: 8, extrudeColor: '#16120a', extrudeAngle: 135, letterSpacing: 2, skewX: -8, shadowOn: false, rough: 0, glow: 0 }),
  },
  {
    id: 'blueprint',
    label: 'Blueprint',
    keywords: ['blueprint', 'technical', 'engineer', 'schematic', 'drafting', 'invention', 'inventor'],
    note: 'Thin technical lettering, white on blue, tiny glow.',
    patch: P({ font: 'Chakra Petch', weight: 600, uppercase: true, texture: 'none', gradient: false, color: '#e8f4ff', letterSpacing: 3, glow: 4, glowColor: '#8fd0ff', extrude: 0, shadowOn: false, rough: 0 }),
  },
  {
    id: 'stitched',
    label: 'Stitched cloth',
    keywords: ['stitch', 'stitched', 'cloth', 'fabric', 'quilt', 'patch', 'sewn', 'felt', 'plush', 'knit'],
    note: 'Soft round face over cloth texture with a dashed look.',
    patch: P({ font: 'Lilita One', weight: 400, texture: 'fabric', rough: 1, strokeW: 2, strokeColor: '#f6e4c4', extrude: 3, extrudeColor: '#5a1f18', extrudeAngle: 110, shadowOn: true, shadowX: 0, shadowY: 6, shadowBlur: 8, shadowColor: 'rgba(0,0,0,0.4)', glow: 0 }),
  },
  {
    id: 'night-sky',
    label: 'Starry night',
    keywords: ['galaxy', 'space', 'stars', 'starry', 'cosmic', 'night sky', 'universe', 'moon', 'astronaut'],
    note: 'Bold face filled with starfield. Add twinkling stars.',
    patch: P({ font: 'Righteous', weight: 400, texture: 'galaxy', rough: 0, glow: 12, glowColor: '#a99cff', extrude: 0, shadowOn: false }),
  },
  {
    id: 'handwritten-note',
    label: 'Handwritten note',
    keywords: ['handwritten', 'note', 'diary', 'journal', 'letter', 'personal', 'sketch', 'doodle'],
    note: 'Casual handwriting, dark ink, almost no effects.',
    patch: P({ font: 'Gloria Hallelujah', weight: 400, texture: 'none', gradient: false, color: '#2a2418', extrude: 0, shadowOn: false, glow: 0, rough: 1 }),
  },
  {
    id: 'forest-glow',
    label: 'Enchanted forest glow',
    keywords: ['forest', 'woodland', 'woods', 'lantern', 'glade', 'whispering', 'mushroom', 'firefly'],
    note: 'Warm cream display type with a soft golden halo. Add fireflies.',
    patch: P({ font: 'Abril Fatface', weight: 400, texture: 'none', gradient: false, color: '#fff3d0', glow: 14, glowColor: '#f2b84b', extrude: 4, extrudeColor: '#2a4a1f', extrudeAngle: 135, shadowOn: true, shadowX: 3, shadowY: 8, shadowBlur: 12, shadowColor: 'rgba(0,0,0,0.5)', rough: 0 }),
  },
];

export const RECIPE_BY_ID = new Map(RECIPES.map((r) => [r.id, r]));

export interface StylePlaybook {
  id: string;
  label: string;
  keywords: string[];
  palette: string;
  fonts: string;
  recipes: string[];
  layout: string;
  effects: string;
}

export const STYLES: StylePlaybook[] = [
  {
    id: 'midcentury',
    label: 'Mid-century modern',
    keywords: ['mid century', 'midcentury', 'mid-century', '1950', '1960', 'atomic', 'retro', 'eames', 'googie', 'jetsons', 'modernist'],
    palette: 'cream #f4ead2, mustard #e8a92e, teal #1f6f78, burnt orange #d9622b, charcoal #2b2f33. Pick a cream or teal page.',
    fonts: 'Display: Atomic Age or Fontdiner Swanky or Bevan. Body: Josefin Sans or Quicksand.',
    recipes: ['midcentury', 'diner-script'],
    layout: 'Generous white space, asymmetric blocks, rounded radius 24-40, boomerang and starburst feel, alternate left and right aligned blocks, buttons as pills in orange.',
    effects: 'Slight slant, hard offset shadow, no glow. Motion: pop or slide-left. Sparkles sparingly.',
  },
  {
    id: 'art-deco',
    label: 'Art deco',
    keywords: ['art deco', 'deco', 'gatsby', '1920', 'jazz', 'speakeasy', 'roaring'],
    palette: 'black #0d0d0f, deep emerald #0f3d33, gold #d6a93b, ivory #f5eedb.',
    fonts: 'Display: Limelight or Poiret One uppercase, wide letter spacing. Body: Josefin Sans.',
    recipes: ['art-deco', 'gold-leaf'],
    layout: 'Centred symmetry, narrow max width, thin gold dividers, small caps labels.',
    effects: 'Gold texture, subtle glow. Motion: fade-up, slow.',
  },
  {
    id: 'storybook',
    label: 'Storybook and fairytale',
    keywords: ['storybook', 'fairytale', 'fairy tale', 'bedtime', 'children', 'whimsical', 'cosy', 'cozy', 'cottage', 'cottagecore'],
    palette: 'forest green #16302a, lantern gold #f2b84b, cream #f3ead3, berry #c2477a, moss #6f8a5a.',
    fonts: 'Display: Abril Fatface, Almendra or Shrikhand. Body: Fredoka or Lora.',
    recipes: ['forest-glow', 'parchment-fantasy'],
    layout: 'Centred title, narrow readable text (maxWidth 800-960), polaroid galleries, speech bubbles for characters.',
    effects: 'Fireflies behind the title, soft glow, fade-up on headings, breathe on buttons.',
  },
  {
    id: 'woodland-rustic',
    label: 'Rustic woodland',
    keywords: ['rustic', 'woodland', 'cabin', 'lodge', 'outdoor', 'camping', 'hiking', 'nature', 'forest', 'folk'],
    palette: 'bark brown #3a2a1c, pine #1f3a2b, parchment #eadbb5, ember #d9702b, moss #7a9560.',
    fonts: 'Display: Alfa Slab One, Londrina Solid or Rye. Body: Lora or Kalam style handwriting.',
    recipes: ['weathered-wood', 'twig-letters', 'mossy-ruin'],
    layout: 'Warm dark pages, textured headings, polaroid frames, hand-drawn dividers.',
    effects: 'Wood or bark texture with roughness 3-8, leaves falling or fireflies, drift motion.',
  },
  {
    id: 'victorian-circus',
    label: 'Victorian and circus',
    keywords: ['victorian', 'circus', 'carnival', 'steampunk', 'fair', 'vintage poster', 'gothic'],
    palette: 'oxblood #5a1414, cream #f4e6c3, brass #c28a2e, ink #1a1210.',
    fonts: 'Display: Rye, Bevan or Pirata One. Body: Lora.',
    recipes: ['victorian-poster', 'copper-brass'],
    layout: 'Stacked poster blocks of different sizes, ornate dividers, bold hierarchy.',
    effects: 'Hard shadows, brass texture, flicker motion like gas lamps.',
  },
  {
    id: 'spooky',
    label: 'Spooky and haunted',
    keywords: ['spooky', 'haunted', 'halloween', 'ghost', 'witch', 'horror', 'creepy', 'graveyard'],
    palette: 'midnight #120d1e, purple #3a1f5a, pumpkin #ff7a1a, slime green #b6ff4a, bone #f1ecdc.',
    fonts: 'Display: Creepster or Jolly Lodger. Body: Special Elite.',
    recipes: ['haunted'],
    layout: 'Dark page, centred, off-kilter rotation 1-3 degrees on a few blocks.',
    effects: 'Flicker on letters, dust motes, glow green or orange.',
  },
  {
    id: 'ocean',
    label: 'Ocean and nautical',
    keywords: ['ocean', 'sea', 'underwater', 'nautical', 'sailor', 'pirate', 'beach', 'mermaid', 'whale', 'coral'],
    palette: 'deep navy #0b2a45, teal #1f8a96, foam #e8f6f4, coral #ff7a63, sand #f0dcae.',
    fonts: 'Display: Pirata One, Chango or Righteous. Body: Quicksand.',
    recipes: ['pirate-map', 'frozen'],
    layout: 'Wavy feel: alternate alignments, rounded frames, wide airy spacing.',
    effects: 'Bubbles rising, wave letter animation, drift motion.',
  },
  {
    id: 'space',
    label: 'Space and sci-fi',
    keywords: ['space', 'sci-fi', 'scifi', 'galaxy', 'rocket', 'astronaut', 'cyber', 'futuristic', 'alien'],
    palette: 'void #0a0a1a, violet #5a3fd1, cyan #35e0ff, magenta #ff3fa4, white #ffffff.',
    fonts: 'Display: Orbitron or Monoton. Body: Space Grotesk.',
    recipes: ['night-sky', 'neon-sign', 'blueprint'],
    layout: 'Dark, wide letter spacing, thin borders, glassy panels with low opacity backgrounds.',
    effects: 'Twinkling stars, neon glow, zoom-out reveal.',
  },
  {
    id: 'playful-kids',
    label: 'Playful and kid-friendly',
    keywords: ['kids', 'playful', 'fun', 'bright', 'cartoon', 'toy', 'cute', 'colourful', 'colorful', 'happy'],
    palette: 'sunshine #ffd23f, sky #3bb2ff, grass #5ad16a, tomato #ff5a4a, ink #2a1f3d.',
    fonts: 'Display: Lilita One, Chango or Bangers. Body: Baloo 2 or Fredoka.',
    recipes: ['candy', 'comic-burst'],
    layout: 'Big rounded buttons (radius 999), tilted blocks, large type, lots of colour but one per block.',
    effects: 'Bounce and pop motion, sparkles, wave letters.',
  },
  {
    id: 'minimal',
    label: 'Clean and minimal',
    keywords: ['minimal', 'clean', 'modern', 'simple', 'swiss', 'professional', 'corporate', 'calm'],
    palette: 'off-white #f6f4ef, ink #1b1b1d, one accent such as #2f6bff.',
    fonts: 'Display: Montserrat or Space Grotesk. Body: Inter.',
    recipes: ['handwritten-note'],
    layout: 'Large type, large space, one accent colour, left aligned, thin dividers.',
    effects: 'Almost none. Fade-up only.',
  },
];

const PRINCIPLES = `Design principles to follow:
- Hierarchy: one clear hero heading (56-96px), subheads 28-36px, body 18-22px. Never more than three type sizes per section.
- Contrast: body text must be high contrast against its background. Light text on dark pages, dark text on light cards.
- Pair a single display face with a calm body face. Never use two decorative faces together.
- Texture and roughness are for headings only. Keep paragraphs plain and readable.
- Effects should support the mood: choose one hero effect (texture, glow or particles) and keep the rest quiet.
- Particles belong on headings or hero text, 8-20 particles. Do not put particles on every block.
- Motion: reveal headings once, loop only subtle things (breathe, drift, flicker).
- Roughness above 6 only works with heavy fonts. Thin fonts become unreadable.`;

const score = (hay: string, words: string[]): number => {
  let s = 0;
  for (const w of words) if (hay.includes(w)) s += w.includes(' ') ? 3 : 2;
  return s;
};

export function pickKnowledge(request: string): string {
  const q = request.toLowerCase();
  const recipes = RECIPES.map((r) => ({ r, s: score(q, r.keywords) })).filter((x) => x.s > 0).sort((a, b) => b.s - a.s).slice(0, 4);
  const styles = STYLES.map((st) => ({ st, s: score(q, st.keywords) })).filter((x) => x.s > 0).sort((a, b) => b.s - a.s).slice(0, 2);

  const parts: string[] = [PRINCIPLES];
  if (styles.length > 0) {
    parts.push(
      'Matching style playbooks:\n' +
        styles
          .map(({ st }) => `* ${st.label}\n  palette: ${st.palette}\n  fonts: ${st.fonts}\n  recipes: ${st.recipes.join(', ')}\n  layout: ${st.layout}\n  effects: ${st.effects}`)
          .join('\n'),
    );
  }
  if (recipes.length > 0) {
    parts.push(
      'Matching material recipes (use the "recipe" key, then tweak with the other keys):\n' +
        recipes.map(({ r }) => `* ${r.id}: ${r.note}`).join('\n'),
    );
  }
  return parts.join('\n\n');
}

export function capabilityCatalog(): string {
  const fonts = FONTS.map((f) => f.name).join(', ');
  return `Capabilities you can use (ids must match exactly):
- recipes (whole looks for type): ${RECIPES.map((r) => r.id).join(', ')}
- textures (type fill): ${TEXTURES.filter((t) => t.id !== 'none').map((t) => t.id).join(', ')}
- particles (effects around type): ${PARTICLES.filter((p) => p.id !== 'none').map((p) => p.id).join(', ')}
- motion presets: ${MOTION_PRESETS.map((m) => m.id).join(', ')}
- charAnim (per-letter intro): rise, fade, drop, flicker
- fonts: ${fonts}`;
}
