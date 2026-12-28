import type { GalleryWallpaperItem, WallpaperState } from '../types/models';

export interface WallpaperOption {
  id: string;
  title: string;
  subtitle: string;
  type: 'gradient' | 'image';
  src?: string;
  gradient: string;
  attribution: string;
  license: string;
  requiredXp?: number;
}

/**
 * Original fantasy scenes generated specifically for Daily Path (zero scraped or copyrighted comic art).
 */
export const WALLPAPER_OPTIONS: WallpaperOption[] = [
  {
    id: 'default',
    title: 'Midnight Astral (Default)',
    subtitle: 'Layered indigo, violet, and jade sky glow — instant offline gradient.',
    type: 'gradient',
    gradient:
      'radial-gradient(circle at 18% 12%, rgba(92, 68, 150, 0.36), transparent 45%), radial-gradient(circle at 84% 18%, rgba(45, 134, 114, 0.25), transparent 42%), radial-gradient(circle at 55% 92%, rgba(196, 162, 92, 0.16), transparent 48%), linear-gradient(165deg, #0b1021 0%, #131630 52%, #0e1828 100%)',
    attribution: 'Original CSS gradient built for Daily Path',
    license: 'Project original',
    requiredXp: 0,
  },
  {
    id: 'misty-temple',
    title: 'Misty Mountain Temple',
    subtitle: 'Twilight jade ridges, fog, and muted-gold sanctuary lanterns.',
    type: 'image',
    src: './wallpapers/misty-temple.jpg',
    gradient: 'linear-gradient(155deg, #101b32 0%, #242147 55%, #163332 100%)',
    attribution: 'Original fantasy illustration generated for Daily Path',
    license: 'Project original (no third-party copyrighted art)',
    requiredXp: 0,
  },
  {
    id: 'moonlit-forest',
    title: 'Moonlit Bamboo Forest',
    subtitle: 'Silver-violet moonlight, cedar silhouettes, and jade fireflies.',
    type: 'image',
    src: './wallpapers/moonlit-forest.jpg',
    gradient: 'linear-gradient(155deg, #0e1626 0%, #1b3135 60%, #2a2444 100%)',
    attribution: 'Original fantasy illustration generated for Daily Path',
    license: 'Project original (no third-party copyrighted art)',
    requiredXp: 0,
  },
  {
    id: 'ancient-library',
    title: "Ancient Scholar's Library",
    subtitle: 'Candlelit stone archive tower beneath a quiet indigo night sky.',
    type: 'image',
    src: './wallpapers/ancient-library.jpg',
    gradient: 'linear-gradient(155deg, #18162c 0%, #322645 55%, #4a3a26 100%)',
    attribution: 'Original fantasy illustration generated for Daily Path',
    license: 'Project original (no third-party copyrighted art)',
    requiredXp: 0,
  },
  {
    id: 'star-sky',
    title: 'Star-Filled Astral Sky',
    subtitle: 'Calm twilight water reflecting muted-gold constellations & jade aurora.',
    type: 'image',
    src: './wallpapers/star-sky.jpg',
    gradient: 'linear-gradient(155deg, #0a0f22 0%, #231f49 55%, #13313a 100%)',
    attribution: 'Original fantasy illustration generated for Daily Path',
    license: 'Project original (no third-party copyrighted art)',
    requiredXp: 0,
  },
  {
    id: 'shadow-sovereign',
    title: 'Shadow Sovereign (MC Archetype)',
    subtitle: 'Dark-fantasy sovereign on obsidian steps before a sapphire dimensional rift.',
    type: 'image',
    src: './wallpapers/shadow-sovereign.jpg',
    gradient: 'linear-gradient(155deg, #090c18 0%, #1d1a38 55%, #182c4e 100%)',
    attribution: 'Original manhwa-inspired character illustration generated for Daily Path (zero scraped panels)',
    license: 'Project original (no third-party copyrighted art)',
    requiredXp: 0,
  },
  {
    id: 'murim-wanderer',
    title: 'Murim Plum Swordsman (MC Archetype)',
    subtitle: 'Wandering swordsman beneath drifting plum blossoms on a misty jade peak.',
    type: 'image',
    src: './wallpapers/murim-wanderer.jpg',
    gradient: 'linear-gradient(155deg, #10202b 0%, #1f3c42 55%, #3f2d3e 100%)',
    attribution: 'Original manhwa-inspired character illustration generated for Daily Path (zero scraped panels)',
    license: 'Project original (no third-party copyrighted art)',
    requiredXp: 0,
  },
  {
    id: 'constellation-tactician',
    title: 'Constellation Tactician (MC Archetype)',
    subtitle: 'Calm strategist in a dark trench coat beneath golden starlight arcs.',
    type: 'image',
    src: './wallpapers/constellation-tactician.jpg',
    gradient: 'linear-gradient(155deg, #0b1124 0%, #1c2440 55%, #3b352c 100%)',
    attribution: 'Original manhwa-inspired character illustration generated for Daily Path (zero scraped panels)',
    license: 'Project original (no third-party copyrighted art)',
    requiredXp: 0,
  },
  {
    id: 'gate-hunter',
    title: 'Gate Hunter Twilight (MC Archetype)',
    subtitle: 'Urban-fantasy hunter overlooking a luminous jade-cyan portal at dusk.',
    type: 'image',
    src: './wallpapers/gate-hunter.jpg',
    gradient: 'linear-gradient(155deg, #0f1a29 0%, #1c3144 55%, #1a4745 100%)',
    attribution: 'Original manhwa-inspired character illustration generated for Daily Path (zero scraped panels)',
    license: 'Project original (no third-party copyrighted art)',
    requiredXp: 0,
  },
];

