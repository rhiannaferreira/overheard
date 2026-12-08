import { StrictMode, useEffect, useState, type MouseEvent } from 'react';
import { createRoot } from 'react-dom/client';
import { requestExpandedMode } from '@devvit/web/client';
import type { TodayResponse } from '../shared/api';
import { TOTAL_LINES } from '../shared/rules';
import './styles/global.css';
import { api } from './api';
import { Bleep, Logo } from './components/Bits';
import { Conversation } from './components/Conversation';

/** Inline feed view: today's first line and a button into the full game. */
function Splash() {
  const [data, setData] = useState<TodayResponse | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    api.today().then(setData, () => setFailed(true));
  }, []);

  const open = (e: MouseEvent<HTMLButtonElement>) => {
    try {
      requestExpandedMode(e.nativeEvent, 'game');
    } catch {
      // Outside Reddit (local dev): open the game page directly.
      window.location.href = `game.html${window.location.search}`;
    }
  };

  if (failed)
    return (
      <div className="oh-loading">
        <p>Couldn't load today's conversation. Pull to refresh.</p>
      </div>
    );
  if (!data)
    return (
      <div className="oh-loading">
        <Bleep n={5} big />
      </div>
    );

  const day = data.day;
  const st = data.state;
  const done = st.status === 'solved' || st.status === 'failed';
  return (
    <main className="oh-splash">
      <div className="oh-top">
        <Logo />
        <span className="oh-chip">No. {day.number}</span>
      </div>
      <h1 className="oh-splash__title">{day.title}</h1>
      <div className="oh-splash__conv">
        <Conversation
          day={day}
          lines={[day.firstLine]}
          attempts={[]}
          locked={TOTAL_LINES - 1}
        />
      </div>
      <div className="oh-splash__foot">
        <button className="oh-btn oh-btn--primary oh-btn--wide" onClick={open}>
          {done
            ? st.status === 'solved'
              ? `Solved on line ${st.linesUsed} · See results`
              : 'See the word'
            : st.status === 'playing'
              ? 'Keep listening'
              : 'Guess the bleeped word'}
        </button>
        <p className="oh-muted oh-center">
          {data.finishedCount > 0
            ? `${data.finishedCount.toLocaleString()} listeners played today`
            : 'One word, six lines, new every day'}
        </p>
      </div>
    </main>
  );
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Splash />
  </StrictMode>
);
