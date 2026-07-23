import type { ScheduleConfig } from '../../lib/blockTypes';

export default function ScheduleForm({ config, onChange }: { config: ScheduleConfig; onChange: (c: ScheduleConfig) => void }) {
  const days = config.days ?? [];
  function updateDay(i: number, patch: Partial<{ dayLabel: string; entries: { time: string; description: string }[] }>) {
    const next = [...days]; next[i] = { ...next[i], ...patch }; onChange({ ...config, days: next });
  }
  function removeDay(i: number) { onChange({ ...config, days: days.filter((_, idx) => idx !== i) }); }
  function addDay() { onChange({ ...config, days: [...days, { dayLabel: '', entries: [] }] }); }
  function updateEntry(dayIdx: number, entryIdx: number, patch: Partial<{ time: string; description: string }>) {
    const entries = [...days[dayIdx].entries]; entries[entryIdx] = { ...entries[entryIdx], ...patch };
    updateDay(dayIdx, { entries });
  }
  function removeEntry(dayIdx: number, entryIdx: number) {
    updateDay(dayIdx, { entries: days[dayIdx].entries.filter((_, idx) => idx !== entryIdx) });
  }
  function addEntry(dayIdx: number) {
    updateDay(dayIdx, { entries: [...days[dayIdx].entries, { time: '', description: '' }] });
  }

  return (
    <div>
      <label>Heading (optional)<br /><input value={config.heading ?? ''} onChange={(e) => onChange({ ...config, heading: e.target.value })} style={{ width: '100%' }} /></label><br /><br />
      {days.map((day, di) => (
        <div key={di} style={{ border: '1px solid #eee', padding: 8, marginBottom: 8 }}>
          <input placeholder="Day label" value={day.dayLabel} onChange={(e) => updateDay(di, { dayLabel: e.target.value })} style={{ width: '100%', marginBottom: 6 }} />
          {day.entries.map((entry, ei) => (
            <div key={ei} style={{ display: 'flex', gap: 6, marginBottom: 4 }}>
              <input placeholder="Time" value={entry.time} onChange={(e) => updateEntry(di, ei, { time: e.target.value })} style={{ width: 100 }} />
              <input placeholder="Description" value={entry.description} onChange={(e) => updateEntry(di, ei, { description: e.target.value })} style={{ flex: 1 }} />
              <button onClick={() => removeEntry(di, ei)}>Remove</button>
            </div>
          ))}
          <button onClick={() => addEntry(di)}>+ Add time slot</button>
          <button onClick={() => removeDay(di)} style={{ marginLeft: 8 }}>Remove day</button>
        </div>
      ))}
      <button onClick={addDay}>+ Add day</button>
    </div>
  );
}
