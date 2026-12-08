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
    return { postId: post.id, created: true };
  } catch (e) {
    await redis.del(K.post(date));
    throw e;
  }
}
