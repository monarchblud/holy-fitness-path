import { useMemo, useState } from 'react';
import {
  Check,
  Image as ImageIcon,
  RotateCw,
  Star,
  Trash2,
  Upload,
} from 'lucide-react';
import type { WallpaperFit } from '../types/models';
import type { AppController } from '../hooks/useAppState';
import {
  getAllGalleryItems,
  MAX_CUSTOM_WALLPAPER_BYTES,
  MAX_GALLERY_UPLOADS,
} from '../domain/wallpapers';

interface GalleryViewProps {
  app: AppController;
  onOpenRose: () => void;
}

export function GalleryView({ app, onOpenRose }: GalleryViewProps) {
  const { wallpaper } = app.state;
  const items = useMemo(() => getAllGalleryItems(wallpaper), [wallpaper]);
  const uploadCount = items.filter((i) => i.type === 'upload').length;
  const favoriteCount = items.filter((i) => i.favorite).length;

  const [titleDraft, setTitleDraft] = useState('');
  const [characterDraft, setCharacterDraft] = useState('');
  const [seriesDraft, setSeriesDraft] = useState('');
  const [uploadError, setUploadError] = useState('');

  const dashId = wallpaper.dashboardWallpaperId ?? wallpaper.selectedId ?? 'default';
  const roseId = wallpaper.roseWallpaperId ?? 'star-sky';

  const handleUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    setUploadError('');
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    if (!/^image\/(jpeg|png|webp|gif)$/i.test(file.type)) {
      setUploadError('Unsupported image format. Please choose a JPG, PNG, WebP, or GIF image.');
      return;
    }
    if (file.size > MAX_CUSTOM_WALLPAPER_BYTES) {
      setUploadError(
        `This file is ${(file.size / 1_000_000).toFixed(1)} MB — larger than the 2.5 MB local storage limit. Resize or compress it first.`,
      );
      return;
    }
    if (uploadCount >= MAX_GALLERY_UPLOADS) {
      setUploadError(
        `Gallery upload limit reached (${MAX_GALLERY_UPLOADS} images). Remove an older upload before adding another.`,
      );
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => {
      setUploadError('Could not read that image file. Please try another file.');
    };
    reader.onload = () => {
      if (typeof reader.result !== 'string') return;
      const cleanName = titleDraft.trim() || file.name.replace(/\.[^.]+$/, '').slice(0, 60);
      app.addGalleryUpload({
        title: cleanName,
        characterName: characterDraft.trim().slice(0, 60) || undefined,
        seriesLabel: seriesDraft.trim().slice(0, 80) || undefined,
        src: reader.result,
        favorite: true,
        attribution: 'User-uploaded image (stored locally in this browser only)',
        license: 'User-provided permission',
      });
      setTitleDraft('');
      setCharacterDraft('');
      setSeriesDraft('');
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="stack-lg">
      <header className="page-header-row">
        <div className="stack-xs">
          <h1>Character Wallpaper Gallery</h1>
          <p className="page-subtitle">
            Original fantasy scenes are included by default. Add your own images you have permission
            to use, set separate Dashboard and Rose backgrounds, favorite scenes, or rotate favorites.
          </p>
        </div>
        <button type="button" className="btn btn-primary btn-sm" onClick={onOpenRose}>
          Preview Rose screen
        </button>
      </header>

      {/* Surface controls */}
      <section className="card stack-md" aria-labelledby="gallery-controls-heading">
        <div className="row-between">
          <div className="row">
            <ImageIcon size={18} aria-hidden="true" style={{ color: 'var(--accent-text)' }} />
            <h2 id="gallery-controls-heading">Display & rotation controls</h2>
          </div>
          <label className="checkbox-row" style={{ minHeight: 34, padding: 0 }}>
            <input
              type="checkbox"
              checked={wallpaper.enabled}
              onChange={(e) => app.updateWallpaper({ enabled: e.target.checked })}
            />
            <span>Show backgrounds</span>
          </label>
        </div>

        <div className="grid-3">
          <div className="field">
            <label htmlFor="gal-fit">Image fit</label>
            <select
              id="gal-fit"
              className="select"
              value={wallpaper.fit}
              onChange={(e) => app.updateWallpaper({ fit: e.target.value as WallpaperFit })}
            >
              <option value="cover">Fill viewport (cover)</option>
              <option value="contain">Show full artwork (contain)</option>
            </select>
          </div>
          <div className="field">
            <label htmlFor="gal-dash-scrim">
              Dashboard overlay darkness ({Math.round(wallpaper.overlayOpacity * 100)}%)
            </label>
            <input
              id="gal-dash-scrim"
              type="range"
              min={0.25}
              max={0.85}
              step={0.05}
              value={wallpaper.overlayOpacity}
              onChange={(e) => app.updateWallpaper({ overlayOpacity: Number(e.target.value) })}
            />
          </div>
          <div className="field">
            <label htmlFor="gal-rose-scrim">
              Rose screen overlay ({Math.round((wallpaper.roseOverlayOpacity ?? 0.52) * 100)}%)
            </label>
            <input
              id="gal-rose-scrim"
              type="range"
              min={0.2}
              max={0.85}
              step={0.05}
              value={wallpaper.roseOverlayOpacity ?? 0.52}
              onChange={(e) => app.updateWallpaper({ roseOverlayOpacity: Number(e.target.value) })}
            />
          </div>
        </div>

        <div className="row-wrap" style={{ justifyContent: 'space-between' }}>
          <label className="checkbox-row" style={{ minHeight: 36, padding: 0 }}>
            <input
              type="checkbox"
              checked={Boolean(wallpaper.rotateFavorites)}
              onChange={(e) => app.updateWallpaper({ rotateFavorites: e.target.checked })}
            />
            <span>
              <RotateCw size={14} aria-hidden="true" style={{ verticalAlign: '-2px', marginRight: 4 }} />
              Rotate favorites ({favoriteCount} favorited)
            </span>
          </label>
          {wallpaper.rotateFavorites ? (
            <div className="row" style={{ gap: '0.45rem' }}>
              <label htmlFor="gal-rot-sec" className="field-hint">Interval:</label>
              <select
                id="gal-rot-sec"
                className="select"
                style={{ width: 'auto', minHeight: 38 }}
                value={wallpaper.rotationIntervalSeconds ?? 45}
                onChange={(e) =>
                  app.updateWallpaper({ rotationIntervalSeconds: Number(e.target.value) })
                }
              >
                <option value={15}>15 seconds</option>
                <option value={30}>30 seconds</option>
                <option value={45}>45 seconds</option>
                <option value={90}>90 seconds</option>
              </select>
            </div>
          ) : null}
        </div>
      </section>

      {/* Upload personal artwork */}
      <section className="card stack-md" aria-labelledby="gallery-upload-heading">
        <div className="row-between">
          <h2 id="gallery-upload-heading">Add your own wallpaper or character art</h2>
          <span className="pill">
            {uploadCount} / {MAX_GALLERY_UPLOADS} uploads
          </span>
        </div>
        <p className="field-hint">
          Stored only in your browser on this device. No copyrighted comic panels are bundled or
          scraped — only upload images you have permission to use (JPG, PNG, WebP, GIF, max 2.5 MB).
        </p>

        <div className="grid-3">
          <div className="field">
            <label htmlFor="up-title">Title (optional)</label>
            <input
              id="up-title"
              type="text"
              className="input"
              value={titleDraft}
              onChange={(e) => setTitleDraft(e.target.value)}
              placeholder="e.g., Night Citadel"
              maxLength={60}
            />
          </div>
          <div className="field">
            <label htmlFor="up-char">Character name (optional)</label>
            <input
              id="up-char"
              type="text"
              className="input"
              value={characterDraft}
              onChange={(e) => setCharacterDraft(e.target.value)}
              placeholder="e.g., Original OC / favorite hero"
              maxLength={60}
            />
          </div>
          <div className="field">
            <label htmlFor="up-series">Series label (optional)</label>
            <input
              id="up-series"
              type="text"
              className="input"
              value={seriesDraft}
              onChange={(e) => setSeriesDraft(e.target.value)}
              placeholder="e.g., Solo Leveling, Eleceed…"
              maxLength={80}
            />
          </div>
        </div>

        <div className="row-wrap">
          <label className="btn btn-primary btn-sm" style={{ cursor: 'pointer' }}>
            <Upload size={15} aria-hidden="true" />
            <span>Choose image to upload</span>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif"
              className="sr-only"
              onChange={handleUpload}
            />
          </label>
          {uploadError ? (
            <span className="field-hint" role="alert" style={{ color: 'var(--caution-ink)' }}>
              {uploadError}
            </span>
          ) : null}
        </div>
      </section>

      {/* Gallery Grid */}
      <section className="stack-sm" aria-labelledby="gallery-grid-heading">
        <h2 id="gallery-grid-heading">Your gallery ({items.length})</h2>
        <div className="grid-auto">
          {items.map((item) => {
            const isDash = dashId === item.id;
            const isRose = roseId === item.id;
            return (
              <article
                key={item.id}
                className="card stack-sm"
                style={{
                  borderColor: isDash || isRose ? 'var(--accent)' : undefined,
                  borderWidth: isDash || isRose ? 2 : 1,
                }}
              >
                <div
                  style={{
                    width: '100%',
                    height: 126,
                    borderRadius: 'var(--radius-sm)',
                    backgroundImage: item.src
                      ? `url("${item.src}")`
                      : 'radial-gradient(circle at 20% 20%, rgba(132,110,255,0.45), transparent 55%), linear-gradient(155deg, #0b1024 0%, #162238 60%, #122830 100%)',
                    backgroundSize: 'cover',
                    backgroundPosition: 'center',
                    border: '1px solid var(--border)',
                    position: 'relative',
                  }}
                >
                  <button
                    type="button"
                    className="btn btn-sm"
                    aria-label={item.favorite ? `Unfavorite ${item.title}` : `Favorite ${item.title}`}
                    aria-pressed={item.favorite}
                    onClick={() => app.toggleWallpaperFavorite(item.id)}
                    style={{
                      position: 'absolute',
                      top: 8,
                      right: 8,
                      minHeight: 32,
                      padding: '0 0.5rem',
                      background: 'rgba(10,14,28,0.78)',
                      borderColor: item.favorite ? 'var(--gold)' : 'var(--border)',
                      color: item.favorite ? 'var(--gold)' : '#f0f1f8',
                    }}
                  >
                    <Star size={14} fill={item.favorite ? 'currentColor' : 'none'} aria-hidden="true" />
                  </button>
                </div>

                <div className="stack-xs">
                  <strong style={{ fontSize: '0.96rem' }}>{item.title}</strong>
                  {item.characterName || item.seriesLabel ? (
                    <div className="row-wrap" style={{ gap: '0.3rem' }}>
                      {item.characterName ? <span className="pill">{item.characterName}</span> : null}
                      {item.seriesLabel ? <span className="pill pill-info">{item.seriesLabel}</span> : null}
                    </div>
                  ) : item.subtitle ? (
                    <p className="field-hint">{item.subtitle}</p>
                  ) : null}
                  <span className="field-hint" style={{ fontSize: '0.73rem' }}>
                    {item.attribution}
                  </span>
                </div>

                <div className="row-wrap" style={{ gap: '0.4rem', marginTop: 'auto' }}>
                  <button
                    type="button"
                    className={`btn btn-sm ${isDash ? 'btn-primary' : ''}`}
                    aria-pressed={isDash}
                    onClick={() =>
                      app.updateWallpaper({
                        dashboardWallpaperId: item.id,
                        selectedId: item.id,
                        enabled: true,
                      })
                    }
                  >
                    {isDash ? <Check size={14} aria-hidden="true" /> : null}
                    <span>{isDash ? 'Dashboard' : 'Set Dashboard'}</span>
                  </button>
                  <button
                    type="button"
                    className={`btn btn-sm ${isRose ? 'btn-soft' : ''}`}
                    aria-pressed={isRose}
                    onClick={() =>
                      app.updateWallpaper({ roseWallpaperId: item.id, enabled: true })
                    }
                  >
                    {isRose ? <Check size={14} aria-hidden="true" /> : null}
                    <span>{isRose ? 'Rose BG' : 'Set Rose'}</span>
                  </button>
                  {item.type === 'upload' ? (
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      aria-label={`Remove ${item.title}`}
                      onClick={() => app.removeGalleryUpload(item.id)}
                    >
                      <Trash2 size={14} aria-hidden="true" />
                    </button>
                  ) : null}
                </div>
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
}
