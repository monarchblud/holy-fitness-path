import { BookOpen, CheckCircle2, ExternalLink, Info, WifiOff } from 'lucide-react';
import type { CuratedResource } from '../domain/resources';

interface ResourceCardProps {
  resource: CuratedResource;
  isOnline: boolean;
}

export function ResourceCard({ resource, isOnline }: ResourceCardProps) {
  return (
    <article className="card stack-sm">
      <div className="row-between">
        <span className="pill pill-info">
          <BookOpen size={14} aria-hidden="true" />
          <span>{resource.organization}</span>
        </span>
        <span className="pill">
          <CheckCircle2 size={14} aria-hidden="true" />
          <span>
            {resource.verificationStatus === 'verified' ? 'Checked' : 'Unverified'}{' '}
            {resource.dateChecked}
          </span>
        </span>
      </div>

      <div className="stack-xs">
        <h3>{resource.title}</h3>
        <p>{resource.savedOfflineSummary}</p>
      </div>

      <ul>
        {resource.keyTakeaways.map((point) => (
          <li key={point} className="muted">
            {point}
          </li>
        ))}
      </ul>

      <div className="stack-xs">
        <div className="row-wrap">
          <a
            href={resource.url}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-soft btn-sm btn-wrap"
            aria-label={`Open trusted resource: ${resource.title} (opens external site in a new tab)`}
          >
            <ExternalLink size={15} aria-hidden="true" />
            <span>Open trusted resource (external site)</span>
          </a>
        </div>
        <p className="field-hint row" style={{ gap: '0.35rem', alignItems: 'flex-start' }}>
          {!isOnline ? (
            <>
              <WifiOff size={14} aria-hidden="true" style={{ marginTop: 3, flexShrink: 0 }} />
              <span>
                You appear offline. The saved guidance above stays available; the external page can
                be opened once connected.
              </span>
            </>
          ) : (
            <>
              <Info size={14} aria-hidden="true" style={{ marginTop: 3, flexShrink: 0 }} />
              <span>
                Opens {new URL(resource.url).hostname} in a new tab. No personal notes, journal
                entries, or photos are sent. General information cannot confirm a diagnosis.
              </span>
            </>
          )}
        </p>
      </div>
    </article>
  );
}
