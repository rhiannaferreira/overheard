import { Hono, type Context } from 'hono';
import type { ContentfulStatusCode } from 'hono/utils/http-status';
import { context, reddit, redis } from '@devvit/web/server';
import type {
  ApiErrorBody,
  GuessRequest,
  GuessResponse,
  ShareResponse,
  StateResponse,
  TodayResponse,
} from '../../shared/api';
import {
  emptyPlay,
  guess,
  publicDay,
  puzzleForDate,
  reveal,
  RuleError,
  skip,
  start,
  toState,
} from '../../shared/engine';
import { dateKey, nextDayAt, shareText } from '../../shared/rules';
import {
  AppError,
  finishedCount,
  getViewer,
  K,
  loadPlay,
  readStats,
  recordFinish,
  requireViewer,
  savePlay,
  summary,
} from '../core/store';
import { ensureScoreThread } from '../core/posts';

export const api = new Hono();

const handle =
  (fn: (c: Context) => Promise<Response>) =>
  async (c: Context): Promise<Response> => {
    try {
      return await fn(c);
    } catch (e) {
      if (e instanceof AppError)
        return c.json<ApiErrorBody>(
          { status: 'error', code: e.code, message: e.message },
          e.httpStatus as ContentfulStatusCode
        );
      if (e instanceof RuleError)
        return c.json<ApiErrorBody>(
          { status: 'error', code: e.code, message: e.message },
          400
        );
      console.error(`Unhandled error on ${c.req.method} ${c.req.path}:`, e);
      return c.json<ApiErrorBody>(
        { status: 'error', code: 'INTERNAL', message: 'Something went wrong' },
        500
      );
    }
  };

/**
 * The day a request is about. Posts carry their date in postData so an old
 * post keeps its own puzzle; otherwise it's today's (UTC).
 */
const dayDate = (now: number): string => {
  const d = context.postData?.date;
  return typeof d === 'string' &&
    /^\d{4}-\d{2}-\d{2}$/.test(d) &&
    d <= dateKey(now)
    ? d
    : dateKey(now);
};

/** One request at a time per player and day, so double taps can't double-count. */
async function withLock<T>(key: string, fn: () => Promise<T>): Promise<T> {
  const lock = `${key}:lock`;
  const ok = await redis.set(lock, '1', {
    nx: true,
    expiration: new Date(Date.now() + 10_000),
  });
  if (!ok) throw new AppError('RATE_LIMITED', 'One guess at a time!');
  try {
    return await fn();
  } finally {
    await redis.del(lock);
  }
}

api.get(
  '/day/today',
  handle(async (c) => {
    const now = Date.now();
    const date = dayDate(now);
    const pz = puzzleForDate(date);
    const viewer = await getViewer();
    const play = viewer ? await loadPlay(date, viewer.userId) : emptyPlay();
    const over = play.finishedAt !== null;
    return c.json<TodayResponse>({
      status: 'ok',
      serverTime: new Date(now).toISOString(),
      day: publicDay(date),
      state: toState(pz, play),
      reveal: over ? reveal(pz) : null,
      summary: over ? await summary(date, viewer?.userId ?? null) : null,
      username: viewer?.username ?? null,
      stats: viewer ? await readStats(viewer.userId, dateKey(now)) : null,
      finishedCount: await finishedCount(date),
      nextDayAt: nextDayAt(now),
    });
  })
);

/** Starts the player's clock. Safe to call more than once. */
api.post(
  '/day/start',
  handle(async (c) => {
    const now = Date.now();
    const date = dayDate(now);
    const viewer = await requireViewer();
    const pz = puzzleForDate(date);
    let play = await loadPlay(date, viewer.userId);
    if (!play.startedAt) {
      play = start(play, now);
      await savePlay(date, viewer.userId, play);
    }
    return c.json<StateResponse>({ status: 'ok', state: toState(pz, play) });
  })
);

/** Hear the next line without guessing. */
api.post(
  '/day/skip',
  handle(async (c) => {
    const now = Date.now();
    const date = dayDate(now);
    const viewer = await requireViewer();
    const pz = puzzleForDate(date);
    const play = await withLock(K.play(date, viewer.userId), async () => {
      const next = skip(pz, await loadPlay(date, viewer.userId), now);
      await savePlay(date, viewer.userId, next);
      return next;
    });
    return c.json<StateResponse>({ status: 'ok', state: toState(pz, play) });
  })
);

api.post(
  '/day/guess',
  handle(async (c) => {
    const now = Date.now();
    const date = dayDate(now);
    const viewer = await requireViewer();
    let body: Partial<GuessRequest> = {};
    try {
      body = (await c.req.json()) as Partial<GuessRequest>;
    } catch {
      // handled below
    }
    if (typeof body.guess !== 'string')
      throw new AppError('BAD_REQUEST', 'Type a word first');
    const word = body.guess;
    const pz = puzzleForDate(date);
    const res = await withLock(K.play(date, viewer.userId), async () => {
      const r = guess(pz, await loadPlay(date, viewer.userId), word, now);
      await savePlay(date, viewer.userId, r.play);
      if (r.play.finishedAt) await recordFinish(date, viewer, r.play);
      return r;
    });
    const over = res.play.finishedAt !== null;
    return c.json<GuessResponse>({
      status: 'ok',
      result: res.result,
      state: toState(pz, res.play),
      reveal: over ? reveal(pz) : null,
      summary: over ? await summary(date, viewer.userId) : null,
      stats: over ? await readStats(viewer.userId, dateKey(now)) : null,
    });
  })
);

/**
 * Posts the spoiler-free result as the player's reply under the app's pinned
 * score comment (never top-level). Once per day.
 */
api.post(
  '/day/share',
  handle(async (c) => {
    const now = Date.now();
    const date = dayDate(now);
    const viewer = await requireViewer();
    const pz = puzzleForDate(date);
    const play = await loadPlay(date, viewer.userId);
    if (!play.finishedAt)
      throw new AppError('BAD_REQUEST', 'Finish the puzzle before sharing');
    const postId = context.postId;
    if (!postId) throw new AppError('NOT_FOUND', 'No post to comment on');
    const guard = K.shared(date, viewer.userId);
    if (!(await redis.set(guard, '1', { nx: true })))
      throw new AppError('RATE_LIMITED', 'You already shared today');
    try {
      const parent = await ensureScoreThread(postId, date);
      const comment = await reddit.submitComment({
        id: parent as `t1_${string}`,
        text: shareText(publicDay(date), toState(pz, play)),
        runAs: 'USER',
      });
      let permalink: string | null = null;
      try {
        permalink = comment.permalink;
      } catch {
        permalink = null;
      }
      return c.json<ShareResponse>({ status: 'ok', permalink });
    } catch (e) {
      await redis.del(guard);
      console.error('share failed', e);
      throw new AppError(
        'FEATURE_DISABLED',
        'Reddit did not allow that comment'
      );
    }
  })
);
