/**
 * Overheard API contract, shared by server, client and the client's mock.
 * The client never receives the hidden word or any line it hasn't unlocked
 * until the day is over for that player.
 */
import type { HeardLine, Kind, Speaker } from './puzzle';

export interface PublicDay {
  dayId: string;
  /** Day #N, counting from launch. */
  number: number;
  /** UTC date key, YYYY-MM-DD. */
  date: string;
  title: string;
  setting: string;
  settingEmoji: string;
  kind: Kind;
  room: string;
  /** Who's talking (names and avatars only). */
  cast: Speaker[];
  totalLines: number;
  /** Line 1, bleeped. Everyone hears it before they start. */
  firstLine: HeardLine;
}

export type DayStatus = 'new' | 'playing' | 'solved' | 'failed';

export interface Attempt {
  /** The line number (1-based) that was the last one heard at the time. */
  line: number;
  kind: 'wrong' | 'skip';
  guess?: string;
}

export interface PlayerState {
  status: DayStatus;
  /** Lines unlocked so far, bleeped (revealed once the day is over). */
  heard: HeardLine[];
  attempts: Attempt[];
  startedAt: string | null;
  finishedAt: string | null;
  score: number | null;
  /** Lines heard when solved, else null. */
  linesUsed: number | null;
}

export interface Reveal {
  answer: string;
  answerEmoji: string;
  /** The whole conversation with the word un-bleeped. */
  lines: HeardLine[];
  aftermath: string;
}

export interface PlayerStats {
  played: number;
  solved: number;
  streak: number;
  maxStreak: number;
  totalScore: number;
  /** Solves by lines used: index 0 = got it on line 1. */
  dist: number[];
}

export interface LeaderRow {
  rank: number;
  username: string;
  score: number;
  seconds: number;
  linesUsed: number;
}

export interface DaySummary {
  players: number;
  solved: number;
  failed: number;
  /** Solvers by lines used: index 0 = line 1. */
  byLines: number[];
  top: LeaderRow[];
  me: LeaderRow | null;
}

export interface TodayResponse {
  status: 'ok';
  serverTime: string;
  day: PublicDay;
  state: PlayerState;
  reveal: Reveal | null;
  summary: DaySummary | null;
  username: string | null;
  stats: PlayerStats | null;
  /** Players who have finished today so far. */
  finishedCount: number;
  nextDayAt: string;
}

export interface StateResponse {
  status: 'ok';
  state: PlayerState;
}

export interface GuessRequest {
  guess: string;
}

export interface GuessResponse {
  status: 'ok';
  /** 'close' = one letter off: free, try again. */
  result: 'correct' | 'wrong' | 'close';
  state: PlayerState;
  reveal: Reveal | null;
  summary: DaySummary | null;
  stats: PlayerStats | null;
}

export interface ShareResponse {
  status: 'ok';
  permalink: string | null;
}

export type ErrorCode =
  | 'UNAUTHENTICATED'
  | 'BAD_REQUEST'
  | 'NOT_FOUND'
  | 'DAY_OVER'
  | 'NO_MORE_LINES'
  | 'ALREADY_GUESSED'
  | 'RATE_LIMITED'
  | 'FEATURE_DISABLED'
  | 'INTERNAL';

export interface ApiErrorBody {
  status: 'error';
  code: ErrorCode;
  message: string;
}
