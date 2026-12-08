/**
 * Development-only mock backend: same rules (shared/engine) and response
 * shapes as the server, with state in localStorage and a simulated crowd.
 *
 * URL options: ?date=2026-12-10 picks a day, ?day=3 picks day #3.
 */
import type {
  DaySummary,
  LeaderRow,
  PlayerStats,
  TodayResponse,
} from '../../shared/api';
import {
  emptyPlay,
  guess,
  publicDay,
  puzzleForDate,
  reveal,
  RuleError,
  secondsTaken,
  skip,
  start,
  toState,
  type StoredPlay,
} from '../../shared/engine';
import {
  addDays,
  dateKey,
  LAUNCH_DATE,
  nextDayAt,
  scoreFor,
  TOTAL_LINES,
} from '../../shared/rules';
import { ApiError, type Api } from './http';

const params = new URLSearchParams(window.location.search);

export const mockDate = (): string => {
  const d = params.get('date');
  if (d && /^\d{4}-\d{2}-\d{2}$/.test(d)) return d;
  const n = Number(params.get('day'));
  if (n >= 1) return addDays(LAUNCH_DATE, n - 1);
  return dateKey(Date.now());
};

const KEY = (date: string) => `overheard-mock:play:${date}`;
const STATS = 'overheard-mock:stats';
const ME = 'you';

const load = (date: string): StoredPlay => {
  try {
    const raw = localStorage.getItem(KEY(date));
    return raw
      ? { ...emptyPlay(), ...(JSON.parse(raw) as StoredPlay) }
      : emptyPlay();
  } catch {
    return emptyPlay();
  }
};
const save = (date: string, p: StoredPlay) =>
  localStorage.setItem(KEY(date), JSON.stringify(p));

const readStats = (): PlayerStats => {
  try {
    const raw = localStorage.getItem(STATS);
    if (raw) return JSON.parse(raw) as PlayerStats;
  } catch {
    // ignore
  }
  return {
    played: 7,
    solved: 6,
    streak: 4,
    maxStreak: 4,
    totalScore: 395,
    dist: [0, 2, 2, 1, 1, 0],
  };
};

function finishStats(p: StoredPlay): PlayerStats {
  const s = readStats();
  const dist = [...s.dist];
  if (p.solved) dist[p.heard - 1] = (dist[p.heard - 1] ?? 0) + 1;
  const streak = p.solved ? s.streak + 1 : 0;
  const next: PlayerStats = {
    played: s.played + 1,
    solved: s.solved + (p.solved ? 1 : 0),
    streak,
    maxStreak: Math.max(s.maxStreak, streak),
    totalScore: s.totalScore + (p.solved ? scoreFor(p.heard) : 0),
    dist,
  };
  localStorage.setItem(STATS, JSON.stringify(next));
  return next;
}

const NAMES = [
  'nosy_neighbor_nina',
  'WallsHaveEars',
  'eavesdrop_dan',
  'bleep_bloop_42',
  'tea_spiller',
  'CupAgainstTheWall',
  'thin_walls_tom',
  'overheard_it_first',
  'gossip_gremlin',
  'quiet_carriage',
  'ShushUnderTheStairs',
  'earbuds_out',
  'drama_llama_mama',
  'ListeningIntently',
  'the_bleep_whisperer',
];

/** A believable crowd that's stable per day. */
function crowd(date: string): LeaderRow[] {
  let h = 0;
  for (const ch of date) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  const rnd = () => (h = (h * 1103515245 + 12345) >>> 0) / 2 ** 32;
  return NAMES.map((username) => {
    const r = rnd();
    const linesUsed =
      r < 0.08
        ? 1
        : r < 0.3
          ? 2
          : r < 0.6
            ? 3
            : r < 0.82
              ? 4
              : r < 0.94
                ? 5
                : 6;
    return {
      rank: 0,
      username,
      score: scoreFor(linesUsed),
      seconds: Math.round(25 + rnd() * 150 + linesUsed * 12),
      linesUsed,
    };
  });
}

function summaryFor(date: string, p: StoredPlay): DaySummary {
  const rows = crowd(date);
  let me: LeaderRow | null = null;
  if (p.finishedAt && p.solved) {
    me = {
      rank: 0,
      username: ME,
      score: scoreFor(p.heard),
      seconds: secondsTaken(p),
      linesUsed: p.heard,
    };
    rows.push(me);
  }
  rows.sort((a, b) => b.score - a.score || a.seconds - b.seconds);
  rows.forEach((r, i) => (r.rank = i + 1));
  const byLines = Array.from({ length: TOTAL_LINES }, () => 0);
  rows.forEach((r) => byLines[r.linesUsed - 1]!++);
  const failed = 2 + (p.finishedAt && !p.solved ? 1 : 0);
  return {
    players: rows.length + failed,
    solved: rows.length,
    failed,
    byLines,
    top: rows.slice(0, 10),
    me,
  };
}

const wait = <T>(v: T, ms = 220) =>
  new Promise<T>((r) => setTimeout(() => r(v), ms));

const wrapRule = <T>(fn: () => T): T => {
  try {
    return fn();
  } catch (e) {
    if (e instanceof RuleError) throw new ApiError(e.message, e.code, 400);
    throw e;
  }
};

export const mockApi: Api = {
  async today() {
    const date = mockDate();
    const pz = puzzleForDate(date);
    const p = load(date);
    const over = p.finishedAt !== null;
    const res: TodayResponse = {
      status: 'ok',
      serverTime: new Date().toISOString(),
      day: publicDay(date),
      state: toState(pz, p),
      reveal: over ? reveal(pz) : null,
      summary: over ? summaryFor(date, p) : null,
      username: ME,
      stats: readStats(),
      finishedCount: summaryFor(date, p).players,
      nextDayAt: nextDayAt(Date.now()),
    };
    return wait(res, 300);
  },
  async start() {
    const date = mockDate();
    const p = start(load(date), Date.now());
    save(date, p);
    return wait({ status: 'ok', state: toState(puzzleForDate(date), p) });
  },
  async skip() {
    const date = mockDate();
    const pz = puzzleForDate(date);
    const p = wrapRule(() => skip(pz, load(date), Date.now()));
    save(date, p);
    return wait({ status: 'ok', state: toState(pz, p) }, 350);
  },
  async guess(word) {
    const date = mockDate();
    const pz = puzzleForDate(date);
    const r = wrapRule(() => guess(pz, load(date), word, Date.now()));
    save(date, r.play);
    const over = r.play.finishedAt !== null;
    return wait(
      {
        status: 'ok',
        result: r.result,
        state: toState(pz, r.play),
        reveal: over ? reveal(pz) : null,
        summary: over ? summaryFor(date, r.play) : null,
        stats: over ? finishStats(r.play) : null,
      },
      450
    );
  },
  async share() {
    return wait({ status: 'ok', permalink: null }, 500);
  },
};

/** Dev panel helper. */
export function resetMockDay(): void {
  localStorage.removeItem(KEY(mockDate()));
}
