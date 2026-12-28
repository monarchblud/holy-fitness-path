import { useMemo, useState } from 'react';
import { Camera, Edit3, Lock, Shield, Trash2 } from 'lucide-react';
import type { SkinCheckIn, SkinFeelingTag, SkinReactionTag } from '../types/models';
import type { AppController } from '../hooks/useAppState';
import { toLocalDateKey } from '../domain/dates';
import { CURATED_RESOURCES } from '../domain/resources';
import {
  ALL_SKIN_REACTIONS,
  ALL_SKIN_TAGS,
  buildSkinAssistantEducation,
  SKIN_REACTION_LABELS,
  SKIN_TAG_EDUCATION,
  SKIN_TAG_LABELS,
} from '../domain/wellnessRecommendations';
import { OptionalCameraMirror } from '../components/OptionalCameraMirror';
import { ResourceCard } from '../components/ResourceCard';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

interface SkinViewProps {
  app: AppController;
  embedded?: boolean;
  onOpenMirrorTab?: () => void;
}

export function SkinView({ app, embedded = false, onOpenMirrorTab }: SkinViewProps) {
  const { state } = app;
  const isOnline = useOnlineStatus();
  const todayKey = toLocalDateKey();

  // Check-in form (works identically without camera)
  const [editingId, setEditingId] = useState<string | undefined>(undefined);
  const [selectedTags, setSelectedTags] = useState<SkinFeelingTag[]>([]);
  const [routineDone, setRoutineDone] = useState('');
  const [currentProducts, setCurrentProducts] = useState('');
  const [selectedReactions, setSelectedReactions] = useState<SkinReactionTag[]>([]);
  const [reactionNote, setReactionNote] = useState('');
  const [note, setNote] = useState('');

  const toggleTag = (tag: SkinFeelingTag) => {
    setSelectedTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag],
    );
  };

  const toggleReaction = (rx: SkinReactionTag) => {
    setSelectedReactions((prev) => {
      if (rx === 'none-noticed') {
        return prev.includes('none-noticed') ? [] : ['none-noticed'];
      }
      const withoutNone = prev.filter((x) => x !== 'none-noticed');
      return withoutNone.includes(rx)
        ? withoutNone.filter((x) => x !== rx)
        : [...withoutNone, rx];
    });
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (
      selectedTags.length === 0 &&
      !routineDone.trim() &&
      !currentProducts.trim() &&
      selectedReactions.length === 0 &&
      !reactionNote.trim() &&
      !note.trim()
    ) {
      return;
    }
    app.saveSkinCheckIn(
      {
        dateKey: todayKey,
        tags: selectedTags,
        routineDone: routineDone.trim() || undefined,
        currentProducts: currentProducts.trim() || undefined,
        productReactions: selectedReactions.length > 0 ? selectedReactions : undefined,
        reactionNote: reactionNote.trim() || undefined,
        note: note.trim() || undefined,
      },
      editingId,
    );
    setEditingId(undefined);
    setSelectedTags([]);
    setRoutineDone('');
    setCurrentProducts('');
    setSelectedReactions([]);
    setReactionNote('');
    setNote('');
  };

  const startEdit = (item: SkinCheckIn) => {
    setEditingId(item.id);
    setSelectedTags(item.tags);
    setRoutineDone(item.routineDone ?? '');
    setCurrentProducts(item.currentProducts ?? '');
    setSelectedReactions(item.productReactions ?? []);
    setReactionNote(item.reactionNote ?? '');
    setNote(item.note ?? '');
  };

  const skinResources = useMemo(
    () => CURATED_RESOURCES.filter((r) => r.topic === 'skin'),
    [],
  );

  // Show calm, general education tailored to currently selected tags (or latest saved check-in)
  const activeEducationTags = useMemo(() => {
    if (selectedTags.length > 0) return selectedTags;
    return state.skin[0]?.tags ?? [];
  }, [selectedTags, state.skin]);

  const activeProducts = currentProducts.trim() || state.skin[0]?.currentProducts || '';
  const activeReactions = useMemo(() => {
    if (selectedReactions.length > 0) return selectedReactions;
    return state.skin[0]?.productReactions ?? [];
  }, [selectedReactions, state.skin]);

  const assistantPlan = useMemo(
    () =>
      buildSkinAssistantEducation({
        tags: activeEducationTags,
        currentProducts: activeProducts,
        reactions: activeReactions,
      }),
    [activeEducationTags, activeProducts, activeReactions],
  );

  return (
    <div className="stack-lg">
      {!embedded ? (
        <header className="page-header">
          <h1>Skin Care & Private Check-In</h1>
          <p className="page-subtitle">
            A gentle, appearance-neutral space focused on skin comfort. Never scores looks, never
            awards XP for appearance, and never diagnoses from images.
          </p>
        </header>
      ) : null}

      <div className="card-info stack-xs">
        <div className="row">
          <Shield size={18} aria-hidden="true" />
          <h3>Normal skin & honest limits</h3>
        </div>
        <p>
          Natural pores, texture variation, freckles, redness after weather or movement, and
          expression lines are completely normal. A photo or mirror cannot reliably diagnose a skin
          condition, score symmetry, or justify facial exercises to reshape your face.{' '}
          <strong>A camera is never required here.</strong> Daily Path is{' '}
          <strong>not a medical device</strong>.
        </p>
      </div>

      {/* Private text check-in */}
      <section className="card stack-md" aria-labelledby="skin-checkin-heading">
        <div className="row-between" style={{ gap: '0.5rem', flexWrap: 'wrap' }}>
          <div className="stack-xs">
            <h2 id="skin-checkin-heading">
              {editingId ? 'Edit private check-in' : 'Optional private check-in'}
            </h2>
            <p className="muted">
              Log only what you choose to notice — stored solely on this device. Works completely
              without a camera. No before-and-after comparisons.
            </p>
          </div>
          {embedded && onOpenMirrorTab ? (
            <button type="button" className="btn btn-sm" onClick={onOpenMirrorTab}>
              <Camera size={15} aria-hidden="true" />
              <span>Optional live mirror</span>
            </button>
          ) : null}
        </div>

        <form className="stack-md" onSubmit={handleSave}>
          <fieldset style={{ border: 0, padding: 0, margin: 0 }} className="stack-xs">
            <legend className="field-label">How does your skin feel today? (optional)</legend>
            <div className="row-wrap">
              {ALL_SKIN_TAGS.map((tag) => (
                <button
                  key={tag}
                  type="button"
                  className={`chip-btn ${selectedTags.includes(tag) ? 'active' : ''}`}
                  aria-pressed={selectedTags.includes(tag)}
                  onClick={() => toggleTag(tag)}
                >
                  {SKIN_TAG_LABELS[tag]}
                </button>
              ))}
            </div>
          </fieldset>

          <fieldset style={{ border: 0, padding: 0, margin: 0 }} className="stack-xs">
            <legend className="field-label">Have you noticed any reactions to products? (optional)</legend>
            <div className="row-wrap">
              {ALL_SKIN_REACTIONS.map((rx) => (
                <button
                  key={rx}
                  type="button"
                  className={`chip-btn ${selectedReactions.includes(rx) ? 'active' : ''}`}
                  aria-pressed={selectedReactions.includes(rx)}
                  onClick={() => toggleReaction(rx)}
                >
                  {SKIN_REACTION_LABELS[rx]}
                </button>
              ))}
            </div>
          </fieldset>

          <div className="grid-2">
            <div className="field">
              <label htmlFor="skin-products">Current products you use (optional)</label>
              <input
                id="skin-products"
                type="text"
                className="input"
                value={currentProducts}
                onChange={(e) => setCurrentProducts(e.target.value)}
                placeholder="e.g., Gentle gel cleanser, plain moisturizer, SPF 30"
                maxLength={240}
              />
            </div>
            <div className="field">
              <label htmlFor="skin-reaction-note">Product reaction note (optional)</label>
              <input
                id="skin-reaction-note"
                type="text"
                className="input"
                value={reactionNote}
                onChange={(e) => setReactionNote(e.target.value)}
                placeholder="e.g., Stung slightly after trying a scented face wash"
                maxLength={240}
              />
            </div>
          </div>

          {(activeEducationTags.length > 0 || activeReactions.length > 0 || activeProducts) ? (
            <div className="card-subtle stack-sm" aria-live="polite">
              <div className="stack-xs">
                <strong style={{ fontSize: '0.94rem' }}>
                  General ingredient education & gentle care options (not a diagnosis)
                </strong>
                <p className="field-hint">
                  Based on your selected comfort tags, current products, and reactions — deliberately
                  excludes anti-aging treatments, skin bleaching, and appearance scoring.
                </p>
              </div>

              {activeEducationTags.length > 0 ? (
                <ul className="stack-xs" style={{ listStyle: 'none', padding: 0 }}>
                  {activeEducationTags.map((tag) => {
                    const info = SKIN_TAG_EDUCATION[tag];
                    if (!info) return null;
                    return (
                      <li key={tag} className="stack-xs">
                        <p style={{ fontSize: '0.88rem' }}>
                          <strong>{info.title}:</strong> {info.generalGuidance}
                        </p>
                        <p className="field-hint" style={{ fontSize: '0.8rem' }}>
                          <strong>When to ask a professional:</strong> {info.whenToSeekAdvice}
                        </p>
                      </li>
                    );
                  })}
                </ul>
              ) : null}

              <div className="grid-2">
                {assistantPlan.ingredients.map((ing) => (
                  <div key={ing.id} className="card stack-xs" style={{ padding: '0.75rem' }}>
                    <div className="row-between" style={{ gap: '0.35rem', flexWrap: 'wrap' }}>
                      <strong style={{ fontSize: '0.86rem' }}>{ing.name}</strong>
                      <span className="pill" style={{ fontSize: '0.7rem' }}>{ing.matchedFor}</span>
                    </div>
                    <p style={{ fontSize: '0.82rem' }}>{ing.purpose}</p>
                    <p className="field-hint" style={{ fontSize: '0.76rem' }}>{ing.caution}</p>
                  </div>
                ))}
              </div>

              <div className="stack-xs">
                <strong style={{ fontSize: '0.84rem' }}>Gentle care options</strong>
                <ul style={{ margin: 0, paddingLeft: '1.2rem', display: 'grid', gap: '0.2rem' }}>
                  {assistantPlan.gentleCareSteps.map((step) => (
                    <li key={step} className="muted" style={{ fontSize: '0.82rem' }}>
                      {step}
                    </li>
                  ))}
                </ul>
              </div>

              <div className={assistantPlan.hasProductReaction ? 'card-caution' : 'card-info'}>
                <p style={{ fontSize: '0.84rem' }}>
                  <strong>Dermatologist or pharmacist guidance:</strong>{' '}
                  {assistantPlan.professionalGuidance}
                </p>
              </div>
            </div>
          ) : null}

          <div className="field">
            <label htmlFor="skin-routine">Gentle basics done today (optional)</label>
            <input
              id="skin-routine"
              type="text"
              className="input"
              value={routineDone}
              onChange={(e) => setRoutineDone(e.target.value)}
              placeholder="e.g., Gentle cleanser, moisturizer, sunscreen"
              maxLength={180}
            />
          </div>

          <div className="field">
            <label htmlFor="skin-note">Private note (optional)</label>
            <textarea
              id="skin-note"
              className="textarea"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="e.g., Felt a bit dry after cold wind"
              maxLength={400}
            />
          </div>

          <div className="row-wrap">
            <button type="submit" className="btn btn-primary btn-sm">
              {editingId ? 'Update check-in' : 'Save check-in'}
            </button>
            {editingId ? (
            <button
              type="button"
              className="btn btn-sm"
              onClick={() => {
                setEditingId(undefined);
                setSelectedTags([]);
                setRoutineDone('');
                setCurrentProducts('');
                setSelectedReactions([]);
                setReactionNote('');
                setNote('');
              }}
            >
              Cancel edit
            </button>
            ) : null}
          </div>
        </form>

        {state.skin.length > 0 ? (
          <div className="stack-xs">
            <h3>Your saved check-ins ({state.skin.length})</h3>
            <ul className="stack-xs" style={{ listStyle: 'none', padding: 0 }}>
              {state.skin.map((item) => (
                <li key={item.id} className="card-subtle stack-xs">
                  <div className="row-between">
                    <div className="row-wrap">
                      <strong>{item.dateKey}</strong>
                      {item.tags.map((t) => (
                        <span key={t} className="pill">
                          {SKIN_TAG_LABELS[t] ?? t}
                        </span>
                      ))}
                    </div>
                    <div className="row-wrap">
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        onClick={() => startEdit(item)}
                      >
                        <Edit3 size={14} aria-hidden="true" />
                        <span>Edit</span>
                      </button>
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        onClick={() => app.deleteSkinCheckIn(item.id)}
                      >
                        <Trash2 size={14} aria-hidden="true" />
                        <span>Delete</span>
                      </button>
                    </div>
                  </div>
                  {item.routineDone ? <p className="muted">Basics: {item.routineDone}</p> : null}
                  {item.currentProducts ? (
                    <p className="muted">Products: {item.currentProducts}</p>
                  ) : null}
                  {item.productReactions?.length ? (
                    <div className="row-wrap" style={{ gap: '0.3rem' }}>
                      {item.productReactions.map((rx) => (
                        <span key={rx} className="pill">
                          Reaction: {SKIN_REACTION_LABELS[rx] ?? rx}
                        </span>
                      ))}
                    </div>
                  ) : null}
                  {item.reactionNote ? <p className="field-hint">{item.reactionNote}</p> : null}
                  {item.note ? <p>{item.note}</p> : null}
                </li>
              ))}
            </ul>
          </div>
        ) : null}
      </section>

      {/* Optional live mirror (standalone Skin Care route; in WellnessView it has its own tab) */}
      {!embedded ? <OptionalCameraMirror app={app} /> : null}

      {/* General gentle care basics */}
      <section className="card stack-md" aria-labelledby="skin-basics-heading">
        <h2 id="skin-basics-heading">Gentle everyday care basics</h2>
        <div className="grid-3">
          <div className="card-subtle stack-xs">
            <h3>Gentle cleansing</h3>
            <p className="muted">
              Wash gently with lukewarm water and a mild, fragrance-free cleanser using fingertips —
              up to twice daily and after sweating. Skip harsh scrubs and stripping astringents.
            </p>
          </div>
          <div className="card-subtle stack-xs">
            <h3>Simple moisturizing</h3>
            <p className="muted">
              Comfortable skin still benefits from moisturizer. A lightweight, non-comedogenic
              moisturizer helps support the skin barrier without complex ten-step routines.
            </p>
          </div>
          <div className="card-subtle stack-xs">
            <h3>Sun protection</h3>
            <p className="muted">
              Broad-spectrum SPF 30+ sunscreen, shade, and hats help protect everyday skin comfort
              outdoors.
            </p>
          </div>
        </div>
        <div className="card-warm">
          <p>
            <strong>When to talk with a clinician:</strong> Consider seeing a pediatrician, GP, or
            dermatologist for persistent, painful, deep, or scarring acne, spreading rashes, or
            discomfort — or if skin worries are causing distress. Please avoid squeezing spots,
            skin bleaching products, harsh scrubs, or expecting pores to disappear.
          </p>
        </div>
        <div className="card-subtle row" style={{ alignItems: 'flex-start', gap: '0.5rem' }}>
          <Lock size={16} aria-hidden="true" style={{ marginTop: 2, flexShrink: 0 }} />
          <p className="field-hint">
            <strong>What is stored:</strong> Only the text tags, routine basics, and notes you save
            are stored in this browser’s unencrypted <code>localStorage</code> (<code>daily-path:v1:skin</code>).
            Camera images are <strong>never</strong> captured, saved, or sent to AI. No web app is
            guaranteed impossible to hack.
          </p>
        </div>
      </section>

      <section className="stack-sm">
        <h2>Trusted skin care resources</h2>
        <div className="grid-2">
          {skinResources.map((r) => (
            <ResourceCard key={r.id} resource={r} isOnline={isOnline} />
          ))}
        </div>
      </section>
    </div>
  );
}
