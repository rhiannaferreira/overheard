import { StrictMode, useEffect, useState, type MouseEvent } from 'react';
import { createRoot } from 'react-dom/client';
import { requestExpandedMode } from '@devvit/web/client';
import type { TodayResponse } from '../shared/api';
import { resultSquares } from '../shared/rules';
import './styles/global.css';
import { api } from './api';
import { Bleep, Bubble, Logo } from './components/Bits';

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
        <p>Couldn't load today's puzzle. Pull to refresh.</p>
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
        <Logo sub={`#${day.number}`} />
        <span className="oh-chip">
          {day.cast.map((c) => c.avatar).join(' ')}
        </span>
      </div>
      <div>
        <span className="oh-scene__where">
          <span aria-hidden>📍</span> {day.setting}
        </span>
        <h1 className="oh-splash__title">{day.title}</h1>
      </div>
      <div className="oh-splash__line">
        <Bubble line={day.firstLine} index={0} />
      </div>
      <p className="oh-splash__q">
        {done ? (
          <span className="oh-splash__squares">{resultSquares(st)}</span>
        ) : (
          <>
            One word keeps getting bleeped. Each wrong guess plays another line.
            Can you get it in one?
          </>
        )}
      </p>
      <div className="oh-splash__foot">
        <button className="oh-btn oh-btn--hot oh-btn--wide" onClick={open}>
          {done
            ? st.status === 'solved'
              ? `Got it: ${st.score} pts · See results`
              : 'See the word'
            : st.status === 'playing'
              ? 'Keep listening 🎧'
              : 'Start listening 🎧'}
        </button>
        <p className="oh-muted oh-center">
          {data.finishedCount > 0
            ? `${data.finishedCount.toLocaleString()} listeners have played today`
            : 'Be the first to crack it'}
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
