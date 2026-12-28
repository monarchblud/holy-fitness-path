import { useMemo, useState } from 'react';
import { Wifi, WifiOff } from 'lucide-react';
import {
  CURATED_RESOURCES,
  RESOURCE_TOPIC_LABELS,
  type ResourceTopic,
} from '../domain/resources';
import { ResourceCard } from '../components/ResourceCard';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

export function ResourcesView() {
  const isOnline = useOnlineStatus();
  const [topic, setTopic] = useState<'all' | ResourceTopic>('all');

  const visible = useMemo(
    () =>
      topic === 'all'
        ? CURATED_RESOURCES
        : CURATED_RESOURCES.filter((item) => item.topic === topic),
    [topic],
  );

  return (
    <div className="stack-lg">
      <header className="page-header-row">
        <div className="stack-xs">
          <h1>Trusted Resources</h1>
          <p className="page-subtitle">
            Reputable general education links from the American Academy of Dermatology,
            HealthyChildren.org, and the NHS. Core guidance stays saved offline.
          </p>
        </div>
        <span className={`pill ${isOnline ? 'pill-accent' : 'pill-warm'}`}>
          {isOnline ? <Wifi size={14} aria-hidden="true" /> : <WifiOff size={14} aria-hidden="true" />}
          <span>{isOnline ? 'Online' : 'Offline — showing saved guidance'}</span>
        </span>
      </header>

      <div className="card-info">
        <p>
          External sites open only when you click <strong>Open trusted resource</strong>. No camera
          images, health notes, journal entries, or personal details are ever shared. Online
          information cannot confirm a personal diagnosis.
        </p>
      </div>

      <div className="row-wrap" role="group" aria-label="Resource topic filters">
        {(['all', 'skin', 'nutrition', 'movement', 'reflection'] as const).map((key) => (
          <button
            key={key}
            type="button"
            className={`chip-btn ${topic === key ? 'active' : ''}`}
            aria-pressed={topic === key}
            onClick={() => setTopic(key)}
          >
            {key === 'all' ? 'All topics' : RESOURCE_TOPIC_LABELS[key]}
          </button>
        ))}
      </div>

      <div className="grid-2">
        {visible.map((resource) => (
          <ResourceCard key={resource.id} resource={resource} isOnline={isOnline} />
        ))}
      </div>
    </div>
  );
}
