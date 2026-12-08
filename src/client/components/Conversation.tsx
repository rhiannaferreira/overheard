import type { CSSProperties } from 'react';
import type { Attempt, PublicDay } from '../../shared/api';
import type { HeardLine } from '../../shared/puzzle';
import { Avatar, Segments } from './Bits';

/** Fake but stable clock times so each kind reads like the real thing. */
const clock = (day: PublicDay, i: number): string => {
  if (day.kind === 'live') return `0:${String(4 + i * 9).padStart(2, '0')}`;
  if (day.kind === 'slack')
    return `9:${String(12 + i * 2).padStart(2, '0')} AM`;
  return `11:${String(41 + i).padStart(2, '0')} PM`;
};

function Head({ day, heard }: { day: PublicDay; heard: number }) {
  if (day.kind === 'slack')
    return (
      <header className="oh-conv__head">
        <span className="oh-conv__hash">#</span>
        <span className="oh-conv__room">{day.room}</span>
        <span className="oh-conv__sub">{day.cast.length + 37} members</span>
      </header>
    );
  if (day.kind === 'live')
    return (
      <header className="oh-conv__head">
        <span className="oh-rec">
          <i /> REC
        </span>
        <span className="oh-conv__room">{day.room}</span>
        <span className="oh-conv__sub oh-mono">{clock(day, heard - 1)}</span>
      </header>
    );
  const others = day.cast.filter((c) => c.name !== 'Me');
  const other =
    day.kind === 'texts'
      ? (day.cast.find((c) => day.room.startsWith(c.name)) ?? others[0]!)
      : null;
  return (
    <header className="oh-conv__head oh-conv__head--phone">
      <span className="oh-conv__back" aria-hidden>
        ‹
      </span>
      {other ? (
        <Avatar name={other.name} color={other.color} />
      ) : (
        <span className="oh-stack">
          {day.cast.slice(0, 3).map((c) => (
            <Avatar key={c.name} name={c.name} color={c.color} />
          ))}
        </span>
      )}
      <span className="oh-conv__title">
        <span className="oh-conv__room">{day.room}</span>
        <span className="oh-conv__sub">
          {other ? 'iMessage' : `${day.cast.length} people`}
        </span>
      </span>
    </header>
  );
}

function Line({
  day,
  line,
  i,
  prev,
  fresh,
}: {
  day: PublicDay;
  line: HeardLine;
  i: number;
  prev: HeardLine | undefined;
  fresh: boolean;
}) {
  const sp = line.speaker;
  const style = { '--c': sp.color } as CSSProperties;
  const cls = `oh-line${fresh ? ' is-fresh' : ''}`;
  if (day.kind === 'slack')
    return (
      <div className={`${cls} oh-line--slack`} style={style}>
        <Avatar name={sp.name} color={sp.color} square />
        <div>
          <div className="oh-line__meta">
            <b>{sp.name}</b>
            <span>{clock(day, i)}</span>
          </div>
          <p className="oh-line__text">
            <Segments segs={line.segments} />
          </p>
        </div>
      </div>
    );
  if (day.kind === 'live')
    return (
      <div className={`${cls} oh-line--live`} style={style}>
        <div className="oh-line__meta">
          <b>{sp.name}</b>
          <span className="oh-mono">{clock(day, i)}</span>
        </div>
        <p className="oh-line__text">
          <Segments segs={line.segments} />
        </p>
      </div>
    );
  const sameAsPrev = prev && prev.speaker.name === sp.name;
  return (
    <div
      className={`${cls} oh-line--bubble${line.me ? ' is-me' : ''}${sameAsPrev ? ' is-cont' : ''}`}
      style={style}
    >
      {!line.me && day.kind === 'group' && !sameAsPrev && (
        <span className="oh-line__name">{sp.name}</span>
      )}
      <p className="oh-bubble">
        <Segments segs={line.segments} />
      </p>
    </div>
  );
}

function Misses({ attempts }: { attempts: Attempt[] }) {
  if (!attempts.length) return null;
  return (
    <div className="oh-misses">
      {attempts.map((a, i) =>
        a.kind === 'wrong' ? (
          <span key={i} className="oh-miss">
            <s>{a.guess}</s>
          </span>
        ) : (
          <span key={i} className="oh-miss oh-miss--skip">
            skipped
          </span>
        )
      )}
    </div>
  );
}

export function Conversation({
  day,
  lines,
  attempts,
  locked,
  fresh,
}: {
  day: PublicDay;
  lines: HeardLine[];
  attempts: Attempt[];
  /** Lines still to come (0 when the day is over). */
  locked: number;
  fresh?: number | null;
}) {
  return (
    <section className={`oh-conv oh-conv--${day.kind}`}>
      <Head day={day} heard={lines.length} />
      <div className="oh-conv__body" aria-live="polite">
        {(day.kind === 'group' || day.kind === 'texts') && (
          <p className="oh-conv__stamp">Today {clock(day, 0)}</p>
        )}
        {lines.map((l, i) => (
          <div key={i} className="oh-conv__item">
            <Line
              day={day}
              line={l}
              i={i}
              prev={lines[i - 1]}
              fresh={fresh === i}
            />
            <Misses attempts={attempts.filter((a) => a.line === i + 1)} />
          </div>
        ))}
        {locked > 0 && (
          <div className="oh-typing">
            <span className="oh-dots" aria-hidden>
              <i />
              <i />
              <i />
            </span>
            <span>
              {locked} more {locked === 1 ? 'line' : 'lines'}
            </span>
          </div>
        )}
      </div>
    </section>
  );
}
