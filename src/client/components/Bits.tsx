import { useEffect, useState, type CSSProperties } from 'react';
import type { HeardLine, Segment } from '../../shared/puzzle';

export function Logo({ sub }: { sub?: string }) {
  return (
    <span className="oh-logo">
      <span className="oh-logo__mark" aria-hidden>
        <svg width="26" height="26" viewBox="0 0 32 32">
          <path
            d="M16 4a10 10 0 0 0-10 10v2"
            fill="none"
            stroke="currentColor"
            strokeWidth="3"
            strokeLinecap="round"
          />
          <path
            d="M16 4a10 10 0 0 1 10 10v2"
            fill="none"
            stroke="currentColor"
            strokeWidth="3"
            strokeLinecap="round"
          />
          <rect x="3" y="15" width="7" height="11" rx="3.5" fill="#ff3d7f" />
          <rect x="22" y="15" width="7" height="11" rx="3.5" fill="#ff3d7f" />
        </svg>
      </span>
      <span className="oh-logo__word">Overheard</span>
      {sub && <small>{sub}</small>}
    </span>
  );
}

/** Pseudo-random but stable bar heights for a bleep of n letters. */
const BAR_H = [0.55, 0.9, 0.7, 1, 0.6, 0.85, 0.5, 0.95, 0.65, 0.8];

export function Bleep({ n, big }: { n: number; big?: boolean }) {
  return (
    <span
      className={`oh-bleep${big ? ' oh-bleep--big' : ''}`}
      role="img"
      aria-label={`bleep, ${n} letters`}
      title={`${n} letters`}
    >
      {Array.from({ length: n }, (_, i) => (
        <i
          key={i}
          style={
            {
              '--h': BAR_H[i % BAR_H.length],
              '--d': `${(i % 5) * 90}ms`,
            } as CSSProperties
          }
        />
      ))}
    </span>
  );
}

export function Segments({ segs }: { segs: readonly Segment[] }) {
  return (
    <>
      {segs.map((s, i) =>
        s.t === 'text' ? (
          <span key={i}>{s.v}</span>
        ) : s.t === 'bleep' ? (
          <Bleep key={i} n={s.n} />
        ) : (
          <mark key={i} className="oh-word">
            {s.v}
          </mark>
        )
      )}
    </>
  );
}

export function Bubble({
  line,
  index,
  fresh,
}: {
  line: HeardLine;
  index: number;
  fresh?: boolean;
}) {
  const sp = line.speaker;
  return (
    <div
      className={`oh-msg${fresh ? ' oh-msg--fresh' : ''}`}
      style={{ '--c': sp.color } as CSSProperties}
    >
      <span className="oh-avatar" aria-hidden>
        {sp.avatar}
      </span>
      <div className="oh-msg__body">
        <span className="oh-msg__name">
          {sp.name}
          <small>line {index + 1}</small>
        </span>
        <p className="oh-bubble">
          <Segments segs={line.segments} />
        </p>
      </div>
    </div>
  );
}

export function LockedBubble({ index }: { index: number }) {
  return (
    <div
      className="oh-msg oh-msg--locked"
      aria-label={`Line ${index + 1}, not heard yet`}
    >
      <span className="oh-avatar" aria-hidden>
        🔇
      </span>
      <div className="oh-msg__body">
        <span className="oh-msg__name">
          ???<small>line {index + 1}</small>
        </span>
        <p className="oh-bubble">
          <span className="oh-dots">
            <i />
            <i />
            <i />
          </span>
        </p>
      </div>
    </div>
  );
}

export function Countdown({ to }: { to: string }) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  const left = Math.max(0, Date.parse(to) - now);
  const h = Math.floor(left / 3_600_000);
  const m = Math.floor((left % 3_600_000) / 60_000);
  const s = Math.floor((left % 60_000) / 1000);
  return (
    <span className="oh-countdown">
      {h}:{String(m).padStart(2, '0')}:{String(s).padStart(2, '0')}
    </span>
  );
}
