import { useState } from 'react';
import { CloudSun, ExternalLink, Maximize2, Minimize2, Search, X } from 'lucide-react';
import type { HolographicPanelData } from '../types/models';

interface HolographicSearchPanelProps {
  panel: HolographicPanelData;
  onClose: () => void;
}

/**
 * Floating holographic panel rendered beside Rose's orb for live search results,
 * weather reports (with observation time + attribution), or device date/time.
 * Never fabricates links or embeds blocked third-party pages.
 */
export function HolographicSearchPanel({ panel, onClose }: HolographicSearchPanelProps) {
  const [expanded, setExpanded] = useState(false);

  const primaryUrl = panel.results[0]?.url || panel.sourceUrl;

  return (
    <aside
      className={`rose-holo-panel ${expanded ? 'expanded' : ''}`}
      aria-label={panel.title}
    >
      <div className="rose-holo-header">
        <div className="row" style={{ gap: '0.45rem', minWidth: 0 }}>
          {panel.kind === 'weather' ? (
            <CloudSun size={18} aria-hidden="true" style={{ color: 'var(--accent-text)', flexShrink: 0 }} />
          ) : (
            <Search size={18} aria-hidden="true" style={{ color: 'var(--accent-text)', flexShrink: 0 }} />
          )}
          <div style={{ minWidth: 0 }}>
            <h3 style={{ fontSize: '0.96rem' }}>{panel.title}</h3>
            {panel.query ? (
              <span className="field-hint" style={{ display: 'block' }}>
                Query: “{panel.query}”
              </span>
            ) : null}
          </div>
        </div>

        <div className="row" style={{ gap: '0.25rem', flexShrink: 0 }}>
          {primaryUrl ? (
            <a
              href={primaryUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-ghost btn-sm"
              style={{ minHeight: 32, padding: '0 0.45rem' }}
              title="Open original source in browser"
              aria-label="Open original source in browser"
            >
              <ExternalLink size={15} aria-hidden="true" />
            </a>
          ) : null}
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            style={{ minHeight: 32, padding: '0 0.45rem' }}
            onClick={() => setExpanded((e) => !e)}
            aria-label={expanded ? 'Collapse results panel' : 'Expand results panel'}
            title={expanded ? 'Collapse' : 'Expand'}
          >
            {expanded ? <Minimize2 size={15} aria-hidden="true" /> : <Maximize2 size={15} aria-hidden="true" />}
          </button>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            style={{ minHeight: 32, padding: '0 0.45rem' }}
            onClick={onClose}
            aria-label="Close holographic panel"
            title="Close"
          >
            <X size={15} aria-hidden="true" />
          </button>
        </div>
      </div>

      <div className="rose-holo-body stack-sm">
        <p style={{ color: 'var(--text)', lineHeight: 1.55, fontSize: '0.92rem' }}>
          {panel.summary}
        </p>

        {panel.observationTime ? (
          <div className="row-wrap">
            <span className="pill">Observed: {panel.observationTime}</span>
            {panel.timezone ? <span className="pill">{panel.timezone}</span> : null}
          </div>
        ) : null}

        {panel.results.length > 0 ? (
          <ul className="stack-xs" style={{ listStyle: 'none', padding: 0 }}>
            {panel.results.map((item) => (
              <li key={item.url} className="rose-holo-result">
                <div className="row-between" style={{ gap: '0.5rem', alignItems: 'flex-start' }}>
                  <a
                    href={item.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{ fontWeight: 600, fontSize: '0.88rem', lineHeight: 1.35 }}
                  >
                    {item.title}
                  </a>
                  <ExternalLink size={13} aria-hidden="true" style={{ flexShrink: 0, marginTop: 3 }} />
                </div>
                {item.summary ? (
                  <p className="field-hint" style={{ color: 'var(--text-secondary)' }}>
                    {item.summary}
                  </p>
                ) : null}
                <div className="row-wrap" style={{ gap: '0.35rem' }}>
                  {item.date ? <span className="field-hint">Published: {item.date}</span> : null}
                  <a
                    href={item.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="field-hint"
                  >
                    Open original
                  </a>
                </div>
              </li>
            ))}
          </ul>
        ) : panel.kind === 'search' ? (
          <p className="field-hint">
            No web source links were returned for this query — verify important details directly in a browser.
          </p>
        ) : null}

        <div className="row-wrap" style={{ borderTop: '1px solid var(--border)', paddingTop: '0.5rem' }}>
          {panel.sourceName ? (
            <span className="field-hint">Source: {panel.sourceName}</span>
          ) : null}
          {panel.modelUsed ? (
            <span className="field-hint">Model: {panel.modelUsed}</span>
          ) : null}
          <span className="field-hint">
            Updated {new Date(panel.fetchedAt).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}
          </span>
        </div>

        {panel.note ? <p className="field-hint">{panel.note}</p> : null}
      </div>
    </aside>
  );
}
