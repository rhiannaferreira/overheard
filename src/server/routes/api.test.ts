import { expect } from 'vitest';
import { createDevvitTest } from '@devvit/test/server/vitest';
import type {
  ApiErrorBody,
  GuessResponse,
  StateResponse,
  TodayResponse,
} from '../../shared/api';
import { puzzleForDate } from '../../shared/engine';
import { dateKey, scoreFor } from '../../shared/rules';
import { api } from './api';

const test = createDevvitTest({ settings: { autoPost: true } });

const json = async <T>(r: Response): Promise<T> => (await r.json()) as T;
const post = (path: string, body: unknown = {}) =>
  api.request(path, {
    method: 'POST',
    body: JSON.stringify(body),
    headers: { 'Content-Type': 'application/json' },
  });

test('a full day: listen, miss, skip, solve, leaderboard, no early leaks', async () => {
  const pz = puzzleForDate(dateKey(Date.now()));
  const today = await json<TodayResponse>(await api.request('/day/today'));
  expect(today.status).toBe('ok');
  expect(today.state.status).toBe('new');
  expect(today.state.heard).toHaveLength(1);
  expect(today.reveal).toBeNull();
  // the word and the locked lines are nowhere in the response
  const raw = JSON.stringify(today).toLowerCase();
  expect(raw).not.toContain(pz.answer);
  expect(raw).not.toContain(pz.aftermath.slice(0, 20).toLowerCase());

  const started = await json<StateResponse>(await post('/day/start'));
  expect(started.state.status).toBe('playing');

  const miss = await json<GuessResponse>(
    await post('/day/guess', { guess: 'zzzqx' })
  );
  expect(miss.result).toBe('wrong');
  expect(miss.state.heard).toHaveLength(2);
  expect(miss.reveal).toBeNull();
  expect(JSON.stringify(miss).toLowerCase()).not.toContain(pz.answer);

  const again = await post('/day/guess', { guess: 'ZZZQX' });
  expect(again.status).toBe(400);
  expect((await json<ApiErrorBody>(again)).code).toBe('ALREADY_GUESSED');

  const skipped = await json<StateResponse>(await post('/day/skip'));
  expect(skipped.state.heard).toHaveLength(3);

  const hit = await json<GuessResponse>(
    await post('/day/guess', { guess: pz.answer.toUpperCase() })
  );
  expect(hit.result).toBe('correct');
  expect(hit.state.status).toBe('solved');
  expect(hit.state.score).toBe(scoreFor(3));
  expect(hit.reveal?.answer).toBe(pz.answer);
  expect(hit.reveal?.lines).toHaveLength(6);
  expect(hit.summary?.solved).toBe(1);
  expect(hit.summary?.byLines[2]).toBe(1);
  expect(hit.summary?.top[0]?.score).toBe(scoreFor(3));
  expect(hit.stats?.solved).toBe(1);
  expect(hit.stats?.streak).toBe(1);
  expect(hit.stats?.dist[2]).toBe(1);

  const over = await post('/day/guess', { guess: pz.answer });
  expect((await json<ApiErrorBody>(over)).code).toBe('DAY_OVER');

  const after = await json<TodayResponse>(await api.request('/day/today'));
  expect(after.state.status).toBe('solved');
  expect(after.reveal?.answer).toBe(pz.answer);
  expect(after.finishedCount).toBe(1);
});

test('rejects bad guesses', async () => {
  expect((await post('/day/guess', {})).status).toBe(400);
  expect((await post('/day/guess', { guess: '!' })).status).toBe(400);
  expect((await post('/day/guess', { guess: 'x'.repeat(80) })).status).toBe(
    400
  );
});
