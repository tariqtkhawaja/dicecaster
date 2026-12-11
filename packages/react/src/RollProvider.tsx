import React, { createContext, useContext, useState, useEffect, useCallback, useRef, type ReactNode } from 'react';
import { rollDice, getNumberOfSides } from '@dicecaster/core';
import type {
  DieType,
  RollConfig,
  RollResult,
  HistoryEntry,
  HistoryAdapter,
  AnimationPhase,
  AnimationState,
} from './types';
import { DIE_TYPES } from './types';

const defaultAnimation: AnimationState = {
  phase: "idle",
  dieValues: [],
  sides: 0,
  startedAt: null,
};

// ─── Context types ────────────────────────────────────────────────

interface RollConfigContextValue {
  dieType: DieType;
  count: number;
  modifier: number;
  setDieType: (d: DieType) => void;
  setCount: (c: number) => void;
  setModifier: (m: number) => void;
  expression: string;
  DIE_TYPES: readonly DieType[];
}

interface RollResultContextValue {
  lastResult: RollResult | null;
  animation: AnimationState;
  executeRoll: () => void;
  requestSettle: () => void;
  registerSceneReady: () => void;
  unregisterSceneReady: () => void;
}

interface RollHistoryContextValue {
  entries: HistoryEntry[];
  maxEntries: number;
  clear: () => void;
}

// ─── Contexts ─────────────────────────────────────────────────────

const RollConfigContext = createContext<RollConfigContextValue>(null!);
const RollResultContext = createContext<RollResultContextValue>(null!);
const RollHistoryContext = createContext<RollHistoryContextValue>(null!);

// ─── Provider ─────────────────────────────────────────────────────

interface RollProviderProps {
  children: ReactNode;
  historyAdapter?: HistoryAdapter;
  defaultConfig?: Partial<RollConfig>;
  maxHistory?: number;
}

export function RollProvider({
  children,
  historyAdapter,
  defaultConfig = {},
  maxHistory = 100,
}: RollProviderProps) {
  const initialDieType: DieType = (defaultConfig.dieType ?? "D4") as DieType;
  const initialCount = Math.max(1, Math.min(100, defaultConfig.count ?? 1));
  const initialModifier = Math.max(-99, Math.min(99, defaultConfig.modifier ?? 0));

  // Config state
  const [dieType, setRawDieType] = useState<DieType>(initialDieType);
  const [count, setRawCount] = useState(initialCount);
  const [modifier, setRawModifier] = useState(initialModifier);

  const setDieType = useCallback((d: DieType) => setRawDieType(d), []);
  const setCount = useCallback((c: number) => setRawCount(Math.max(1, Math.min(100, c))), []);
  const setModifier = useCallback((m: number) => setRawModifier(Math.max(-99, Math.min(99, m))), []);

  const expression = `${count}${dieType}${modifier >= 0 ? '+' : ''}${modifier}`;

  // Result + animation state
  const [lastResult, setLastResult] = useState<RollResult | null>(null);
  const [animation, setAnimation] = useState<AnimationState>(defaultAnimation);

  const sceneReadyRef = useRef(false);
  const settleTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const cancelTimer = useCallback(() => {
    if (settleTimer.current !== null) clearTimeout(settleTimer.current);
    settleTimer.current = null;
  }, []);
  useEffect(() => cancelTimer, [cancelTimer]);

  const requestSettle = useCallback(() => {
    cancelTimer();
    setAnimation(prev => prev.phase === "rolling" ? { ...prev, phase: "settled" } : prev);
  }, [cancelTimer]);

  // One cancellable fallback covers both scene loading and animation.
  const scheduleFallback = useCallback((count: number) => {
    cancelTimer();
    const grace = sceneReadyRef.current ? 0 : 1000;
    settleTimer.current = setTimeout(requestSettle, grace + 2000 + (count - 1) * 150);
  }, [cancelTimer, requestSettle]);

  const registerSceneReady = useCallback(() => {
    sceneReadyRef.current = true;
    if (settleTimer.current !== null) scheduleFallback(animation.dieValues.length);
  }, [scheduleFallback, animation.dieValues.length]);

  const unregisterSceneReady = useCallback(() => {
    sceneReadyRef.current = false;
  }, []);

  // History state
  const [historyEntries, setHistoryEntries] = useState<HistoryEntry[]>(() => {
    if (historyAdapter) {
      try { return historyAdapter.load(); } catch { return []; }
    }
    return [];
  });

  const persistHistory = useCallback(
    (entries: HistoryEntry[]) => {
      if (historyAdapter) {
        try { historyAdapter.save(entries); } catch { /* silent */ }
      }
    },
    [historyAdapter],
  );

  const executeRoll = useCallback(() => {
    const sides = getNumberOfSides(dieType);
    const dieValues = rollDice(dieType, count);
    const total = dieValues.reduce((sum, v) => sum + v, 0) + modifier;

    const result: RollResult = {
      expression,
      dieValues,
      sides,
      modifier,
      total,
    };

    setLastResult(result);

    // Start rolling animation
    const startedAt = Date.now();

    setAnimation({
      phase: "rolling",
      dieValues,
      sides,
      startedAt,
    });

    scheduleFallback(count);

    // Append to history
    const entry: HistoryEntry = {
      id: crypto.randomUUID?.() ?? `${Date.now()}-${Math.random()}`,
      timestamp: new Date().toISOString(),
      expression,
      dice: [{ count, sides, results: dieValues }],
      modifier,
      total,
    };

    setHistoryEntries(prev => {
      const updated = [entry, ...prev];
      updated.splice(Math.max(0, maxHistory));
      persistHistory(updated);
      return updated;
    });
  }, [dieType, count, modifier, expression, maxHistory, persistHistory, scheduleFallback]);

  const clearHistory = useCallback(() => {
    setHistoryEntries([]);
    persistHistory([]);
  }, [persistHistory]);

  return (
    <RollConfigContext.Provider value={{ dieType, count, modifier, setDieType, setCount, setModifier, expression, DIE_TYPES }}>
      <RollResultContext.Provider value={{ lastResult, animation, executeRoll, requestSettle, registerSceneReady, unregisterSceneReady }}>
        <RollHistoryContext.Provider value={{ entries: historyEntries, maxEntries: maxHistory, clear: clearHistory }}>
          {children}
        </RollHistoryContext.Provider>
      </RollResultContext.Provider>
    </RollConfigContext.Provider>
  );
}

// ─── Hooks ────────────────────────────────────────────────────────

export function useRollConfig(): RollConfigContextValue {
  const ctx = useContext(RollConfigContext);
  if (!ctx) {
    throw new Error("useRollConfig must be used within a RollProvider");
  }
  return ctx;
}

export function useRollResult(): RollResultContextValue {
  const ctx = useContext(RollResultContext);
  if (!ctx) {
    throw new Error("useRollResult must be used within a RollProvider");
  }
  return ctx;
}

export function useRollHistory(): RollHistoryContextValue {
  const ctx = useContext(RollHistoryContext);
  if (!ctx) {
    throw new Error("useRollHistory must be used within a RollProvider");
  }
  return ctx;
}
