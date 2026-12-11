import { useState } from 'react';
import { RollProvider, type HistoryAdapter } from '@dicecaster/react';
import { DiceRoller, DieIcon } from './components/DiceRoller.js';
import { ResultDisplay } from './components/ResultDisplay.js';
import { RollHistory } from './components/RollHistory.js';

const localStorageAdapter: HistoryAdapter = {
  load: () => {
    const entries = JSON.parse(
      localStorage.getItem('dicecaster-history') || '[]',
    );
    return Array.isArray(entries)
      ? entries.filter(
          (entry) =>
            Array.isArray(entry?.dice) &&
            entry.dice.every((group: unknown) =>
              Array.isArray((group as { results?: unknown })?.results),
            ),
        )
      : [];
  },
  save: (entries) =>
    localStorage.setItem('dicecaster-history', JSON.stringify(entries)),
};

export function App() {
  const [open, setOpen] = useState(false);
  return (
    <RollProvider historyAdapter={localStorageAdapter}>
      <main
        onKeyDown={(e) => {
          if (e.key === 'Escape') setOpen(false);
        }}
      >
        <header>
          <h1>
            <DieIcon die="D20" />
            Dicecaster
          </h1>
          <button
            className="history-toggle"
            aria-expanded={open}
            onClick={() => setOpen(!open)}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M3 4v6h6M3 10a9 9 0 1 1 1 7M12 7v6l4 2" />
            </svg>
            History
          </button>
        </header>
        <ResultDisplay />
        <DiceRoller />
        {open && (
          <>
            <div className="scrim" onClick={() => setOpen(false)} />
            <aside>
              <RollHistory className="history" />
            </aside>
          </>
        )}
      </main>
    </RollProvider>
  );
}
