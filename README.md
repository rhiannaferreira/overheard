# Overheard: a daily word game for Reddit

A daily word puzzle for Reddit, built on Devvit Web (React, Hono, Redis). The Devvit app name is `overheard-daily`.

**How it plays.** You're listening in on a conversation (a group chat, a family dinner, a driving lesson), and the same word keeps getting bleeped. At first you hear only one line: "I can't believe Steph brought the ▮▮▮▮ to the wedding." Each bar in the bleep is a letter. Guess the word. Every wrong guess plays the next line of the conversation, with more context. There are six lines, and the fewer you need, the more points you get (100 on line 1, then 80, 60, 45, 30 and 20). Stuck? You can skip ahead to the next line, which costs the same as a wrong guess. Plurals and listed alternatives count ("mum" for "mom"), and an obvious typo gets a free retry. Everyone gets the same conversation each day, and the result you share in the comments has no spoilers:

```
🎧 Overheard #1: 3/6
🟥⬜🟩⬛⬛⬛
60 pts · ⏱ 0:48 · Ear to the wall
```

Each conversation looks like the place it was overheard: an iMessage-style group chat or text thread (you're reading someone's phone, so their messages are on the right), a Slack channel, or a live recording transcript with a REC light. The design is dark and minimal so the words come first, and the only loud thing on screen is the bleep. Under the guess box, letter slots fill in as you type.

After the day ends for you, you see the word, the whole conversation un-bleeped, what happened next, how everyone else did by lines needed, the day's top 10, your streak and your own line-by-line stats.

## Comments

When a day's post goes up, the app adds one pinned comment to it ("scores go here"). Tapping **Share** in the game posts your spoiler-free result as a reply to that pinned comment, never as a top-level comment, as the [Devvit rules](https://developers.reddit.com/docs/devvit_rules) require. The pinned comment asks players which line gave it away and what their best wrong guess was, so the replies become a conversation about the story rather than a list of the same word.

## The puzzles

There are 16 hand-written conversations in `src/shared/puzzles.ts`, and day N plays puzzle `(N - 1) % 16`. Each one starts ambiguous and ends near-certain. `src/shared/puzzles.test.ts` checks every puzzle:

- it has exactly 6 lines, and line 1 contains the bleep;
- every bleeped word is the answer (or its plural);
- the answer is never said out loud in any line;
- what the client gets before playing has no answer and no later lines.

To add a day, add an entry to `PUZZLES` and run `npm test`.

## Putting it on Reddit

```bash
npm ci
npx devvit login            # opens a browser to sign in to Reddit
npm run deploy              # type check, lint, tests, then devvit upload
npm run dev                 # devvit playtest: installs on your test subreddit and hot-reloads
```

Installing the app posts today's puzzle automatically. To post it again by hand, open the subreddit's menu (as a moderator) and pick **Overheard: post today's word**.

## Running it locally

```bash
npm ci
npx vite --config src/client/vite.mock.config.ts   # mock data, http://localhost:5174/game.html
npm test                                            # puzzle checks, rules, API
npx tsc --build && npm run lint && npm run build    # checks + Devvit build
npm run dev                                         # devvit playtest on a test subreddit
```

Use `npm ci`, not `npm install`: the lock file pins Devvit package versions that work with `@devvit/test`.

On the mock server, `?day=3` opens day #3 and the **Mock** button switches days or resets progress. `/splash.html` is the inline feed view.

## Layout

```
src/shared/   puzzle.ts (model), puzzles.ts (content), rules.ts (dates, scoring, share text), engine.ts (game rules), api.ts (contract)
src/server/   routes/api.ts (/api/day/today|start|guess|skip|share), routes/internal.ts (daily post, menu), core/posts.ts (daily post + pinned score comment), core/store.ts (Redis)
src/client/   App.tsx (intro, play, results), splash.tsx (feed view), components/ (Conversation, Bits), api/ (http + mock)
```

The server never sends the word or any line a player hasn't unlocked until their day is over. The production client bundle contains no puzzle data, because only `rules.ts` is shared with it, and the mock and its puzzle list are dead code outside dev.

A new post goes up just after midnight UTC (turn it off in the app's subreddit settings). Moderators also get "post today's word" and "repost today's word" menu items.
