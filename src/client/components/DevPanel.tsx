import { useState } from 'react';
import { PUZZLES } from '../../shared/puzzles';
import { addDays, LAUNCH_DATE } from '../../shared/rules';

/** Mock-only switcher: pick any day and reset progress. Never in real builds. */
export function DevPanel() {
  const [open, setOpen] = useState(false);
  const go = (n: number) => {
    const u = new URL(window.location.href);
    u.searchParams.delete('date');
    u.searchParams.set('day', String(n));
    window.location.href = u.toString();
  };
  const reset = () => {
    void import('../api/mock').then((m) => {
      m.resetMockDay();
      window.location.reload();
    });
  };
  return (
    <div className="oh-dev">
      <button onClick={() => setOpen(!open)}>🧪 Mock</button>
      {open && (
        <div className="oh-dev__panel">
          <button onClick={reset}>↺ Reset this day</button>
          {PUZZLES.map((p, i) => (
            <button key={p.id} onClick={() => go(i + 1)}>
              #{i + 1} {p.title}{' '}
              <span style={{ opacity: 0.5 }}>
                ({addDays(LAUNCH_DATE, i).slice(5)}) {p.answer}
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
