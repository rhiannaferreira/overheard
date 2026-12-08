import { useEffect, useState, type CSSProperties, type ReactNode } from 'react';
import type { Segment } from '../../shared/puzzle';

export function Logo({ sub }: { sub?: string }) {
  return (
    <span className="oh-logo">
      <span className="oh-logo__mark" aria-hidden>
        <i />
        <i />
        <i />
        <i />
      </span>
      <span className="oh-logo__word">overheard</span>
      {sub && <small>{sub}</small>}
    </span>
  );
}

/** Stable bar heights for a bleep of n letters. */
const BAR_H = [0.5, 0.9, 0.65, 1, 0.55, 0.8, 0.45, 0.95, 0.6, 0.75];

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
              '--d': `${(i * 130) % 650}ms`,
            } as CSSProperties
          }
        />
      ))}
    </span>
  );
}

export function Segments({ segs }: { segs: readonly Segment[] }) {
  const out: ReactNode[] = [];
  for (let i = 0; i < segs.length; i++) {
    const s = segs[i]!;
    if (s.t === 'text') {
      out.push(<span key={i}>{s.v}</span>);
      continue;
    }
    const el =
      s.t === 'bleep' ? (
        <Bleep n={s.n} />
      ) : (
        <mark className="oh-word">{s.v}</mark>
      );
    // Keep trailing punctuation on the bleep's line ("his ▮▮▮." never wraps the dot).
    const next = segs[i + 1];
    const punct =
      next?.t === 'text' ? (/^[.,!?;:'’")]+/.exec(next.v)?.[0] ?? '') : '';
    out.push(
      <span key={i} className="oh-nowrap">
        {el}
        {punct}
      </span>
    );
    if (punct && next?.t === 'text') {
      out.push(<span key={`${i}r`}>{next.v.slice(punct.length)}</span>);
      i++;
    }
  }
  return <>{out}</>;
}

export const initials = (name: string): string =>
  name
    .replace(/\(.*?\)/g, '')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? '')
    .join('');

export function Avatar({
  name,
  color,
  square,
}: {
  name: string;
  color: string;
  square?: boolean;
}) {
  return (
    <span
      className={`oh-av${square ? ' oh-av--sq' : ''}`}
      style={{ '--c': color } as CSSProperties}
      aria-hidden
    >
      {initials(name)}
    </span>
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
