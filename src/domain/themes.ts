import type { ThemeId } from '../types/models';

export interface ThemeMeta {
  id: ThemeId;
  name: string;
  shortLabel: string;
  description: string;
  group: 'manhwa' | 'classic';
  isLight: boolean;
  swatch: string;
  orbPrimaryRgb: string;
  orbSecondaryRgb: string;
  orbHighlightRgb: string;
  aliases: string[];
}

export const THEME_OPTIONS: ThemeMeta[] = [
  {
    id: 'shadow-system',
    name: 'Shadow System',
    shortLabel: 'Shadow System',
    description: 'Midnight blue, violet glow, and floating system panels.',
    group: 'manhwa',
    isLight: false,
    swatch: 'linear-gradient(135deg, #0b1024 0%, #5b3fd6 60%, #8a73ff 100%)',
    orbPrimaryRgb: '132,110,255',
    orbSecondaryRgb: '56,162,255',
    orbHighlightRgb: '216,181,108',
    aliases: ['shadow system', 'shadow', 'system', 'solo leveling'],
  },
  {
    id: 'murim-sanctuary',
    name: 'Murim Sanctuary',
    shortLabel: 'Murim Sanctuary',
    description: 'Jade, antique gold, misty mountains, and scroll-inspired panels.',
    group: 'manhwa',
    isLight: false,
    swatch: 'linear-gradient(135deg, #0f211e 0%, #2d7d6c 60%, #d4af64 100%)',
    orbPrimaryRgb: '78,194,166',
    orbSecondaryRgb: '212,175,100',
    orbHighlightRgb: '140,228,206',
    aliases: ['murim sanctuary', 'murim', 'sanctuary', 'jade', 'sect'],
  },
  {
    id: 'regression-archive',
    name: 'Regression Archive',
    shortLabel: 'Regression Archive',
    description: 'Layered silver-slate panels and subtle time-inspired rings.',
    group: 'manhwa',
    isLight: false,
    swatch: 'linear-gradient(135deg, #131622 0%, #4d5c8a 58%, #e1a86b 100%)',
    orbPrimaryRgb: '148,168,232',
    orbSecondaryRgb: '225,168,107',
    orbHighlightRgb: '224,232,255',
    aliases: ['regression archive', 'regression', 'archive', 'time', 'chronicle'],
  },
  {
    id: 'hunter-interface',
    name: 'Hunter Interface',
    shortLabel: 'Hunter Interface',
    description: 'Clean blue holograms and compact high-clarity status displays.',
    group: 'manhwa',
    isLight: false,
    swatch: 'linear-gradient(135deg, #081726 0%, #1c85d6 60%, #58d5ff 100%)',
    orbPrimaryRgb: '40,170,255',
    orbSecondaryRgb: '88,213,255',
    orbHighlightRgb: '212,243,255',
    aliases: ['hunter interface', 'hunter', 'hologram', 'blue'],
  },
  {
    id: 'celestial-library',
    name: 'Celestial Library',
    shortLabel: 'Celestial Library',
    description: 'Warm antique gold, manuscript tones, and starry indigo skies.',
    group: 'manhwa',
    isLight: false,
    swatch: 'linear-gradient(135deg, #141226 0%, #5d4430 58%, #e6c278 100%)',
    orbPrimaryRgb: '230,194,120',
    orbSecondaryRgb: '142,118,224',
    orbHighlightRgb: '255,241,204',
    aliases: ['celestial library', 'celestial', 'library', 'star', 'manuscript'],
  },
  {
    id: 'neon-arena',
    name: 'Neon Arena',
    shortLabel: 'Neon Arena',
    description: 'Bold electric cyan-cobalt sports styling with crisp progress meters.',
    group: 'manhwa',
    isLight: false,
    swatch: 'linear-gradient(135deg, #071222 0%, #0f4db8 52%, #31e3c4 100%)',
    orbPrimaryRgb: '49,227,196',
    orbSecondaryRgb: '56,144,255',
    orbHighlightRgb: '232,255,248',
    aliases: ['neon arena', 'neon', 'arena', 'blue lock', 'sports'],
  },
  {
    id: 'astral',
    name: 'Astral Sanctuary',
    shortLabel: 'Astral',
    description: 'Original calm midnight-blue, violet, muted gold, and jade palette.',
    group: 'classic',
    isLight: false,
    swatch: 'linear-gradient(135deg, #0b1021 0%, #4ec2a6 60%, #9e88e6 100%)',
    orbPrimaryRgb: '78,194,166',
    orbSecondaryRgb: '158,136,230',
    orbHighlightRgb: '216,181,108',
    aliases: ['astral', 'astral sanctuary'],
  },
  {
    id: 'sage',
    name: 'Calm Sage (Light)',
    shortLabel: 'Calm Sage',
    description: 'Soft botanical light theme with strong dark text contrast.',
    group: 'classic',
    isLight: true,
    swatch: 'linear-gradient(135deg, #f5f5ef 0%, #d7dfd5 55%, #2f6350 100%)',
    orbPrimaryRgb: '47,99,80',
    orbSecondaryRgb: '94,75,139',
    orbHighlightRgb: '196,162,92',
    aliases: ['calm sage', 'sage', 'light'],
  },
  {
    id: 'linen',
    name: 'Warm Linen (Light)',
    shortLabel: 'Warm Linen',
    description: 'Paper-warm light theme inspired by printed notebooks.',
    group: 'classic',
    isLight: true,
    swatch: 'linear-gradient(135deg, #faf6ef 0%, #dfd3c0 55%, #8c6222 100%)',
    orbPrimaryRgb: '140,98,34',
    orbSecondaryRgb: '47,99,80',
    orbHighlightRgb: '220,185,112',
    aliases: ['warm linen', 'linen', 'paper'],
  },
  {
    id: 'dusk',
    name: 'Quiet Dusk (Dark)',
    shortLabel: 'Quiet Dusk',
    description: 'Low-glare forest dusk dark palette.',
    group: 'classic',
    isLight: false,
    swatch: 'linear-gradient(135deg, #141b18 0%, #32423a 55%, #72b89a 100%)',
    orbPrimaryRgb: '114,184,154',
    orbSecondaryRgb: '167,148,221',
    orbHighlightRgb: '217,185,116',
    aliases: ['quiet dusk', 'dusk'],
  },
];

