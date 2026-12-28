import { Trash2 } from 'lucide-react';
import type { MovementSessionLog } from '../types/models';
import { computeMovementInsights } from '../domain/movementRoutines';

interface MovementInsightsPanelProps {
  logs: MovementSessionLog[];
  todayKey: string;
  onDeleteLog: (logId: string) => void;
}

const EFFORT_LABELS: Record<string, string> = {
  easy: 'Easy',
  comfortable: 'Comfortable',
  challenging: 'Challenging',
  'stopped-early': 'Stopped early',
};

export function MovementInsightsPanel({
  logs,
  todayKey,
  onDeleteLog,
}: MovementInsightsPanelProps) {
  const insights = computeMovementInsights(logs, todayKey);
  const maxDayTotal = Math.max(
    1,
    ...insights.last7Days.map((d) => d.practiceCount + d.restCount),
  );
  const maxCategoryCount = Math.max(1, ...insights.categoryBalance.map((c) => c.count));

  return (
    <div className="stack-md">
      <div className="card-info">
        <p style={{ fontSize: '0.88rem' }}>
          <strong>Supportive progress view:</strong> Counts both calm movement and intentional rest
          days positively. There are zero missed-day penalties or streaks that punish taking a break.
        </p>
      </div>

      {/* KPI summary cards */}
      <div className="grid-3">
        <div className="card stack-xs">
          <span className="field-hint">Sessions (last 7 days)</span>
          <strong style={{ fontSize: '1.6rem' }}>{insights.sessionsThisWeek}</strong>
          <span className="field-hint">~{insights.minutesThisWeek} gentle minutes logged</span>
        </div>
        <div className="card stack-xs">
          <span className="field-hint">Rest days honored (7 days)</span>
          <strong style={{ fontSize: '1.6rem' }}>{insights.restDaysThisWeek}</strong>
          <span className="field-hint">Recovery supports steady learning</span>
        </div>
        <div className="card stack-xs">
          <span className="field-hint">Comfortable sessions</span>
          <strong style={{ fontSize: '1.6rem' }}>
            {insights.totalLogs > 0 ? `${insights.comfortableRatePct}%` : '—'}
          </strong>
          <span className="field-hint">{insights.totalLogs} total logs saved on device</span>
        </div>
      </div>

      {/* 7-day SVG bar chart */}
      <section className="card stack-sm" aria-labelledby="move-chart-heading">
        <div className="row-between">
          <h2 id="move-chart-heading">Last 7 days (practice & rest)</h2>
          <div className="row-wrap" style={{ gap: '0.5rem', fontSize: '0.78rem' }}>
            <span className="pill pill-accent">Practice</span>
            <span className="pill">Rest</span>
          </div>
        </div>

        <svg
          viewBox="0 0 350 120"
          role="img"
          aria-label="Bar chart showing practice sessions and rest days over the past 7 days"
          style={{ width: '100%', maxHeight: 150, display: 'block' }}
        >
          {insights.last7Days.map((day, idx) => {
            const x = 10 + idx * 48;
            const total = day.practiceCount + day.restCount;
            const pHeight = Math.round((day.practiceCount / maxDayTotal) * 72);
            const rHeight = Math.round((day.restCount / maxDayTotal) * 72);
            const baseY = 92;
            return (
              <g key={day.dateKey}>
                <rect
                  x={x}
                  y={baseY - 72}
                  width={34}
                  height={72}
                  rx={6}
                  fill="rgba(255,255,255,0.05)"
                />
                {rHeight > 0 ? (
                  <rect
                    x={x}
                    y={baseY - rHeight}
                    width={34}
                    height={rHeight}
                    rx={5}
                    fill="#9fa8da"
                    opacity={0.75}
                  />
                ) : null}
                {pHeight > 0 ? (
                  <rect
                    x={x}
                    y={baseY - rHeight - pHeight}
                    width={34}
                    height={pHeight}
                    rx={5}
                    fill="#4ecdc4"
                  />
                ) : null}
                {total > 0 ? (
                  <text
                    x={x + 17}
                    y={Math.max(13, baseY - rHeight - pHeight - 4)}
                    textAnchor="middle"
                    fontSize={10}
                    fill="currentColor"
                    opacity={0.9}
                  >
                    {total}
                  </text>
                ) : null}
                <text
                  x={x + 17}
                  y={110}
                  textAnchor="middle"
                  fontSize={10}
                  fill="currentColor"
                  opacity={0.75}
                >
                  {day.label}
                </text>
              </g>
            );
          })}
        </svg>
      </section>

      {/* Category balance */}
      <section className="card stack-sm" aria-labelledby="move-balance-heading">
        <h2 id="move-balance-heading">Category balance</h2>
        <div className="stack-xs">
          {insights.categoryBalance.map((item) => (
            <div key={item.category} style={{ display: 'grid', gap: '0.2rem' }}>
              <div className="row-between" style={{ fontSize: '0.84rem' }}>
                <span>{item.label}</span>
                <span className="field-hint">{item.count}</span>
              </div>
              <div
                style={{
                  width: '100%',
                  height: 8,
                  borderRadius: 999,
                  background: 'rgba(255,255,255,0.08)',
                  overflow: 'hidden',
                }}
              >
                <div
                  style={{
                    width: `${item.count > 0 ? Math.max(6, (item.count / maxCategoryCount) * 100) : 0}%`,
                    height: '100%',
                    borderRadius: 999,
                    background: 'var(--accent)',
                  }}
                />
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Full session logbook */}
      <section className="card stack-sm" aria-labelledby="move-history-heading">
        <h2 id="move-history-heading">Session & rest logbook ({logs.length})</h2>
        {logs.length === 0 ? (
          <p className="field-hint">
            No sessions logged yet. Start any guided routine or tap “Log comfortable practice” on an
            exercise card to begin tracking gently.
          </p>
        ) : (
          <ul className="stack-xs" style={{ listStyle: 'none', padding: 0 }}>
            {logs.slice(0, 30).map((log) => (
              <li key={log.id} className="card-subtle stack-xs">
                <div className="row-between" style={{ gap: '0.5rem', flexWrap: 'wrap' }}>
                  <strong>{log.routineTitle || log.activityTitle}</strong>
                  <div className="row" style={{ gap: '0.35rem' }}>
                    {log.effort ? (
                      <span className={`pill ${log.effort === 'stopped-early' ? '' : 'pill-accent'}`}>
                        {EFFORT_LABELS[log.effort] ?? log.effort}
                      </span>
                    ) : null}
                    {log.durationSeconds ? (
                      <span className="pill">{Math.max(1, Math.round(log.durationSeconds / 60))} min</span>
                    ) : null}
                    <span className="pill">{log.dateKey}</span>
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      aria-label={`Remove log for ${log.activityTitle}`}
                      onClick={() => onDeleteLog(log.id)}
                    >
                      <Trash2 size={14} aria-hidden="true" />
                    </button>
                  </div>
                </div>
                {log.repsNote ? <p className="field-hint"><strong>Log:</strong> {log.repsNote}</p> : null}
                {log.note ? <p className="field-hint">{log.note}</p> : null}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
