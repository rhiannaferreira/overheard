import {
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useRef,
  useState,
  type FormEvent,
} from 'react';
import type {
  DaySummary,
  PlayerState,
  PlayerStats,
  Reveal,
  TodayResponse,
} from '../shared/api';
import {
  formatSeconds,
  rankTitle,
  resultSquares,
  scoreFor,
  secondsBetween,
  shareText,
  TOTAL_LINES,
} from '../shared/rules';
import { api, ApiError, USE_MOCKS } from './api';
import {
  Bleep,
  Bubble,
  Countdown,
  LockedBubble,
  Logo,
} from './components/Bits';

const DevPanel =
  import.meta.env.DEV || import.meta.env.VITE_USE_MOCKS === 'true'
    ? lazy(() =>
        import('./components/DevPanel').then((m) => ({ default: m.DevPanel }))
      )
    : null;

type Toast = { text: string; tone: 'bad' | 'warn' | 'good' | 'info' };

export function App() {
  const [data, setData] = useState<TodayResponse | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [state, setState] = useState<PlayerState | null>(null);
  const [reveal, setReveal] = useState<Reveal | null>(null);
  const [summary, setSummary] = useState<DaySummary | null>(null);
  const [stats, setStats] = useState<PlayerStats | null>(null);
  const [toast, setToast] = useState<Toast | null>(null);
  const [busy, setBusy] = useState(false);
  const [justSolved, setJustSolved] = useState(false);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const say = useCallback((t: Toast, ms = 2600) => {
    setToast(t);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), ms);
  }, []);

  const load = useCallback(() => {
    api.today().then(
      (d) => {
        setData(d);
        setState(d.state);
        setReveal(d.reveal);
        setSummary(d.summary);
        setStats(d.stats);
      },
      (e: unknown) =>
        setLoadError(
          e instanceof ApiError ? e.message : "Couldn't load today's puzzle"
        )
    );
  }, []);
  useEffect(load, [load]);

  const fail = (e: unknown) =>
    say({
      text: e instanceof ApiError ? e.message : 'Something went wrong',
      tone: 'bad',
    });

  const begin = async () => {
    setBusy(true);
    try {
      setState((await api.start()).state);
    } catch (e) {
      fail(e);
    } finally {
      setBusy(false);
    }
  };

  const doSkip = async () => {
    setBusy(true);
    try {
      setState((await api.skip()).state);
    } catch (e) {
      fail(e);
    } finally {
      setBusy(false);
    }
  };

  /** Returns whether the input should clear. */
  const doGuess = async (word: string): Promise<boolean> => {
    setBusy(true);
    try {
      const r = await api.guess(word);
      setState(r.state);
      if (r.reveal) setReveal(r.reveal);
      if (r.summary) setSummary(r.summary);
      if (r.stats) setStats(r.stats);
      if (r.result === 'correct') {
        setToast(null);
        setJustSolved(true);
        return true;
      }
      if (r.result === 'close') {
        say({
          text: 'So close! Check your spelling. No line used.',
          tone: 'warn',
        });
        return false;
      }
      if (r.state.status === 'failed') {
        setToast(null);
        return true;
      }
      say({
        text: `Nope, not "${word.trim()}". Here's another line…`,
        tone: 'bad',
      });
      return true;
    } catch (e) {
      fail(e);
      return false;
    } finally {
      setBusy(false);
    }
  };

  if (loadError)
    return (
      <div className="oh-loading">
        <p>{loadError}</p>
        <button
          className="oh-btn oh-btn--ghost"
          onClick={() => {
            setLoadError(null);
            load();
          }}
        >
          Try again
        </button>
      </div>
    );
  if (!data || !state)
    return (
      <div className="oh-loading">
        <Bleep n={5} big />
        <p>Tuning in…</p>
      </div>
    );

  const over = state.status === 'solved' || state.status === 'failed';

  return (
    <div className="oh-app">
      <header className="oh-top">
        <Logo sub={`#${data.day.number}`} />
        {stats && stats.streak > 0 && (
          <span className="oh-chip" title="Days in a row">
            🔥 {stats.streak}
          </span>
        )}
      </header>

      {over && reveal ? (
        <Results
          data={data}
          state={state}
          reveal={reveal}
          summary={summary}
          stats={stats}
          celebrate={justSolved}
          say={say}
        />
      ) : (
        <Play
          data={data}
          state={state}
          busy={busy}
          onStart={begin}
          onSkip={doSkip}
          onGuess={doGuess}
        />
      )}

      {toast && (
        <div className={`oh-toast oh-toast--${toast.tone}`} role="status">
          {toast.text}
        </div>
      )}
      {USE_MOCKS && DevPanel && (
        <Suspense fallback={null}>
          <DevPanel />
        </Suspense>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ play */

function Play({
  data,
  state,
  busy,
  onStart,
  onSkip,
  onGuess,
}: {
  data: TodayResponse;
  state: PlayerState;
  busy: boolean;
  onStart: () => Promise<void>;
  onSkip: () => Promise<void>;
  onGuess: (w: string) => Promise<boolean>;
}) {
  const day = data.day;
  const [word, setWord] = useState('');
  const [shake, setShake] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const prevHeard = useRef(state.heard.length);
  const [fresh, setFresh] = useState<number | null>(null);

  useEffect(() => {
    if (state.heard.length > prevHeard.current) {
      setFresh(state.heard.length - 1);
      endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
    prevHeard.current = state.heard.length;
  }, [state.heard.length]);

  const heard = state.heard.length;
  const firstBleep = day.firstLine.segments.find((s) => s.t === 'bleep');
  const letters = firstBleep && firstBleep.t === 'bleep' ? firstBleep.n : null;
  const lastLine = heard >= day.totalLines;
  const isNew = state.status === 'new';

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!word.trim() || busy) return;
    const clear = await onGuess(word);
    if (clear) setWord('');
    else {
      setShake(true);
      setTimeout(() => setShake(false), 450);
    }
    inputRef.current?.focus();
  };

  return (
    <main className="oh-play">
      <section className="oh-scene">
        <span className="oh-scene__where">
          <span aria-hidden>📍</span> {day.setting}
        </span>
        <h1 className="oh-scene__title">{day.title}</h1>
        <Meter heard={heard} total={day.totalLines} attempts={state.attempts} />
      </section>

      <section className="oh-thread" aria-live="polite">
        {state.heard.map((line, i) => (
          <div key={i}>
            <Bubble line={line} index={i} fresh={fresh === i} />
            <Attempts
              attempts={state.attempts.filter((a) => a.line === i + 1)}
            />
          </div>
        ))}
        {!isNew &&
          Array.from({ length: day.totalLines - heard }, (_, i) => (
            <LockedBubble key={`l${i}`} index={heard + i} />
          ))}
        <div ref={endRef} />
      </section>

      {isNew ? (
        <section className="oh-howto">
          <h2>How to play</h2>
          <ol>
            <li>
              <b>One word</b> keeps getting <Bleep n={4} /> bleeped in this
              conversation. Each bar is a letter.
            </li>
            <li>
              <b>Guess it.</b> Every wrong guess plays the next line, with more
              clues. Plurals are fine, and a small typo gets a free retry.
            </li>
            <li>
              <b>Fewer lines, more points:</b> {scoreFor(1)} on line 1, down to{' '}
              {scoreFor(TOTAL_LINES)} on line {TOTAL_LINES}.
            </li>
          </ol>
          <button
            className="oh-btn oh-btn--hot oh-btn--wide"
            disabled={busy}
            onClick={() => void onStart()}
          >
            Start listening 🎧
          </button>
          <p className="oh-muted oh-center">
            Same word for everyone today ·{' '}
            {data.finishedCount > 0
              ? `${data.finishedCount.toLocaleString()} have played`
              : 'be the first to crack it'}
          </p>
        </section>
      ) : (
        <form className="oh-composer" onSubmit={(e) => void submit(e)}>
          <div className="oh-composer__info">
            <span>
              {letters ? (
                <>
                  <b>{letters}</b> letters
                </>
              ) : null}
            </span>
            <span>
              Worth <b>{scoreFor(heard)} pts</b> now
            </span>
          </div>
          <div className="oh-composer__row">
            <input
              ref={inputRef}
              className={`oh-input${shake ? ' oh-input--shake' : ''}`}
              value={word}
              onChange={(e) => setWord(e.target.value)}
              placeholder="Guess the bleeped word"
              autoComplete="off"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              maxLength={30}
              enterKeyHint="send"
              aria-label="Your guess"
            />
            <button
              className="oh-btn oh-btn--hot"
              type="submit"
              disabled={busy || !word.trim()}
            >
              Guess
            </button>
          </div>
          <button
            type="button"
            className="oh-skip"
            disabled={busy || lastLine}
            onClick={() => void onSkip()}
          >
            {lastLine
              ? 'Last line. One more guess.'
              : `No idea? Hear line ${heard + 1} ⏭`}
          </button>
        </form>
      )}
    </main>
  );
}

function Meter({
  heard,
  total,
  attempts,
}: {
  heard: number;
  total: number;
  attempts: PlayerState['attempts'];
}) {
  return (
    <div className="oh-meter" aria-label={`Line ${heard} of ${total}`}>
      {Array.from({ length: total }, (_, i) => {
        const a = attempts[i];
        const cls =
          i < attempts.length
            ? a?.kind === 'wrong'
              ? 'is-wrong'
              : 'is-skip'
            : i < heard
              ? 'is-now'
              : '';
        return <i key={i} className={cls} />;
      })}
    </div>
  );
}

function Attempts({ attempts }: { attempts: PlayerState['attempts'] }) {
  if (!attempts.length) return null;
  return (
    <div className="oh-attempts">
      {attempts.map((a, i) =>
        a.kind === 'wrong' ? (
          <span key={i} className="oh-attempt oh-attempt--wrong">
            ✕ <s>{a.guess}</s>
          </span>
        ) : (
          <span key={i} className="oh-attempt">
            ⏭ skipped
          </span>
        )
      )}
    </div>
  );
}

/* --------------------------------------------------------------- results */

function Results({
  data,
  state,
  reveal,
  summary,
  stats,
  celebrate,
  say,
}: {
  data: TodayResponse;
  state: PlayerState;
  reveal: Reveal;
  summary: DaySummary | null;
  stats: PlayerStats | null;
  celebrate: boolean;
  say: (t: Toast, ms?: number) => void;
}) {
  const solved = state.status === 'solved';
  const secs = secondsBetween(state.startedAt, state.finishedAt);
  const [shared, setShared] = useState(false);
  const [showAll, setShowAll] = useState(false);
  const text = shareText(data.day, state);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      say({ text: 'Copied. No spoilers in it.', tone: 'good' });
    } catch {
      say({ text: "Couldn't copy on this device", tone: 'bad' });
    }
  };
  const comment = async () => {
    try {
      await api.share();
      setShared(true);
      say({ text: 'Posted your result in the comments 🎧', tone: 'good' });
    } catch (e) {
      say({
        text: e instanceof ApiError ? e.message : "Couldn't post the comment",
        tone: 'bad',
      });
    }
  };

  const lines = showAll ? reveal.lines : reveal.lines.slice(0, 3);

  return (
    <main className="oh-results">
      <section className={`oh-hero${solved ? '' : ' oh-hero--miss'}`}>
        {celebrate && solved && <Confetti />}
        <p className="oh-hero__kicker">
          {solved
            ? state.linesUsed === 1
              ? 'Got it on the very first line!'
              : `You got it on line ${state.linesUsed}`
            : 'The word was'}
        </p>
        <h1 className="oh-hero__word">
          <span aria-hidden>{reveal.answerEmoji}</span> {reveal.answer}
        </h1>
        <p className="oh-hero__squares" aria-label="Your lines">
          {resultSquares(state)}
        </p>
        <div className="oh-hero__facts">
          <span>
            <b>{state.score ?? 0}</b> pts
          </span>
          <span>
            <b>{formatSeconds(secs)}</b> time
          </span>
          <span>
            <b>{rankTitle(state.linesUsed)}</b>
          </span>
        </div>
        <div className="oh-hero__share">
          <button
            className="oh-btn oh-btn--hot"
            onClick={() => void comment()}
            disabled={shared}
          >
            {shared ? 'Shared ✓' : 'Share in comments'}
          </button>
          <button className="oh-btn oh-btn--ghost" onClick={() => void copy()}>
            Copy result
          </button>
        </div>
      </section>

      <section className="oh-card">
        <h2>What happened next</h2>
        <p className="oh-aftermath">{reveal.aftermath}</p>
      </section>

      <section className="oh-card">
        <h2>
          <span className="oh-muted">📍 {data.day.setting}</span>
        </h2>
        <div className="oh-thread oh-thread--done">
          {lines.map((l, i) => (
            <div key={i}>
              <Bubble line={l} index={i} />
              <Attempts
                attempts={state.attempts.filter((a) => a.line === i + 1)}
              />
            </div>
          ))}
        </div>
        {!showAll && (
          <button
            className="oh-btn oh-btn--ghost oh-btn--wide"
            onClick={() => setShowAll(true)}
          >
            Read the whole conversation
          </button>
        )}
      </section>

      {summary && <Crowd summary={summary} mine={state.linesUsed} />}
      {summary && summary.top.length > 0 && <Board summary={summary} />}
      {stats && <Stats stats={stats} mine={state.linesUsed} />}

      <section className="oh-card oh-next">
        <span>Next conversation in</span>
        <Countdown to={data.nextDayAt} />
      </section>
    </main>
  );
}

