import { useEffect, useMemo, useState } from 'react';
import type { ThemeId, WallpaperState } from '../types/models';
import { isLightThemeId } from '../domain/themes';
import { getAllGalleryItems, resolveWallpaperForSurface } from '../domain/wallpapers';

interface WallpaperLayerProps {
  wallpaper: WallpaperState;
  theme: ThemeId;
  surface?: 'dashboard' | 'rose';
  position?: 'fixed' | 'absolute';
}

/**
 * Renders the selected dashboard or Rose background (plus optional favorites rotation)
 * with an adjustable legibility scrim so text contrast always remains crisp.
 */
export function WallpaperLayer({
  wallpaper,
  theme,
  surface = 'dashboard',
  position = 'fixed',
}: WallpaperLayerProps) {
  const isLightTheme = isLightThemeId(theme);
  const [rotationTick, setRotationTick] = useState(0);

  const favoritesCount = useMemo(
    () => getAllGalleryItems(wallpaper).filter((i) => i.favorite).length,
    [wallpaper],
  );

  useEffect(() => {
    if (!wallpaper.rotateFavorites || !wallpaper.enabled || favoritesCount < 2) return undefined;
    const ms = Math.max(15, wallpaper.rotationIntervalSeconds ?? 45) * 1000;
    const id = window.setInterval(() => setRotationTick((t) => t + 1), ms);
    return () => window.clearInterval(id);
  }, [wallpaper.rotateFavorites, wallpaper.enabled, wallpaper.rotationIntervalSeconds, favoritesCount]);

  const resolved = useMemo(
    () => resolveWallpaperForSurface(wallpaper, surface, rotationTick),
    [wallpaper, surface, rotationTick],
  );

  const bgStyle = useMemo<React.CSSProperties>(() => {
    if (!wallpaper.enabled) {
      return { background: 'var(--bg)', position };
    }
    if (!resolved.isGradient && resolved.src) {
      return {
        position,
        backgroundColor: 'var(--bg)',
        backgroundImage: `url("${resolved.src}")`,
        backgroundSize: wallpaper.fit,
        backgroundPosition: 'center',
        backgroundRepeat: 'no-repeat',
      };
    }
    if (isLightTheme && surface === 'dashboard') {
      return {
        position,
        background:
          theme === 'linen'
            ? 'radial-gradient(circle at 12% 10%, rgba(196, 162, 92, 0.14), transparent 45%), var(--bg)'
            : 'radial-gradient(circle at 14% 12%, rgba(47, 99, 80, 0.1), transparent 48%), var(--bg)',
      };
    }
    return { position, background: resolved.gradient };
  }, [wallpaper.enabled, wallpaper.fit, resolved, isLightTheme, surface, theme, position]);

  const scrimColor = isLightTheme && surface === 'dashboard'
    ? `rgba(246, 246, 240, ${Math.max(0.45, resolved.overlayOpacity)})`
    : `rgba(8, 11, 24, ${resolved.id === 'default' && surface === 'dashboard' ? 0.16 : resolved.overlayOpacity})`;

  return (
    <>
      <div className="dp-wallpaper-layer" style={bgStyle} aria-hidden="true" />
      <div
        className="dp-wallpaper-scrim"
        style={{ background: scrimColor, position }}
        aria-hidden="true"
      />
    </>
  );
}
