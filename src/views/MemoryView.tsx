import { useState } from 'react';
import { Brain, Edit3, MessageSquare, Plus, Shield, Trash2 } from 'lucide-react';
import type { MemoryCategory, MemoryItem } from '../types/models';
import type { AppController } from '../hooks/useAppState';
import {
  isPotentiallySensitiveMemory,
  MEMORY_CATEGORY_LABELS,
} from '../domain/memory';
import { Modal } from '../components/Modal';

interface MemoryViewProps {
  app: AppController;
}

const ALL_CATEGORIES = Object.keys(MEMORY_CATEGORY_LABELS) as MemoryCategory[];

export function MemoryView({ app }: MemoryViewProps) {
  const { state } = app;
  const { memories, conversation } = state;

  const [category, setCategory] = useState<MemoryCategory>('goal');
  const [content, setContent] = useState('');
  const [editing, setEditing] = useState<MemoryItem | null>(null);
  const [pendingSensitive, setPendingSensitive] = useState<{
    category: MemoryCategory;
    content: string;
  } | null>(null);
  const [confirmClearMemories, setConfirmClearMemories] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = content.trim();
    if (!clean) return;

    if (editing) {
      app.editMemory(editing.id, {
        category,
        content: clean,
        sensitive: isPotentiallySensitiveMemory(clean, category),
      });
      setEditing(null);
      setContent('');
      return;
    }

    if (isPotentiallySensitiveMemory(clean, category)) {
      setPendingSensitive({ category, content: clean });
      return;
    }

    app.saveMemory({ category, content: clean, source: 'manual', sensitiveOverride: false });
    setContent('');
  };

  return (
    <div className="stack-lg">
      <header className="page-header-row">
        <div className="stack-xs">
          <h1>Personal Memory & History</h1>
          <p className="page-subtitle">
            Durable user-controlled memories stay separate from conversation history. Review, edit,
            delete, or disable them anytime.
          </p>
        </div>
        <span className="pill pill-accent">
          <Brain size={14} aria-hidden="true" />
          <span>{memories.enabled ? `${memories.items.length} saved` : 'Memory paused'}</span>
        </span>
      </header>

      <div className="card-info stack-xs">
        <div className="row">
          <Shield size={18} aria-hidden="true" />
          <h3>How memory privacy works</h3>
        </div>
        <p>
          Daily Path never claims to know details you have not explicitly shared and saved. When you
          ask a question, only the smallest relevant subset of memories is retrieved. Private
          journals, camera data, and skin/health notes are kept separate and never sent to remote AI
          providers unless you explicitly opt in under Settings → AI Setup.
        </p>
      </div>

      {/* Global toggle & independent clear controls */}
      <section className="card stack-md" aria-label="Memory controls">
        <label className="checkbox-row">
          <input
            type="checkbox"
            checked={memories.enabled}
            onChange={(e) => app.setMemoriesEnabled(e.target.checked)}
          />
          <span>
            Enable personal memory (when off, saved memories are not read or added during
            conversations)
          </span>
        </label>

        <div className="row-wrap">
          <button
            type="button"
            className="btn btn-sm"
            disabled={conversation.length === 0}
            onClick={app.clearConversationHistory}
          >
            <MessageSquare size={15} aria-hidden="true" />
            <span>Clear conversation history ({conversation.length})</span>
          </button>

          <button
            type="button"
            className="btn btn-caution btn-sm"
            disabled={memories.items.length === 0}
            onClick={() => setConfirmClearMemories(true)}
          >
            <Trash2 size={15} aria-hidden="true" />
            <span>Delete all memories ({memories.items.length})</span>
          </button>
        </div>
        <p className="field-hint">
          Clearing conversation history never deletes durable memories — and deleting memories never
          erases your quests, completions, or journals.
        </p>
      </section>

      {/* Add / Edit Memory */}
      <section className="card stack-md" aria-labelledby="add-memory-heading">
        <h2 id="add-memory-heading">{editing ? 'Edit saved memory' : 'Add a memory you choose to share'}</h2>
        <form className="stack-md" onSubmit={handleSubmit}>
          <div className="grid-2">
            <div className="field">
              <label htmlFor="mem-cat">Category</label>
              <select
                id="mem-cat"
                className="select"
                value={category}
                onChange={(e) => setCategory(e.target.value as MemoryCategory)}
              >
                {ALL_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {MEMORY_CATEGORY_LABELS[cat]}
                  </option>
                ))}
              </select>
            </div>
            <div className="field">
              <label htmlFor="mem-content">Detail to remember</label>
              <input
                id="mem-content"
                type="text"
                className="input"
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="e.g., I prefer studying in the afternoon with short breaks"
                maxLength={400}
              />
            </div>
          </div>
          <div className="row-wrap">
            <button type="submit" className="btn btn-primary btn-sm" disabled={!content.trim()}>
              <Plus size={15} aria-hidden="true" />
              <span>{editing ? 'Save memory changes' : 'Save memory'}</span>
            </button>
            {editing ? (
              <button
                type="button"
                className="btn btn-sm"
                onClick={() => {
                  setEditing(null);
                  setContent('');
                }}
              >
                Cancel edit
              </button>
            ) : null}
          </div>
        </form>
      </section>

      {/* List of saved memories */}
      <section className="stack-sm" aria-labelledby="saved-memories-heading">
        <h2 id="saved-memories-heading">Saved durable memories ({memories.items.length})</h2>
        {memories.items.length === 0 ? (
          <div className="empty-state">
            <p>
              No memories saved yet. Add goals, food restrictions, study subjects, schedules, or
              optional spiritual preferences only when you want them remembered.
            </p>
          </div>
        ) : (
          <ul className="stack-xs" style={{ listStyle: 'none', padding: 0 }}>
            {memories.items.map((item) => (
              <li key={item.id} className="card row-between" style={{ alignItems: 'flex-start' }}>
                <div className="stack-xs" style={{ flex: 1, minWidth: 200 }}>
                  <div className="row-wrap">
                    <span className="pill pill-accent">{MEMORY_CATEGORY_LABELS[item.category]}</span>
                    {item.sensitive ? <span className="pill pill-warm">Personal / sensitive</span> : null}
                    <span className="pill">{item.source === 'manual' ? 'Manual' : 'Confirmed in chat'}</span>
                  </div>
                  <p style={{ color: 'var(--text)' }}>{item.content}</p>
                </div>
                <div className="row-wrap">
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={() => {
                      setEditing(item);
                      setCategory(item.category);
                      setContent(item.content);
                    }}
                  >
                    <Edit3 size={14} aria-hidden="true" />
                    <span>Edit</span>
                  </button>
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={() => app.removeMemory(item.id)}
                  >
                    <Trash2 size={14} aria-hidden="true" />
                    <span>Delete</span>
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Ask before saving sensitive personal details */}
      <Modal
        open={Boolean(pendingSensitive)}
        title="Confirm saving personal detail"
        description="This entry appears to include a personal, spiritual, or potentially sensitive detail."
        onClose={() => setPendingSensitive(null)}
        footer={
          <>
            <button type="button" className="btn" onClick={() => setPendingSensitive(null)}>
              Do not save
            </button>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => {
                if (pendingSensitive) {
                  app.saveMemory({
                    category: pendingSensitive.category,
                    content: pendingSensitive.content,
                    source: 'manual',
                    sensitiveOverride: true,
                  });
                  setPendingSensitive(null);
                  setContent('');
                }
              }}
            >
              Save privately on this device
            </button>
          </>
        }
      >
        <p>
          Saving <strong>“{pendingSensitive?.content}”</strong> stores it only in local browser
          storage on this device. You can delete it anytime.
        </p>
      </Modal>

      {/* Confirm delete all memories */}
      <Modal
        open={confirmClearMemories}
        title="Delete all saved memories?"
        description="This clears only your durable Memory list. Quests, journals, and conversation history stay untouched."
        onClose={() => setConfirmClearMemories(false)}
        footer={
          <>
            <button type="button" className="btn" onClick={() => setConfirmClearMemories(false)}>
              Keep memories
            </button>
            <button
              type="button"
              className="btn btn-caution"
              onClick={() => {
                app.clearAllMemories();
                setConfirmClearMemories(false);
              }}
            >
              Delete all memories
            </button>
          </>
        }
      >
        <p className="muted">You can always add new memories later.</p>
      </Modal>
    </div>
  );
}
