import type { ScheduleConfig } from '../lib/blockTypes';

export default function ScheduleBlock({ config }: { config: ScheduleConfig }) {
  return (
    <section style={{ maxWidth: 720, margin: '0 auto', padding: 'var(--space-4) var(--space-3)' }}>
      {config.heading && <h2 className="h2-cormorant" style={{ textAlign: 'center' }}>{config.heading}</h2>}
      {config.days?.map((day, i) => (
        <div key={i} style={{ marginBottom: 'var(--space-3)' }}>
          <h3 className="h2-garamond">{day.dayLabel}</h3>
          {day.entries.map((entry, j) => (
            <div key={j} style={{ display: 'flex', gap: 12, padding: '6px 0', borderBottom: '0.5px solid var(--color-stone-border)' }}>
              <strong style={{ minWidth: 90 }}>{entry.time}</strong>
              <span>{entry.description}</span>
            </div>
          ))}
        </div>
      ))}
    </section>
  );
}
