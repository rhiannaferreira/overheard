import { expect, test } from 'vitest';
import type { PlayerState } from './api';
import {
  editDistance,
  emptyPlay,
  guess,
  isClose,
  isCorrect,
  puzzleForDate,
  RuleError,
  skip,
  toState,
} from './engine';
import { PUZZLES } from './puzzles';
import {
  addDays,
  dayNumber,
  LAUNCH_DATE,
  resultSquares,
  scoreFor,
  shareText,
} from './rules';

const goat = PUZZLES[0]!;

test('days cycle through the puzzles from launch', () => {
  expect(dayNumber(LAUNCH_DATE)).toBe(1);
  expect(puzzleForDate(LAUNCH_DATE).id).toBe(PUZZLES[0]!.id);
  expect(puzzleForDate(addDays(LAUNCH_DATE, PUZZLES.length)).id).toBe(
    PUZZLES[0]!.id
  );
  expect(puzzleForDate(addDays(LAUNCH_DATE, -1)).id).toBe(PUZZLES.at(-1)!.id);
});

test('guesses accept case, punctuation, plurals and listed variants', () => {
  expect(isCorrect(goat, ' Goat! ')).toBe(true);
  expect(isCorrect(goat, 'goats')).toBe(true);
  expect(isCorrect(goat, 'sheep')).toBe(false);
  const mom = PUZZLES.find((p) => p.answer === 'mom')!;
  expect(isCorrect(mom, 'Mum')).toBe(true);
  expect(isCorrect(mom, 'mother')).toBe(true);
  const bangs = PUZZLES.find((p) => p.answer === 'bangs')!;
  expect(isCorrect(bangs, 'bang')).toBe(true);
  expect(isCorrect(bangs, 'fringe')).toBe(true);
  const roomba = PUZZLES.find((p) => p.answer === 'roomba')!;
  expect(isCorrect(roomba, 'robot vacuum')).toBe(true);
});

test('one-letter typos of long words are "close" and cost nothing', () => {
  const lasagna = PUZZLES.find((p) => p.answer === 'lasagna')!;
  expect(editDistance('lasgana', 'lasagna')).toBe(1);
  expect(isClose(lasagna, 'lasgana')).toBe(true);
  expect(isClose(lasagna, 'pizza')).toBe(false);
  expect(isClose(goat, 'boat')).toBe(false); // a real word, not a typo
  expect(isClose(goat, 'goatt')).toBe(true);
  expect(isClose(goat, 'gaot')).toBe(true);
  expect(isClose(goat, 'toga')).toBe(false);
  const r = guess(lasagna, emptyPlay(), 'lasanga', 1000);
  expect(r.result).toBe('close');
  expect(r.play.heard).toBe(1);
  expect(r.play.attempts).toHaveLength(0);
});

test('wrong guesses and skips unlock lines; solving scores by lines heard', () => {
  let p = emptyPlay();
  let r = guess(goat, p, 'dog', 1000);
  expect(r.result).toBe('wrong');
  p = r.play;
  expect(p.heard).toBe(2);
  expect(() => guess(goat, p, 'Dog', 2000)).toThrow(RuleError);
  p = skip(goat, p, 3000);
  expect(p.heard).toBe(3);
  r = guess(goat, p, 'goat', 9000);
  expect(r.result).toBe('correct');
  const s = toState(goat, r.play);
  expect(s.status).toBe('solved');
  expect(s.linesUsed).toBe(3);
  expect(s.score).toBe(scoreFor(3));
  expect(s.heard).toHaveLength(6);
  expect(resultSquares(s)).toBe('🟥⬜🟩⬛⬛⬛');
  expect(() => guess(goat, r.play, 'goat', 9500)).toThrow(RuleError);
});

test('unrevealed lines are never in the state', () => {
  const s = toState(goat, emptyPlay());
  expect(s.heard).toHaveLength(1);
  expect(JSON.stringify(s)).not.toContain('goat');
  expect(JSON.stringify(s)).not.toContain('seating chart');
});

test('a wrong guess on the last line ends the day; you cannot skip past it', () => {
  let p = emptyPlay();
  for (let i = 0; i < 5; i++) p = skip(goat, p, 1000 + i);
  expect(p.heard).toBe(6);
  expect(() => skip(goat, p, 2000)).toThrow(RuleError);
  const r = guess(goat, p, 'llama', 3000);
  const s = toState(goat, r.play);
  expect(s.status).toBe('failed');
  expect(s.score).toBe(0);
  expect(resultSquares(s)).toBe('⬜⬜⬜⬜⬜🟥');
});

test('share text has no spoilers', () => {
  let p = guess(goat, emptyPlay(), 'dog', 1_000).play;
  p = guess(goat, p, 'goat', 43_000).play;
  const s: PlayerState = toState(goat, p);
  const text = shareText({ number: 1 }, s);
  expect(text).toContain('Overheard #1: 2/6');
  expect(text).toContain('🟥🟩⬛⬛⬛⬛');
  expect(text).toContain('0:42');
  expect(text.toLowerCase()).not.toContain('goat');
  expect(text.toLowerCase()).not.toContain('dog');
});
