import { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, KeyRound, Loader2, RefreshCw, ShieldCheck, Trash2, XCircle } from 'lucide-react';
import {
  clearPersonalAiSessionKey,
  getPersonalAiKeyHint,
  setPersonalAiSessionKey,
} from '../services/personalAiSessionKey';

interface ServerConfigStatus {
  ok: boolean;
  keyConfigured: boolean;
  keyHint: string | null;
  keySource: 'env' | 'file' | 'none';
  liveModel?: string;
  chatModel?: string;
  chatFallbackChain?: string[];
  piperAvailable?: boolean;
  soxAvailable?: boolean;
  piperVoice?: string;
}

interface TestAiReport {
  checkedAt: string;
  keyConfigured: boolean;
  keyHint: string | null;
  chat: { ok: boolean; model: string | null; latencyMs: number; detail: string };
  liveToken: { ok: boolean; model: string; latencyMs: number; detail: string };
  search: { ok: boolean; source: string; latencyMs: number; detail: string };
  piper: { ok: boolean; soxAvailable: boolean; voice: string; detail: string };
}

interface AiServerPanelProps {
  compact?: boolean;
  onStatusChange?: (status: ServerConfigStatus) => void;
}

export function AiServerPanel({ compact = false, onStatusChange }: AiServerPanelProps) {
  const [status, setStatus] = useState<ServerConfigStatus | null>(null);
  const [offline, setOffline] = useState(false);
  const [loadingStatus, setLoadingStatus] = useState(false);

  const [testing, setTesting] = useState(false);
  const [testReport, setTestReport] = useState<TestAiReport | null>(null);

  const [keyEditorOpen, setKeyEditorOpen] = useState(false);
  const [apiKeyDraft, setApiKeyDraft] = useState('');
  const [personalKeyDraft, setPersonalKeyDraft] = useState('');
  const [personalKeyHint, setPersonalKeyHint] = useState<string | null>(() => getPersonalAiKeyHint());
  const [savingKey, setSavingKey] = useState(false);
  const [feedback, setFeedback] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  const isLocalHost =
    typeof window !== 'undefined' &&
    /^(localhost|127\.0\.0\.1|\[\:\:1\])$/i.test(window.location.hostname);

  const fetchStatus = useCallback(async () => {
    // On public static hosting (e.g. Cloudflare Pages), skip localhost /api/* probes cleanly
    // so visitors never see 404/JSON console errors and Local Rule Mode works out of the box.
    if (!isLocalHost) {
      setOffline(true);
      setStatus(null);
      return;
    }
    setLoadingStatus(true);
    try {
      const res = await fetch('/api/config/status', { signal: AbortSignal.timeout(4000) });
      const ct = res.headers.get('content-type') || '';
      if (!res.ok || !ct.includes('application/json')) {
        // Fallback to /api/health if older server instance
        const hRes = await fetch('/api/health', { signal: AbortSignal.timeout(4000) });
        const hCt = hRes.headers.get('content-type') || '';
        if (!hRes.ok || !hCt.includes('application/json')) throw new Error('Server offline');
        const hData = (await hRes.json()) as ServerConfigStatus;
        setStatus(hData);
        setOffline(false);
        onStatusChange?.(hData);
        return;
      }
      const data = (await res.json()) as ServerConfigStatus;
      setStatus(data);
      setOffline(false);
      onStatusChange?.(data);
    } catch {
      setOffline(true);
      setStatus(null);
    } finally {
      setLoadingStatus(false);
    }
  }, [isLocalHost, onStatusChange]);

  useEffect(() => {
    void fetchStatus();
  }, [fetchStatus]);

  const handleTestAi = async () => {
    setTesting(true);
    setFeedback(null);
    try {
      const res = await fetch('/api/test-ai', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: '{}',
        signal: AbortSignal.timeout(25_000),
      });
      if (!res.ok) {
        throw new Error(`Test endpoint returned HTTP ${res.status}`);
      }
      const report = (await res.json()) as TestAiReport;
      setTestReport(report);
      setOffline(false);
      if (report.chat.ok) {
        setFeedback({
          kind: 'ok',
          text: `Live AI test passed — ${report.chat.model} responded in ${report.chat.latencyMs} ms.`,
        });
      } else if (!report.keyConfigured) {
        setFeedback({
          kind: 'err',
          text: 'No server API key is configured yet. Add one below to enable live Gemini AI.',
        });
        setKeyEditorOpen(true);
      } else {
        setFeedback({
          kind: 'err',
          text: `Live chat check needs attention: ${report.chat.detail}`,
        });
      }
    } catch (err) {
      setFeedback({
        kind: 'err',
        text: `Could not reach the local Rose/AI server (${err instanceof Error ? err.message : 'offline'}).`,
      });
    } finally {
      setTesting(false);
    }
  };

  const handleSaveKey = async () => {
    const clean = apiKeyDraft.trim();
    if (clean.length < 20) {
      setFeedback({
        kind: 'err',
        text: 'Please paste a valid Gemini API key (at least 20 characters, no spaces).',
      });
      return;
    }
    setSavingKey(true);
    setFeedback(null);
    try {
      const res = await fetch('/api/config/key', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ apiKey: clean }),
        signal: AbortSignal.timeout(6000),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        error?: string;
        message?: string;
        keyHint?: string | null;
      };
      if (!res.ok || !data.ok) {
        setFeedback({ kind: 'err', text: data.error || `Failed with HTTP ${res.status}` });
        return;
      }
      setApiKeyDraft('');
      setKeyEditorOpen(false);
      setFeedback({
        kind: 'ok',
        text: `${data.message || 'API key saved.'} Active key: ${data.keyHint ?? 'configured'}.`,
      });
      await fetchStatus();
    } catch (err) {
      setFeedback({
        kind: 'err',
        text: `Could not save key to local server: ${err instanceof Error ? err.message : 'offline'}`,
      });
    } finally {
      setSavingKey(false);
    }
  };

  const handleClearKey = async () => {
    setSavingKey(true);
    setFeedback(null);
    try {
      const res = await fetch('/api/config/key', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ clear: true }),
      });
      const data = (await res.json()) as { ok?: boolean; message?: string; error?: string };
      if (!res.ok || !data.ok) {
        setFeedback({ kind: 'err', text: data.error || 'Could not remove key.' });
        return;
      }
      setFeedback({ kind: 'ok', text: data.message || 'Saved API key removed.' });
      setTestReport(null);
      await fetchStatus();
    } catch {
      setFeedback({ kind: 'err', text: 'Could not reach the local server to remove the key.' });
    } finally {
      setSavingKey(false);
    }
  };

  return (
    <div className={compact ? 'card-subtle stack-xs' : 'card-subtle stack-sm'}>
      <div className="row-between" style={{ gap: '0.4rem', flexWrap: 'wrap' }}>
        <div className="row" style={{ gap: '0.4rem' }}>
          <ShieldCheck size={16} aria-hidden="true" style={{ color: 'var(--accent-text)' }} />
          <strong style={{ fontSize: compact ? '0.88rem' : '0.95rem' }}>
            Live AI status & local server key
          </strong>
        </div>
        <div className="row-wrap" style={{ gap: '0.35rem' }}>
          {!isLocalHost ? (
            <span className="pill pill-accent">Public web mode (no server needed)</span>
          ) : offline ? (
            <span className="pill">Local backend offline</span>
          ) : status?.keyConfigured ? (
            <span className="pill pill-accent">
              Key active ({status.keyHint ?? 'configured'})
            </span>
          ) : (
            <span className="pill">No server key yet</span>
          )}
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            aria-label="Refresh AI server status"
            onClick={() => void fetchStatus()}
            disabled={loadingStatus}
          >
            <RefreshCw size={13} aria-hidden="true" />
          </button>
        </div>
      </div>

      {status && !offline ? (
        <p className="field-hint" style={{ fontSize: '0.8rem' }}>
          Chat chain: <code>{(status.chatFallbackChain ?? [status.chatModel]).filter(Boolean).join(' → ')}</code>{' '}
          • Live: <code>{status.liveModel || 'gemini-4-live'}</code> • Piper TTS:{' '}
          <strong>{status.piperAvailable ? 'ready' : 'browser fallback'}</strong>
        </p>
      ) : !isLocalHost ? (
        <div className="stack-xs">
          <p className="field-hint" style={{ fontSize: '0.8rem' }}>
            <strong>Who pays for Rose?</strong> Nobody on the default <strong>Local Rule Mode</strong> —
            built-in commands, progress summaries, tutorials, backup help, Open-Meteo weather, and
            browser speech run with <strong>zero API key and zero server</strong>.
          </p>
          <p className="field-hint" style={{ fontSize: '0.78rem' }}>
            Optional individual AI: if <strong>you</strong> want open-ended Gemini AI in this tab,
            enter <strong>your own</strong> Gemini API key below. Requests go straight from your
            browser to Google and count only toward <strong>your</strong> Google AI Studio account
            (free tier limits apply; paid billing only if you enable it yourself). Daily Path’s
            creator never sees, pays for, or receives your key.
          </p>
          <div className="row-wrap" style={{ gap: '0.4rem' }}>
            {personalKeyHint ? (
              <span className="pill pill-accent">Your session key active ({personalKeyHint})</span>
            ) : (
              <span className="pill">No personal key set (free local mode)</span>
            )}
          </div>
          <div className="row-wrap" style={{ gap: '0.4rem' }}>
            <input
              type="password"
              className="input"
              aria-label="Optional personal Gemini API key (session only)"
              autoComplete="off"
              spellCheck={false}
              value={personalKeyDraft}
              onChange={(e) => setPersonalKeyDraft(e.target.value)}
              placeholder="Optional: paste YOUR Gemini API key (this tab only)…"
              style={{ flex: 1, minWidth: 200 }}
            />
            <button
              type="button"
              className="btn btn-primary btn-sm"
              disabled={!personalKeyDraft.trim() || personalKeyDraft.trim().length < 20}
              onClick={() => {
                setPersonalAiSessionKey(personalKeyDraft.trim());
                setPersonalKeyHint(getPersonalAiKeyHint());
                setPersonalKeyDraft('');
                setFeedback({
                  kind: 'ok',
                  text: 'Your personal key is active for this browser tab only (cleared when the tab closes; never saved to localStorage or backups).',
                });
              }}
            >
              Use for this tab
            </button>
            {personalKeyHint ? (
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => {
                  clearPersonalAiSessionKey();
                  setPersonalKeyHint(null);
                  setFeedback({
                    kind: 'ok',
                    text: 'Cleared your session key. Rose stays usable in free Local Rule Mode.',
                  });
                }}
              >
                Clear key
              </button>
            ) : null}
          </div>
        </div>
      ) : offline ? (
        <p className="field-hint" style={{ fontSize: '0.8rem' }}>
          Start <code>node server/token-server.mjs</code> to test live Gemini AI, update the
          server-side key, or use local Piper voice synthesis.
        </p>
      ) : null}

      {isLocalHost ? (
        <div className="row-wrap" style={{ gap: '0.4rem' }}>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() => void handleTestAi()}
            disabled={testing || offline}
          >
            {testing ? (
              <Loader2 size={14} aria-hidden="true" className="spin" />
            ) : (
              <ShieldCheck size={14} aria-hidden="true" />
            )}
            <span>{testing ? 'Testing AI…' : 'Test AI connection'}</span>
          </button>
          <button
            type="button"
            className="btn btn-sm"
            onClick={() => {
              setKeyEditorOpen((v) => !v);
              setFeedback(null);
            }}
            disabled={offline}
          >
            <KeyRound size={14} aria-hidden="true" />
            <span>{status?.keyConfigured ? 'Replace / manage API key' : 'Add Gemini API key'}</span>
          </button>
        </div>
      ) : null}

      {keyEditorOpen && !offline ? (
        <div className="card-info stack-xs">
          <label htmlFor={compact ? 'rose-srv-key' : 'settings-srv-key'} style={{ fontSize: '0.84rem', fontWeight: 600 }}>
            Save Gemini API key to local server (.env.server)
          </label>
          <p className="field-hint" style={{ fontSize: '0.78rem', color: 'var(--info-ink)' }}>
            Sent strictly to localhost (`127.0.0.1:8787`), saved in gitignored <code>chmod 600 .env.server</code>,
            and activated immediately without restart. <strong>Never</strong> stored in browser{' '}
            <code>localStorage</code> or JSON backups.
          </p>
          <div className="row-wrap" style={{ gap: '0.4rem' }}>
            <input
              id={compact ? 'rose-srv-key' : 'settings-srv-key'}
              type="password"
              className="input"
              autoComplete="off"
              spellCheck={false}
              value={apiKeyDraft}
              onChange={(e) => setApiKeyDraft(e.target.value)}
              placeholder="Paste new GEMINI_API_KEY…"
              style={{ flex: 1, minWidth: 200 }}
            />
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => void handleSaveKey()}
              disabled={savingKey || !apiKeyDraft.trim()}
            >
              {savingKey ? 'Saving…' : 'Save & activate'}
            </button>
            {status?.keyConfigured ? (
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => void handleClearKey()}
                disabled={savingKey}
              >
                <Trash2 size={14} aria-hidden="true" />
                <span>Remove key</span>
              </button>
            ) : null}
          </div>
        </div>
      ) : null}

      {feedback ? (
        <p
          className="field-hint"
          role={feedback.kind === 'err' ? 'alert' : 'status'}
          style={{
            color: feedback.kind === 'err' ? 'var(--caution-ink)' : 'var(--accent-text)',
            fontSize: '0.82rem',
          }}
        >
          {feedback.text}
        </p>
      ) : null}

      {testReport ? (
        <div className={compact ? 'stack-xs' : 'grid-2'} style={{ gap: '0.45rem' }}>
          {(
            [
              {
                label: 'Gemini Chat',
                ok: testReport.chat.ok,
                meta: testReport.chat.model ? `${testReport.chat.model} • ${testReport.chat.latencyMs}ms` : `${testReport.chat.latencyMs}ms`,
                detail: testReport.chat.detail,
              },
              {
                label: 'Gemini Live Token',
                ok: testReport.liveToken.ok,
                meta: `${testReport.liveToken.model} • ${testReport.liveToken.latencyMs}ms`,
                detail: testReport.liveToken.detail,
              },
              {
                label: 'Web Search',
                ok: testReport.search.ok,
                meta: `${testReport.search.source || 'offline'} • ${testReport.search.latencyMs}ms`,
                detail: testReport.search.detail,
              },
              {
                label: 'Local Piper TTS',
                ok: testReport.piper.ok,
                meta: testReport.piper.voice,
                detail: testReport.piper.detail,
              },
            ] as const
          ).map((row) => (
            <div key={row.label} className="card-subtle stack-xs" style={{ padding: '0.55rem 0.7rem' }}>
              <div className="row-between" style={{ gap: '0.3rem' }}>
                <div className="row" style={{ gap: '0.3rem', fontSize: '0.84rem' }}>
                  {row.ok ? (
                    <CheckCircle2 size={14} aria-hidden="true" style={{ color: 'var(--accent-text)' }} />
                  ) : (
                    <XCircle size={14} aria-hidden="true" style={{ color: 'var(--caution-ink)' }} />
                  )}
                  <strong>{row.label}</strong>
                </div>
                <span className="field-hint" style={{ fontSize: '0.72rem' }}>{row.meta}</span>
              </div>
              <p className="field-hint" style={{ fontSize: '0.76rem' }}>{row.detail}</p>
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
}
