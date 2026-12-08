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
  normalize,
  rankTitle,
  scoreFor,
  secondsBetween,
  shareText,
  TOTAL_LINES,
} from '../shared/rules';
import { api, ApiError, USE_MOCKS } from './api';
import { Bleep, Countdown, Logo } from './components/Bits';
import { Conversation } from './components/Conversation';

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
        <Logo />
        {stats && stats.streak > 0 && (
          <span className="oh-chip" title="Days in a row">
            <i className="oh-chip__dot" /> {stats.streak} day streak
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
      endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
    }
    prevHeard.current = state.heard.length;
  }, [state.heard.length]);

  const heard = state.heard.length;
  const firstBleep = day.firstLine.segments.find((s) => s.t === 'bleep');
  const letters = firstBleep && firstBleep.t === 'bleep' ? firstBleep.n : 0;
  const lastLine = heard >= day.totalLines;
  const isNew = state.status === 'new';
  const typed = normalize(word);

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
        <p className="oh-eyebrow">
          No. {day.number} · {day.setting.split(' · ')[0]}
        </p>
        <h1 className="oh-scene__title">{day.title}</h1>
        <Meter heard={heard} total={day.totalLines} attempts={state.attempts} />
      </section>

      <Conversation
        day={day}
        lines={state.heard}
        attempts={state.attempts}
        locked={isNew ? 0 : day.totalLines - heard}
        fresh={fresh}
      />
      <div ref={endRef} />

      {isNew ? (
        <section className="oh-howto">
          <ol>
            <li>
              <span className="oh-howto__n">1</span>
              <span>
                One word keeps getting bleeped <Bleep n={4} />. Each bar is a
                letter.
              </span>
            </li>
            <li>
              <span className="oh-howto__n">2</span>
              <span>
                Every wrong guess plays the next line. Plurals count, and a
                small typo gets a free retry.
              </span>
            </li>
            <li>
              <span className="oh-howto__n">3</span>
              <span>
                Fewer lines, more points: {scoreFor(1)} on line 1, down to{' '}
                {scoreFor(TOTAL_LINES)} on line {TOTAL_LINES}.
              </span>
            </li>
          </ol>
          <button
            className="oh-btn oh-btn--primary oh-btn--wide"
            disabled={busy}
            onClick={() => void onStart()}
          >
            Start listening
          </button>
          <p className="oh-muted oh-center">
            Same word for everyone today
            {data.finishedCount > 0
              ? ` · ${data.finishedCount.toLocaleString()} have played`
              : ''}
          </p>
        </section>
      ) : (
        <form className="oh-composer" onSubmit={(e) => void submit(e)}>
          <div
            className={`oh-slots${shake ? ' is-shake' : ''}${typed.length > letters ? ' is-over' : ''}`}
            aria-hidden
            onClick={() => inputRef.current?.focus()}
          >
            {Array.from({ length: letters }, (_, i) => (
              <span
                key={i}
                className={`oh-slot${typed[i] ? ' is-filled' : ''}${i === typed.length ? ' is-caret' : ''}`}
              >
                {typed[i] ?? ''}
              </span>
            ))}
          </div>
          <div className="oh-composer__row">
            <input
              ref={inputRef}
              className="oh-input"
              value={word}
              onChange={(e) => setWord(e.target.value)}
              placeholder={`${letters}-letter word`}
              autoComplete="off"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              maxLength={30}
              enterKeyHint="send"
              aria-label="Your guess"
            />
            <button
              className="oh-send"
              type="submit"
              disabled={busy || !word.trim()}
              aria-label="Guess"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden>
                <path
                  d="M12 19V5M5 12l7-7 7 7"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </button>
          </div>
          <div className="oh-composer__foot">
            <span>
              Worth <b>{scoreFor(heard)}</b> pts
            </span>
            <button
              type="button"
              className="oh-skip"
              disabled={busy || lastLine}
              onClick={() => void onSkip()}
            >
              {lastLine
                ? 'Last line, last guess'
                : `Skip to line ${heard + 1} →`}
            </button>
          </div>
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
      <span className="oh-meter__label">
        Line {heard} of {total}
      </span>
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
      say({ text: 'Posted your result in the comments', tone: 'good' });
    } catch (e) {
      say({
        text: e instanceof ApiError ? e.message : "Couldn't post the comment",
        tone: 'bad',
      });
    }
  };

  return (
    <main className="oh-results">
      <section className={`oh-hero${celebrate ? ' is-celebrate' : ''}`}>
        <p className="oh-eyebrow">
          No. {data.day.number} ·{' '}
          {solved
            ? state.linesUsed === 1
              ? 'Got it on the first line'
              : `Got it on line ${state.linesUsed}`
            : 'The word was'}
        </p>
        <h1 className={`oh-hero__word${solved ? '' : ' is-miss'}`}>
          {reveal.answer}
        </h1>
        <div className="oh-hero__squares" aria-label="Your lines">
          {Array.from({ length: TOTAL_LINES }, (_, i) => {
            const a = state.attempts[i];
            const cls = a
              ? a.kind === 'wrong'
                ? 'is-wrong'
                : 'is-skip'
              : solved && i === state.attempts.length
                ? 'is-hit'
                : '';
            return <i key={i} className={cls} />;
          })}
        </div>
        <dl className="oh-facts">
          <div>
            <dt>Score</dt>
            <dd>{state.score ?? 0}</dd>
          </div>
          <div>
            <dt>Time</dt>
            <dd>{formatSeconds(secs)}</dd>
          </div>
          <div>
            <dt>Rank</dt>
            <dd className="oh-facts__rank">{rankTitle(state.linesUsed)}</dd>
          </div>
        </dl>
        <div className="oh-hero__share">
          <button
            className="oh-btn oh-btn--primary"
            onClick={() => void comment()}
            disabled={shared}
          >
            {shared ? 'Shared' : 'Share in comments'}
          </button>
          <button className="oh-btn oh-btn--ghost" onClick={() => void copy()}>
            Copy result
          </button>
        </div>
      </section>

      <section className="oh-after">
        <p className="oh-eyebrow">What happened next</p>
        <p className="oh-after__text">{reveal.aftermath}</p>
      </section>

      <Conversation
        day={data.day}
        lines={reveal.lines}
        attempts={state.attempts}
        locked={0}
      />

      {summary && <Crowd summary={summary} mine={state.linesUsed} />}
      {summary && summary.top.length > 0 && <Board summary={summary} />}
      {stats && <Stats stats={stats} mine={state.linesUsed} />}

      <section className="oh-next">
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
              style={{ width: `${(v / max) * 100}%` }}
            />
          </span>
          <span className="oh-bars__n">{v}</span>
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
    <section className="oh-panel">
      <div className="oh-panel__head">
        <h2>Lines needed today</h2>
        <span className="oh-muted">
          {summary.players.toLocaleString()} played · {pct}% solved
        </span>
      </div>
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
    <section className="oh-panel">
      <div className="oh-panel__head">
        <h2>Top listeners</h2>
        <span className="oh-muted">score, then time</span>
      </div>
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
            <span className="oh-board__meta">
              L{r.linesUsed} · {formatSeconds(r.seconds)}
            </span>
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
    <section className="oh-panel">
      <div className="oh-panel__head">
        <h2>Your stats</h2>
      </div>
      <dl className="oh-facts oh-facts--four">
        <div>
          <dt>Played</dt>
          <dd>{stats.played}</dd>
        </div>
        <div>
          <dt>Solved</dt>
          <dd>{pct}%</dd>
        </div>
        <div>
          <dt>Streak</dt>
          <dd>{stats.streak}</dd>
        </div>
        <div>
          <dt>Best</dt>
          <dd>{stats.maxStreak}</dd>
        </div>
      </dl>
      <Bars values={stats.dist} mine={mine} />
    </section>
  );
}