export const MAX_CUSTOM_WALLPAPER_BYTES = 2_500_000;
export const MAX_GALLERY_UPLOADS = 10;

export function createDefaultWallpaperState(): WallpaperState {
  return {
    selectedId: 'default',
    dashboardWallpaperId: 'default',
    roseWallpaperId: 'star-sky',
    fit: 'cover',
    overlayOpacity: 0.62,
    roseOverlayOpacity: 0.52,
    enabled: true,
    rotateFavorites: false,
    rotationIntervalSeconds: 45,
    favoriteIds: ['star-sky', 'misty-temple'],
    uploads: [],
  };
}

export function getAllGalleryItems(wallpaper: WallpaperState): GalleryWallpaperItem[] {
  const favorites = new Set(wallpaper.favoriteIds ?? []);
  const builtins: GalleryWallpaperItem[] = WALLPAPER_OPTIONS.map((wp) => ({
    id: wp.id,
    title: wp.title,
    subtitle: wp.subtitle,
    src: wp.src ?? '',
    type: 'builtin',
    favorite: favorites.has(wp.id),
    attribution: wp.attribution,
    license: wp.license,
    addedAt: '2026-01-01T00:00:00.000Z',
  }));

  const uploads: GalleryWallpaperItem[] = (wallpaper.uploads ?? []).map((u) => ({
    ...u,
    favorite: u.favorite || favorites.has(u.id),
  }));

  // Migrate legacy single custom upload gracefully without dropping it.
  if (
    wallpaper.customDataUrl &&
    !uploads.some((u) => u.id === 'custom' || u.src === wallpaper.customDataUrl)
  ) {
    uploads.unshift({
      id: 'custom',
      title: wallpaper.customFileName || 'Uploaded image',
      src: wallpaper.customDataUrl,
      type: 'upload',
      favorite: favorites.has('custom'),
      attribution: 'User-uploaded image (stored locally only)',
      license: 'User-provided permission',
      addedAt: new Date().toISOString(),
    });
  }

  return [...builtins, ...uploads];
}

export interface ResolvedWallpaper {
  id: string;
  isGradient: boolean;
  src?: string;
  gradient: string;
  overlayOpacity: number;
}

export function resolveWallpaperForSurface(
  wallpaper: WallpaperState,
  surface: 'dashboard' | 'rose',
  rotationTick = 0,
): ResolvedWallpaper {
  const fallback = WALLPAPER_OPTIONS[0];
  const overlayOpacity =
    surface === 'rose'
      ? (wallpaper.roseOverlayOpacity ?? 0.52)
      : wallpaper.overlayOpacity;

  const allItems = getAllGalleryItems(wallpaper);
  const favorites = allItems.filter((item) => item.favorite);

  let targetId =
    surface === 'rose'
      ? (wallpaper.roseWallpaperId ?? 'star-sky')
      : (wallpaper.dashboardWallpaperId ?? wallpaper.selectedId ?? 'default');

  if (wallpaper.rotateFavorites && favorites.length > 0) {
    targetId = favorites[Math.abs(rotationTick) % favorites.length].id;
  }

  const builtin = WALLPAPER_OPTIONS.find((w) => w.id === targetId);
  if (builtin) {
    return {
      id: builtin.id,
      isGradient: builtin.type === 'gradient' || !builtin.src,
      src: builtin.src,
      gradient: builtin.gradient,
      overlayOpacity,
    };
  }

  const uploaded = allItems.find((item) => item.id === targetId && item.type === 'upload' && item.src);
  if (uploaded) {
    return {
      id: uploaded.id,
      isGradient: false,
      src: uploaded.src,
      gradient: fallback.gradient,
      overlayOpacity,
    };
  }

  return {
    id: fallback.id,
    isGradient: true,
    gradient: fallback.gradient,
    overlayOpacity,
  };
}
