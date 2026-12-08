/**
 * Puzzle-free rules: dates, scoring, guess normalizing and share text.
 * Safe to bundle into the client (it holds no answers). Anything that needs
 * the puzzle list lives in engine.ts, which only the server and the mock use.
 */
import type { PlayerState, PublicDay } from './api';

/** Day #1 is this UTC date. */
export const LAUNCH_DATE = '2026-12-08';

export const TOTAL_LINES = 6;
/** Points by the number of lines heard when you got it. */
export const SCORES: readonly number[] = [100, 80, 60, 45, 30, 20];
export const MAX_GUESS_LENGTH = 24;

const DAY = 86_400_000;

export const dateKey = (ms: number): string =>
  new Date(ms).toISOString().slice(0, 10);

export const isDateKey = (s: string): boolean =>
  /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(`${s}T00:00:00Z`));

export const dayNumber = (date: string): number =>
  Math.round(
    (Date.parse(`${date}T00:00:00Z`) - Date.parse(`${LAUNCH_DATE}T00:00:00Z`)) /
      DAY
  ) + 1;

export const addDays = (date: string, n: number): string =>
  dateKey(Date.parse(`${date}T00:00:00Z`) + n * DAY);

export const nextDayAt = (now: number): string =>
  new Date(Math.floor(now / DAY) * DAY + DAY).toISOString();

export const scoreFor = (linesUsed: number): number =>
  SCORES[Math.min(Math.max(linesUsed, 1), TOTAL_LINES) - 1]!;

/** Lowercase letters only: "Roomba!" → "roomba", "brake pedal" → "brakepedal". */
export const normalize = (s: string): string =>
  s
    .normalize('NFKD')
    .toLowerCase()
    .replace(/[^a-z]/g, '');

export const rankTitle = (linesUsed: number | null): string =>
  linesUsed === null
    ? 'Missed it'
    : (
        [
          'Super hearing',
          'Professional eavesdropper',
          'Ear to the wall',
          'Nosy neighbor',
          'Half listening',
          'Just tuned in',
        ] as const
      )[linesUsed - 1]!;

export const formatSeconds = (s: number): string =>
  `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

export const secondsBetween = (
  from: string | null,
  to: string | null
): number =>
  from && to
    ? Math.max(1, Math.round((Date.parse(to) - Date.parse(from)) / 1000))
    : 0;

/** One square per line: 🟥 wrong guess, ⏭️ skipped, 🟩 got it, ⬛ never heard. */
export function resultSquares(state: PlayerState): string {
  const sq: string[] = state.attempts.map((a) =>
    a.kind === 'wrong' ? '🟥' : '⬜'
  );
  if (state.status === 'solved') sq.push('🟩');
  while (sq.length < TOTAL_LINES) sq.push('⬛');
  return sq.slice(0, TOTAL_LINES).join('');
}

/** Spoiler-free share text. */
export function shareText(
  day: Pick<PublicDay, 'number'>,
  state: PlayerState
): string {
  const solved = state.status === 'solved';
  const secs = secondsBetween(state.startedAt, state.finishedAt);
  const head = solved
    ? `🎧 Overheard #${day.number}: ${state.linesUsed}/${TOTAL_LINES}`
    : `🎧 Overheard #${day.number}: X/${TOTAL_LINES}`;
  const tail = solved
    ? `${state.score} pts · ⏱ ${formatSeconds(secs)} · ${rankTitle(state.linesUsed)}`
    : `Missed it · ⏱ ${formatSeconds(secs)}`;
  return `${head}\n${resultSquares(state)}\n${tail}`;
}
