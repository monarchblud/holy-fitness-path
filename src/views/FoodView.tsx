import { useMemo, useState } from 'react';
import { Leaf, Plus, X } from 'lucide-react';
import type { DairyPreference } from '../types/models';
import type { AppController } from '../hooks/useAppState';
import {
  COMMON_EXCLUSION_CHIPS,
  filterMealIdeas,
  MEAL_IDEAS,
  NUTRIENT_EDUCATION,
  NUTRIENT_LABELS,
} from '../domain/food';
import { CURATED_RESOURCES } from '../domain/resources';
import { ResourceCard } from '../components/ResourceCard';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

interface FoodViewProps {
  app: AppController;
}

export function FoodView({ app }: FoodViewProps) {
  const { state } = app;
  const isOnline = useOnlineStatus();
  const [customExclusion, setCustomExclusion] = useState('');
  const [mealTimeFilter, setMealTimeFilter] = useState<string>('all');

  const dairyPreference = state.preferences.dairyPreference;
  const exclusions = state.preferences.allergiesAndDislikes;

  const toggleExclusion = (term: string) => {
    const clean = term.trim().toLowerCase();
    if (!clean) return;
    const exists = exclusions.some((item) => item.toLowerCase() === clean);
    const next = exists
      ? exclusions.filter((item) => item.toLowerCase() !== clean)
      : [...exclusions, clean];
    app.updatePreferences({ allergiesAndDislikes: next });
  };

  const handleAddCustomExclusion = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = customExclusion.trim().toLowerCase();
    if (!clean) return;
    if (!exclusions.some((item) => item.toLowerCase() === clean)) {
      app.updatePreferences({ allergiesAndDislikes: [...exclusions, clean] });
    }
    setCustomExclusion('');
  };

  const filteredMeals = useMemo(() => {
    const base = filterMealIdeas(MEAL_IDEAS, { dairyPreference, exclusions });
    if (mealTimeFilter === 'all') return base;
    return base.filter((m) => m.mealTime === mealTimeFilter);
  }, [dairyPreference, exclusions, mealTimeFilter]);

  const foodResources = useMemo(
    () => CURATED_RESOURCES.filter((r) => r.topic === 'nutrition'),
    [],
  );

  return (
    <div className="stack-lg">
      <header className="page-header">
        <div className="row-wrap">
          <h1>Vegetarian Food Ideas</h1>
          <span className="pill pill-accent">
            <Leaf size={14} aria-hidden="true" />
            <span>
              Always egg-free, meat-free & fish-free
              {dairyPreference === 'plant-based' ? ' • Dairy-free' : ''}
            </span>
          </span>
        </div>
        <p className="page-subtitle">
          Regular, satisfying meals and gentle nutrition basics — never calorie budgets, weight
          targets, fasting schedules, supplement doses, or meal scoring.
        </p>
      </header>

      {/* Filters */}
      <section className="card stack-md" aria-labelledby="food-prefs-heading">
        <h2 id="food-prefs-heading">Food preferences & exclusions</h2>

        <fieldset style={{ border: 0, padding: 0, margin: 0 }} className="stack-xs">
          <legend className="field-label">Dairy preference</legend>
          <div className="row-wrap">
            {(['dairy-welcome', 'plant-based'] as DairyPreference[]).map((opt) => (
              <button
                key={opt}
                type="button"
                className={`chip-btn ${dairyPreference === opt ? 'active' : ''}`}
                aria-pressed={dairyPreference === opt}
                onClick={() => app.updatePreferences({ dairyPreference: opt })}
              >
                {opt === 'dairy-welcome'
                  ? 'Dairy welcome (egg-free vegetarian)'
                  : 'Fully plant-based (dairy-free)'}
              </button>
            ))}
          </div>
        </fieldset>

        <div className="stack-xs">
          <span className="field-label">Exclude allergies or dislikes</span>
          <div className="row-wrap">
            {COMMON_EXCLUSION_CHIPS.map((chip) => {
              const active = exclusions.some((x) => x.toLowerCase() === chip.toLowerCase());
              return (
                <button
                  key={chip}
                  type="button"
                  className={`chip-btn ${active ? 'active' : ''}`}
                  aria-pressed={active}
                  onClick={() => toggleExclusion(chip)}
                >
                  {chip}
                </button>
              );
            })}
          </div>
        </div>

        <form className="row-wrap" onSubmit={handleAddCustomExclusion}>
          <label htmlFor="custom-food-excl" className="sr-only">
            Add custom allergy or dislike to exclude
          </label>
          <input
            id="custom-food-excl"
            type="text"
            className="input"
            style={{ maxWidth: 280 }}
            value={customExclusion}
            onChange={(e) => setCustomExclusion(e.target.value)}
            placeholder="Add other allergy or dislike..."
          />
          <button type="submit" className="btn btn-sm">
            <Plus size={15} aria-hidden="true" />
            <span>Exclude</span>
          </button>
        </form>

        {exclusions.length > 0 ? (
          <div className="row-wrap" aria-label="Active exclusions">
            <span className="muted">Excluding:</span>
            {exclusions.map((term) => (
              <button
                key={term}
                type="button"
                className="pill"
                style={{ cursor: 'pointer' }}
                onClick={() => toggleExclusion(term)}
                aria-label={`Stop excluding ${term}`}
              >
                <span>{term}</span>
                <X size={13} aria-hidden="true" />
              </button>
            ))}
          </div>
        ) : null}
      </section>

      {/* Meal Ideas */}
      <section className="stack-md" aria-labelledby="meal-ideas-heading">
        <div className="row-between">
          <h2 id="meal-ideas-heading">Flexible meal ideas ({filteredMeals.length})</h2>
          <div className="row-wrap" role="group" aria-label="Filter by meal time">
            {['all', 'breakfast', 'lunch', 'dinner', 'snack'].map((slot) => (
              <button
                key={slot}
                type="button"
                className={`chip-btn ${mealTimeFilter === slot ? 'active' : ''}`}
                aria-pressed={mealTimeFilter === slot}
                onClick={() => setMealTimeFilter(slot)}
              >
                {slot === 'all' ? 'All meals' : slot[0].toUpperCase() + slot.slice(1)}
              </button>
            ))}
          </div>
        </div>

        {filteredMeals.length === 0 ? (
          <div className="empty-state">
            <p>
              No starter ideas match every exclusion right now. You can remove an optional filter
              above or pair familiar staples that feel comfortable to you.
            </p>
          </div>
        ) : (
          <div className="grid-2">
            {filteredMeals.map((meal) => (
              <article key={meal.id} className="card stack-sm">
                <div className="row-wrap">
                  <span className="pill">{meal.mealTime}</span>
                  {meal.usedPlantBasedSwap ? (
                    <span className="pill pill-accent">Dairy-free version</span>
                  ) : null}
                  {meal.nutrients.map((n) => (
                    <span key={n} className="pill pill-info">
                      {NUTRIENT_LABELS[n]}
                    </span>
                  ))}
                </div>
                <h3>{meal.title}</h3>
                <p>{meal.description}</p>
                <p className="field-hint">
                  <strong>Ingredients:</strong> {meal.ingredients.join(', ')}
                </p>
                <p className="field-hint">{meal.prepNote}</p>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* General nutrient education */}
      <section className="stack-md" aria-labelledby="nutrient-guide-heading">
        <div className="stack-xs">
          <h2 id="nutrient-guide-heading">Key nutrients to keep in mind</h2>
          <p className="muted">
            Individual needs vary — especially while studying and growing. A qualified clinician or
            registered dietitian can give personalized guidance. No food logging is required here.
          </p>
        </div>

        <div className="grid-2">
          {NUTRIENT_EDUCATION.map((item) => {
            const sources =
              dairyPreference === 'plant-based'
                ? item.everydaySourcesPlantBased
                : item.everydaySourcesDairyWelcome;
            return (
              <article key={item.id} className="card stack-xs">
                <h3>{item.title}</h3>
                <p>{item.whyItMatters}</p>
                <p className="field-hint">
                  <strong>Everyday sources:</strong> {sources.join(', ')}.
                </p>
                <p className="field-hint">{item.gentleTip}</p>
              </article>
            );
          })}
        </div>
      </section>

      <section className="stack-sm">
        <h2>Trusted vegetarian nutrition resources</h2>
        <div className="grid-2">
          {foodResources.map((r) => (
            <ResourceCard key={r.id} resource={r} isOnline={isOnline} />
          ))}
        </div>
      </section>
    </div>
  );
}
