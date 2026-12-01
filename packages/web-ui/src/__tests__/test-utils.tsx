import React from 'react';
import { render, type RenderResult } from '@testing-library/react';
import { RollProvider, type HistoryAdapter } from '@dicecaster/react';

const memoryAdapter: HistoryAdapter = {
  load: () => [],
  save: () => {},
};

export function renderWithProvider(ui: React.ReactElement): RenderResult {
  return render(
    <RollProvider historyAdapter={memoryAdapter}>
      {ui}
    </RollProvider>
  );
}