function Bars({ values, mine }: { values: number[]; mine: number | null }) {
  const max = Math.max(1, ...values);
  return (
    <div className="oh-bars">
      {values.map((v, i) => (
        <div
          key={i}
          className={`oh-bars__row${mine === i + 1 ? ' is-me' : ''}`}
        >
          <span className="oh-bars__label">{i + 1}</span>
          <span className="oh-bars__track">
            <span
              className="oh-bars__fill"
              style={{ width: `${Math.max(6, (v / max) * 100)}%` }}
            >
              {v}
            </span>
          </span>
        </div>
      ))}
    </div>
  );
}

function Crowd({
  summary,
  mine,
}: {
  summary: DaySummary;
  mine: number | null;
}) {
  const pct = summary.players
    ? Math.round((summary.solved / summary.players) * 100)
    : 0;
  return (
    <section className="oh-card">
      <h2>Today, by lines needed</h2>
      <p className="oh-muted">
        {summary.players.toLocaleString()} played · {pct}% got the word
      </p>
      <Bars values={summary.byLines} mine={mine} />
    </section>
  );
}

function Board({ summary }: { summary: DaySummary }) {
  const meInTop = summary.top.some(
    (r) => summary.me && r.rank === summary.me.rank
  );
  const rows = [
    ...summary.top,
    ...(summary.me && !meInTop ? [summary.me] : []),
  ];
  return (
    <section className="oh-card">
      <h2>Top listeners today</h2>
      <ol className="oh-board">
        {rows.map((r) => (
          <li
            key={`${r.rank}-${r.username}`}
            className={
              summary.me && r.rank === summary.me.rank ? 'is-me' : undefined
            }
          >
            <span className="oh-board__rank">{r.rank}</span>
            <span className="oh-board__name">u/{r.username}</span>
            <span className="oh-board__lines">line {r.linesUsed}</span>
            <span className="oh-board__time">{formatSeconds(r.seconds)}</span>
            <b className="oh-board__score">{r.score}</b>
          </li>
        ))}
      </ol>
    </section>
  );
}

function Stats({ stats, mine }: { stats: PlayerStats; mine: number | null }) {
  const pct = stats.played
    ? Math.round((stats.solved / stats.played) * 100)
    : 0;
  return (
    <section className="oh-card">
      <h2>Your stats</h2>
      <div className="oh-stats">
        <span>
          <b>{stats.played}</b>played
        </span>
        <span>
          <b>{pct}%</b>solved
        </span>
        <span>
          <b>{stats.streak}</b>streak
        </span>
        <span>
          <b>{stats.maxStreak}</b>best
        </span>
      </div>
      <Bars values={stats.dist} mine={mine} />
    </section>
  );
}

function Confetti() {
  return (
    <div className="oh-confetti" aria-hidden>
      {Array.from({ length: 24 }, (_, i) => (
        <i
          key={i}
          style={{
            left: `${(i * 37) % 100}%`,
            animationDelay: `${(i % 6) * 70}ms`,
            background: ['#ff3d7f', '#ffd23f', '#22c3b5', '#9b7bff'][i % 4],
          }}
        />
      ))}
    </div>
  );
}
