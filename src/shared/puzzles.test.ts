import { describe, expect, test } from 'vitest';
import { acceptedForms, isCorrect, publicDay, reveal } from './engine';
import { segment } from './puzzle';
import { PUZZLES } from './puzzles';
import { addDays, LAUNCH_DATE, normalize, TOTAL_LINES } from './rules';

const bleeped = (text: string) =>
  [...text.matchAll(/\[([^\]]+)\]/g)].map((m) => m[1]!);
const unbleeped = (text: string) => text.replace(/\[[^\]]+\]/g, ' ');

test('there are at least two weeks of puzzles, all unique', () => {
  expect(PUZZLES.length).toBeGreaterThanOrEqual(14);
  expect(new Set(PUZZLES.map((p) => p.id)).size).toBe(PUZZLES.length);
  expect(new Set(PUZZLES.map((p) => p.answer)).size).toBe(PUZZLES.length);
});

describe.each(PUZZLES.map((p) => [p.id, p] as const))('%s', (_, p) => {
  test(`has ${TOTAL_LINES} lines and line 1 has the bleep`, () => {
    expect(p.lines).toHaveLength(TOTAL_LINES);
    expect(bleeped(p.lines[0]![1]).length).toBeGreaterThan(0);
  });

  test('every speaker exists', () => {
    for (const [who] of p.lines) expect(p.speakers[who]).toBeDefined();
    if (p.owner) expect(p.speakers[p.owner]).toBeDefined();
    if (p.kind === 'texts') expect(p.owner).toBeDefined();
  });

  test('every bleep is the answer (or a plural of it)', () => {
    for (const [, text] of p.lines)
      for (const w of bleeped(text)) expect(isCorrect(p, w)).toBe(true);
  });

  test('the answer is never said out loud', () => {
    const forms = [...acceptedForms(p)].filter(
      (f) => f === normalize(p.answer) || f.startsWith(normalize(p.answer))
    );
    for (const [, text] of p.lines) {
      const words = unbleeped(text)
        .toLowerCase()
        .split(/[^a-z]+/)
        .filter(Boolean);
      for (const w of words) expect(forms).not.toContain(w);
    }
  });

  test('the answer is lowercase and has a reveal', () => {
    expect(p.answer).toBe(p.answer.toLowerCase());
    expect(p.aftermath.length).toBeGreaterThan(10);
    expect(p.answerEmoji).toBeTruthy();
  });
});

test('public data never contains the answer or later lines', () => {
  for (let i = 0; i < PUZZLES.length; i++) {
    const date = addDays(LAUNCH_DATE, i);
    const day = publicDay(date);
    const json = JSON.stringify(day).toLowerCase();
    const p = PUZZLES[i]!;
    expect(json).not.toContain(`"${p.answer}`);
    expect(json).not.toContain(p.answer);
    for (const [, text] of p.lines.slice(1))
      expect(json).not.toContain(unbleeped(text).slice(0, 30).toLowerCase());
  }
});

test('segments bleep only the word and keep its letter count', () => {
  expect(segment('THE [BRAKE]. THE [BRAKE]!', false)).toEqual([
    { t: 'text', v: 'THE ' },
    { t: 'bleep', n: 5 },
    { t: 'text', v: '. THE ' },
    { t: 'bleep', n: 5 },
    { t: 'text', v: '!' },
  ]);
  expect(reveal(PUZZLES[0]!).lines[0]!.segments).toContainEqual({
    t: 'word',
    v: 'goat',
  });
});
