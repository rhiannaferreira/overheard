/**
 * Game rules that need the puzzle list. Used by the server and the client's
 * mock only, never bundled into the production client. Pure functions:
 * storage lives elsewhere.
 */
import type { Attempt, PlayerState, PublicDay, Reveal } from './api';
import { segment, type HeardLine, type Puzzle } from './puzzle';
import { PUZZLES } from './puzzles';
import {
  dayNumber,
  MAX_GUESS_LENGTH,
  normalize,
  scoreFor,
  TOTAL_LINES,
} from './rules';

export function puzzleForDate(date: string): Puzzle {
  const n = dayNumber(date);
  const i = (((n - 1) % PUZZLES.length) + PUZZLES.length) % PUZZLES.length;
  return PUZZLES[i]!;
}

const lineAt = (p: Puzzle, i: number, reveal: boolean): HeardLine => {
  const [who, text] = p.lines[i]!;
  return {
    speaker: p.speakers[who]!,
    me: who === p.owner,
    segments: segment(text, reveal),
  };
};

export function publicDay(date: string): PublicDay {
  const p = puzzleForDate(date);
  return {
    dayId: `overheard-${date}`,
    number: dayNumber(date),
    date,
    title: p.title,
    setting: p.setting,
    settingEmoji: p.settingEmoji,
    kind: p.kind,
    room: p.room,
    cast: Object.values(p.speakers),
    totalLines: p.lines.length,
    firstLine: lineAt(p, 0, false),
  };
}

export function reveal(p: Puzzle): Reveal {
  return {
    answer: p.answer,
    answerEmoji: p.answerEmoji,
    lines: p.lines.map((_, i) => lineAt(p, i, true)),
    aftermath: p.aftermath,
  };
}

/** Stored per player per day. */
export interface StoredPlay {
  /** Lines unlocked, 1..TOTAL_LINES. */
  heard: number;
  attempts: Attempt[];
  startedAt: number | null;
  finishedAt: number | null;
  solved: boolean;
}

export const emptyPlay = (): StoredPlay => ({
  heard: 1,
  attempts: [],
  startedAt: null,
  finishedAt: null,
  solved: false,
});

export function toState(p: Puzzle, play: StoredPlay): PlayerState {
  const over = play.finishedAt !== null;
  const status = over
    ? play.solved
      ? 'solved'
      : 'failed'
    : play.startedAt
      ? 'playing'
      : 'new';
  const shown = over ? p.lines.length : play.heard;
  return {
    status,
    heard: p.lines.slice(0, shown).map((_, i) => lineAt(p, i, over)),
    attempts: play.attempts.map((a) => ({ ...a })),
    startedAt: play.startedAt ? new Date(play.startedAt).toISOString() : null,
    finishedAt: play.finishedAt
      ? new Date(play.finishedAt).toISOString()
      : null,
    score: over ? (play.solved ? scoreFor(play.heard) : 0) : null,
    linesUsed: over && play.solved ? play.heard : null,
  };
}

export class RuleError extends Error {
  constructor(
    readonly code:
      'DAY_OVER' | 'NO_MORE_LINES' | 'BAD_REQUEST' | 'ALREADY_GUESSED',
    message: string
  ) {
    super(message);
  }
}

/** Every normalized form that counts, with simple plurals both ways. */
export function acceptedForms(p: Puzzle): Set<string> {
  const out = new Set<string>();
  for (const f of [p.answer, ...p.accept].map(normalize)) {
    out.add(f);
    out.add(`${f}s`);
    out.add(`${f}es`);
    if (f.endsWith('es')) out.add(f.slice(0, -2));
    if (f.endsWith('s')) out.add(f.slice(0, -1));
  }
  return out;
}

export const isCorrect = (p: Puzzle, guess: string): boolean =>
  acceptedForms(p).has(normalize(guess));

