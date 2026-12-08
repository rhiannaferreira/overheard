import { context, reddit, redis } from '@devvit/web/server';
import { puzzleForDate } from '../../shared/engine';
import { dayNumber } from '../../shared/rules';
import { K } from './store';

export const postTitle = (date: string): string => {
  const p = puzzleForDate(date);
  return `🎧 Overheard #${dayNumber(date)}: ${p.title}. Can you guess the bleeped word?`;
};

/** Create the post for `date` at most once (SET NX claim against races). */
export async function ensureDayPost(
  date: string,
  force = false
): Promise<{ postId: string; created: boolean } | null> {
  if (force) await redis.del(K.post(date));
  const existing = await redis.get(K.post(date));
  if (existing && existing !== 'pending')
    return { postId: existing, created: false };
  const claimed = await redis.set(K.post(date), 'pending', {
    nx: true,
    expiration: new Date(Date.now() + 5 * 60_000),
  });
  if (!claimed) return null;
  try {
    const post = await reddit.submitCustomPost({
      subredditName: context.subredditName,
      title: postTitle(date),
      postData: { date },
      textFallback: {
        text: `Today's Overheard: ${puzzleForDate(date).title}. One word keeps getting bleeped. Open this post in the Reddit app or on new Reddit to play.`,
      },
    });
    await redis.set(K.post(date), post.id);
    try {
      await ensureScoreThread(post.id, date);
    } catch (e) {
      console.error('pinned comment failed', e);
    }
    return { postId: post.id, created: true };
  } catch (e) {
    await redis.del(K.post(date));
    throw e;
  }
}

export const scoreThreadText = (date: string): string =>
  [
    `🎧 **Overheard #${dayNumber(date)}: scores go here.**`,
    '',
    'Tap **Share** in the game when you finish, and your result is posted as a reply to this comment.',
    '',
    'Which line gave it away for you? What was your best wrong guess? Talk about it in the replies, but please put the word itself in spoiler tags: >!like this!<',
  ].join('\n');

/**
 * The app's one pinned comment on a post. Players' results are posted as
 * replies to it (never as top-level comments), per the Devvit rules.
 */
export async function ensureScoreThread(
  postId: string,
  date: string
): Promise<string> {
  const existing = await redis.get(K.pin(postId));
  if (existing && existing !== 'pending') return existing;
  const claimed = await redis.set(K.pin(postId), 'pending', {
    nx: true,
    expiration: new Date(Date.now() + 60_000),
  });
  if (!claimed) {
    // Someone else is creating it right now.
    await new Promise((r) => setTimeout(r, 1500));
    const now = await redis.get(K.pin(postId));
    if (now && now !== 'pending') return now;
    throw new Error('score thread is being created');
  }
  try {
    const comment = await reddit.submitComment({
      id: postId as `t3_${string}`,
      text: scoreThreadText(date),
      runAs: 'APP',
    });
    try {
      await comment.distinguish(true);
    } catch (e) {
      console.error('could not pin the score comment', e);
    }
    await redis.set(K.pin(postId), comment.id);
    return comment.id;
  } catch (e) {
    await redis.del(K.pin(postId));
    throw e;
  }
}
