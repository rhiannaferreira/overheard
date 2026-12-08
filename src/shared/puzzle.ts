/**
 * The puzzle model. Each day is one conversation in which the same word keeps
 * getting bleeped. In line text, the hidden word is written in square
 * brackets, e.g. "She brought the [goat] to the wedding". The brackets hold
 * the exact form spoken on that line ("goat", "goats", "Goat").
 */

export interface Speaker {
  name: string;
  /** Avatar emoji. */
  avatar: string;
  /** Bubble accent, any CSS color. */
  color: string;
}

/** Where the conversation is overheard; decides how it's drawn. */
export type Kind = 'group' | 'texts' | 'slack' | 'live';

export interface Puzzle {
  id: string;
  kind: Kind;
  /** Chat name, other person in a text thread, Slack channel or recording label. */
  room: string;
  /** Whose phone we're reading: their messages sit on the right. */
  owner?: string;
  /** Short headline, safe to show before playing (never names the word). */
  title: string;
  /** Where we're listening in: "Group chat · Wedding Squad 💍". */
  setting: string;
  settingEmoji: string;
  /** The hidden word, lowercase, singular. */
  answer: string;
  /** Other spellings or names that count as correct (plurals are automatic). */
  accept: readonly string[];
  /** Shown with the answer once the day is over. */
  answerEmoji: string;
  speakers: Readonly<Record<string, Speaker>>;
  /** [speaker id, text]. Line 1 is always heard; the rest unlock one by one. */
  lines: readonly (readonly [string, string])[];
  /** One last line after the reveal: what happened next. */
  aftermath: string;
}

/** A piece of a line as sent to players. */
export type Segment =
  | { t: 'text'; v: string }
  /** A bleep covering `n` letters. */
  | { t: 'bleep'; n: number }
  /** The hidden word, only after the day is over for that player. */
  | { t: 'word'; v: string };

export interface HeardLine {
  speaker: Speaker;
  /** Sent by the phone's owner (drawn on the right). */
  me: boolean;
  segments: Segment[];
}

/** Splits "a [goat] b" into segments; bleeps the word unless `reveal`. */
export function segment(text: string, reveal: boolean): Segment[] {
  const out: Segment[] = [];
  const re = /\[([^\]]+)\]/g;
  let last = 0;
  for (let m = re.exec(text); m; m = re.exec(text)) {
    if (m.index > last) out.push({ t: 'text', v: text.slice(last, m.index) });
    const word = m[1]!;
    out.push(
      reveal
        ? { t: 'word', v: word }
        : { t: 'bleep', n: word.replace(/[^a-z]/gi, '').length }
    );
    last = m.index + m[0].length;
  }
  if (last < text.length) out.push({ t: 'text', v: text.slice(last) });
  return out;
}
