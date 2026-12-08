import { context, reddit, redis } from '@devvit/web/server';
import type {
  DaySummary,
  ErrorCode,
  LeaderRow,
  PlayerStats,
} from '../../shared/api';
import { emptyPlay, secondsTaken, type StoredPlay } from '../../shared/engine';
import { addDays, scoreFor, TOTAL_LINES } from '../../shared/rules';

export class AppError extends Error {
  constructor(
    readonly code: ErrorCode,
    message: string,
    readonly httpStatus = code === 'UNAUTHENTICATED'
      ? 401
      : code === 'NOT_FOUND'
        ? 404
        : code === 'INTERNAL'
          ? 500
          : code === 'RATE_LIMITED'
            ? 429
            : 400
  ) {
    super(message);
  }
}

export interface Viewer {
  userId: string;
  username: string;
}

export const K = {
  play: (date: string, uid: string) => `overheard:play:${date}:${uid}`,
  meta: (date: string, uid: string) => `overheard:meta:${date}:${uid}`,
  board: (date: string) => `overheard:board:${date}`,
  day: (date: string) => `overheard:day:${date}`,
  player: (uid: string) => `overheard:player:${uid}`,
  names: 'overheard:names',
  post: (date: string) => `overheard:post:${date}`,
  pin: (postId: string) => `overheard:pin:${postId}`,
  shared: (date: string, uid: string) => `overheard:shared:${date}:${uid}`,
};

export async function getViewer(): Promise<Viewer | null> {
  const { userId } = context;
  if (!userId) return null;
  let username = context.username;
  if (!username) {
    try {
      username = await reddit.getCurrentUsername();
    } catch {
      username = undefined;
    }
  }
  return { userId, username: username ?? 'listener' };
}

export async function requireViewer(): Promise<Viewer> {
  const v = await getViewer();
  if (!v) throw new AppError('UNAUTHENTICATED', 'Log in to Reddit to play');
  return v;
}

export async function loadPlay(date: string, uid: string): Promise<StoredPlay> {
  const raw = await redis.get(K.play(date, uid));
  if (!raw) return emptyPlay();
  try {
    return { ...emptyPlay(), ...(JSON.parse(raw) as Partial<StoredPlay>) };
  } catch {
    return emptyPlay();
  }
}

export async function savePlay(
  date: string,
  uid: string,
  p: StoredPlay
): Promise<void> {
  await redis.set(K.play(date, uid), JSON.stringify(p));
}

/**
 * Leaderboard order: higher score first, then faster. Packed into one ZSET
 * score: score * 1e6 - seconds (seconds are capped below 1e6).
 */
const packed = (score: number, seconds: number) =>
  score * 1_000_000 - Math.min(seconds, 999_999);

/** Called once, when a player's day ends. */
export async function recordFinish(
  date: string,
  viewer: Viewer,
  p: StoredPlay
): Promise<void> {
  const secs = secondsTaken(p);
  const score = p.solved ? scoreFor(p.heard) : 0;
  await redis.hSet(K.names, { [viewer.userId]: viewer.username });
  await redis.hIncrBy(K.day(date), 'players', 1);
  if (p.solved) {
    await redis.hIncrBy(K.day(date), 'solved', 1);
    await redis.hIncrBy(K.day(date), `lines${p.heard}`, 1);
    await redis.zAdd(K.board(date), {
      member: viewer.userId,
      score: packed(score, secs),
    });
    await redis.hSet(K.meta(date, viewer.userId), {
      score: String(score),
      seconds: String(secs),
      linesUsed: String(p.heard),
    });
  } else {
    await redis.hIncrBy(K.day(date), 'failed', 1);
  }

  // stats + streak (a streak counts consecutive days solved)
  const pk = K.player(viewer.userId);
  await redis.hIncrBy(pk, 'played', 1);
  await redis.hIncrBy(pk, 'totalScore', score);
  if (p.solved) {
    await redis.hIncrBy(pk, 'solved', 1);
    await redis.hIncrBy(pk, `d${p.heard}`, 1);
    const [last, cur, max] = await redis.hMGet(pk, [
      'lastSolved',
      'streak',
      'maxStreak',
    ]);
    const streak = last === addDays(date, -1) ? Number(cur ?? 0) + 1 : 1;
    await redis.hSet(pk, {
      lastSolved: date,
      streak: String(streak),
      maxStreak: String(Math.max(streak, Number(max ?? 0))),
    });
  } else {
    await redis.hSet(pk, { streak: '0' });
  }
}

const LINE_KEYS = Array.from({ length: TOTAL_LINES }, (_, i) => i + 1);

export async function readStats(
  uid: string,
  today: string
): Promise<PlayerStats> {
  const fields = [
    'played',
    'solved',
    'streak',
    'maxStreak',
    'totalScore',
    'lastSolved',
    ...LINE_KEYS.map((n) => `d${n}`),
  ];
  const v = await redis.hMGet(K.player(uid), fields);
  const [played, solved, streak, maxStreak, totalScore, last] = v;
  const alive = last === today || last === addDays(today, -1);
  return {
    played: Number(played ?? 0),
    solved: Number(solved ?? 0),
    streak: alive ? Number(streak ?? 0) : 0,
    maxStreak: Number(maxStreak ?? 0),
    totalScore: Number(totalScore ?? 0),
    dist: LINE_KEYS.map((_, i) => Number(v[6 + i] ?? 0)),
  };
}

export async function finishedCount(date: string): Promise<number> {
  return Number((await redis.hGet(K.day(date), 'players')) ?? 0);
}

const BOARD_SIZE = 10;

async function rowFor(
  date: string,
  uid: string,
  rank: number,
  names: Record<string, string>
): Promise<LeaderRow> {
  const meta = await redis.hGetAll(K.meta(date, uid));
  return {
    rank,
    username: names[uid] ?? 'listener',
    score: Number(meta.score ?? 0),
    seconds: Number(meta.seconds ?? 0),
    linesUsed: Number(meta.linesUsed ?? 0),
  };
}

export async function summary(
  date: string,
  viewerId: string | null
): Promise<DaySummary> {
  const day = await redis.hGetAll(K.day(date));
  const members = await redis.zRange(K.board(date), 0, BOARD_SIZE - 1, {
    by: 'rank',
    reverse: true,
  });
  const ids = [
    ...members.map((m) => m.member),
    ...(viewerId ? [viewerId] : []),
  ];
  const nameList = ids.length ? await redis.hMGet(K.names, ids) : [];
  const names: Record<string, string> = {};
  ids.forEach((id, i) => {
    const n = nameList[i];
    if (n) names[id] = n;
  });
  const top = await Promise.all(
    members.map((m, i) => rowFor(date, m.member, i + 1, names))
  );
  let me: LeaderRow | null =
    top.find((_, i) => members[i]?.member === viewerId) ?? null;
  if (!me && viewerId) {
    const s = await redis.zScore(K.board(date), viewerId);
    if (s !== undefined && s !== null) {
      const better = await redis.zRange(K.board(date), s + 0.5, 1e15, {
        by: 'score',
      });
      me = await rowFor(date, viewerId, better.length + 1, names);
    }
  }
  return {
    players: Number(day.players ?? 0),
    solved: Number(day.solved ?? 0),
    failed: Number(day.failed ?? 0),
    byLines: LINE_KEYS.map((n) => Number(day[`lines${n}`] ?? 0)),
    top,
    me,
  };
}