export const VALID_THEME_IDS = new Set<ThemeId>(THEME_OPTIONS.map((t) => t.id));

export function getThemeMeta(themeId: ThemeId): ThemeMeta {
  return THEME_OPTIONS.find((t) => t.id === themeId) ?? THEME_OPTIONS[0];
}

export function isLightThemeId(themeId: ThemeId): boolean {
  return getThemeMeta(themeId).isLight;
}

export function matchThemeFromText(text: string): ThemeMeta | null {
  const lower = text.toLowerCase();
  for (const theme of THEME_OPTIONS) {
    if (lower.includes(theme.name.toLowerCase())) return theme;
    if (theme.aliases.some((alias) => lower.includes(alias))) return theme;
  }
  return null;
}

/**
 * Default favorite manhwa list (includes alternate English titles as noted by the user).
 * Editable and expandable in Settings.
 */
export const DEFAULT_FAVORITE_MANHWA: string[] = [
  'Solo Leveling',
  'Solo Leveling: Ragnarok',
  'SSS-Class Revival Hunter / SSS-Class Suicide Hunter',
  'The Youngest Son of a Swordmaster',
  'Blue Lock',
  'Reaper / Moonlight Reaper',
  'Lookism',
  'Eleceed',
  'Magic Emperor',
  'Top Tier Providence',
  'I’m an Evil God',
  'My Disciples Are All Villains',
];