/** Optimal string alignment distance, capped: we only care about 0, 1 or more. */
export function editDistance(a: string, b: string): number {
  if (Math.abs(a.length - b.length) > 1) return 2;
  const d: number[][] = Array.from({ length: a.length + 1 }, (_, i) =>
    Array.from({ length: b.length + 1 }, (_, j) =>
      i === 0 ? j : j === 0 ? i : 0
    )
  );
  for (let i = 1; i <= a.length; i++)
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      let v = Math.min(
        d[i - 1]![j]! + 1,
        d[i]![j - 1]! + 1,
        d[i - 1]![j - 1]! + cost
      );
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1])
        v = Math.min(v, d[i - 2]![j - 2]! + 1);
      d[i]![j] = v;
    }
  return d[a.length]![b.length]!;
}

/** Adjacent letters swapped ("gaot") or one letter typed twice ("goatt"). */
const isSlip = (g: string, f: string): boolean => {
  if (g.length === f.length + 1)
    for (let i = 1; i < g.length; i++)
      if (g[i] === g[i - 1] && g.slice(0, i) + g.slice(i + 1) === f)
        return true;
  if (g.length === f.length)
    for (let i = 0; i + 1 < f.length; i++)
      if (g === f.slice(0, i) + f[i + 1]! + f[i]! + f.slice(i + 2) && g !== f)
        return true;
  return false;
};

/**
 * A likely typo of the answer: one letter off for words of 5+ letters, or a
 * swapped / doubled letter for short ones (so "boat" isn't a typo of "goat").
 */
export const isClose = (p: Puzzle, guess: string): boolean => {
  const g = normalize(guess);
  return [p.answer, ...p.accept]
    .map(normalize)
    .some((f) =>
      f.length >= 5 && g.length >= 5
        ? editDistance(g, f) === 1
        : f.length >= 3 && isSlip(g, f)
    );
};

export function start(play: StoredPlay, now: number): StoredPlay {
  return play.startedAt ? play : { ...play, startedAt: now };
}

export function guess(
  p: Puzzle,
  play: StoredPlay,
  raw: string,
  now: number
): { play: StoredPlay; result: 'correct' | 'wrong' | 'close' } {
  if (play.finishedAt) throw new RuleError('DAY_OVER', "Today's word is done");
  const g = normalize(raw);
  if (
    g.length < 2 ||
    raw.length > MAX_GUESS_LENGTH * 2 ||
    g.length > MAX_GUESS_LENGTH
  )
    throw new RuleError('BAD_REQUEST', 'Type one word to guess');
  if (play.attempts.some((a) => a.guess === g))
    throw new RuleError('ALREADY_GUESSED', `You already tried "${g}"`);
  const base = start(play, now);
  if (isCorrect(p, g))
    return {
      play: { ...base, solved: true, finishedAt: now },
      result: 'correct',
    };
  if (isClose(p, g)) return { play: base, result: 'close' };
  const attempts: Attempt[] = [
    ...base.attempts,
    { line: base.heard, kind: 'wrong', guess: g },
  ];
  if (base.heard >= TOTAL_LINES)
    return {
      play: { ...base, attempts, finishedAt: now },
      result: 'wrong',
    };
  return {
    play: { ...base, attempts, heard: base.heard + 1 },
    result: 'wrong',
  };
}

/** Hear the next line without guessing. Costs the same as a wrong guess. */
export function skip(p: Puzzle, play: StoredPlay, now: number): StoredPlay {
  if (play.finishedAt) throw new RuleError('DAY_OVER', "Today's word is done");
  if (play.heard >= p.lines.length)
    throw new RuleError(
      'NO_MORE_LINES',
      "That's the whole conversation. Take your best guess!"
    );
  const base = start(play, now);
  return {
    ...base,
    attempts: [...base.attempts, { line: base.heard, kind: 'skip' }],
    heard: base.heard + 1,
  };
}

export const secondsTaken = (play: StoredPlay): number =>
  play.startedAt && play.finishedAt
    ? Math.max(1, Math.round((play.finishedAt - play.startedAt) / 1000))
    : 0;
