import {
  Suspense,
  lazy,
  useState,
  useEffect,
  Component,
  type ReactNode,
} from 'react';
import { useRollResult, useRollConfig } from '@dicecaster/react';

const DiceScene = lazy(() =>
  import('./DiceScene').then((m) => ({ default: m.DiceScene })),
);

function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const handler = (e: MediaQueryListEvent) => setReduced(e.matches);
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, []);

  return reduced;
}

class SceneBoundary extends Component<{
  children: ReactNode;
  onError: () => void;
}> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    this.props.onError();
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

function Compass() {
  return (
    <svg className="compass" viewBox="-250 -250 500 500" aria-hidden="true">
      {[154, 165, 200, 206, 232].map((r) => (
        <circle key={r} r={r} />
      ))}
      <circle r="176" strokeDasharray="1 8" />
      {Array.from({ length: 120 }, (_, i) => (
        <path
          key={i}
          transform={'rotate(' + i * 3 + ')'}
          d={i % 5 ? 'M0 193V200' : 'M0 184V200'}
        />
      ))}
      {Array.from({ length: 12 }, (_, i) => (
        <g key={i} transform={'rotate(' + i * 30 + ')'}>
          <path d="M0 152 100 173 132 76Z" opacity=".45" />
          <path d="M0 208 6 219 0 230 -6 219Z" />
          <circle cy="219" r="2" fill="currentColor" />
          {i % 3 === 0 && (
            <path
              fill="currentColor"
              d="M0 186 3 215 17 219 3 223 0 249 -3 223 -17 219 -3 215Z"
            />
          )}
        </g>
      ))}
    </svg>
  );
}

export function ResultDisplay() {
  const {
    lastResult,
    animation,
    requestSettle,
    registerSceneReady,
    unregisterSceneReady,
  } = useRollResult();
  const { dieType } = useRollConfig();
  const reduced = useReducedMotion();
  const [failed, setFailed] = useState(false);
  const rolling = animation.phase === 'rolling';
  const fallback = failed || reduced;
  useEffect(() => {
    if (fallback) {
      if (rolling) requestSettle();
      return;
    }
    registerSceneReady();
    return unregisterSceneReady;
  }, [
    fallback,
    rolling,
    requestSettle,
    registerSceneReady,
    unregisterSceneReady,
  ]);

  return (
    <section className="stage">
      <div className="tray">
        <Compass />
        {!fallback && (
          <SceneBoundary onError={() => setFailed(true)}>
            <Suspense fallback={null}>
              <DiceScene
                sides={animation.sides || Number(dieType.slice(1))}
                values={animation.dieValues}
                rolling={rolling}
                onSettled={requestSettle}
              />
            </Suspense>
          </SceneBoundary>
        )}
        {fallback && (
          <div className="static-face">{lastResult?.total ?? dieType}</div>
        )}
      </div>
      <div className="readout" role="status">
        {rolling ? (
          'Rolling...'
        ) : !lastResult ? (
          'Press Roll to start'
        ) : (
          <>
            <div className="breakdown">
              <span>Dice: </span>
              {lastResult.dieValues.join(', ')}
              {lastResult.modifier !== 0 && (
                <>
                  <span> Modifier: </span>
                  {lastResult.modifier > 0 ? '+' : ''}
                  {lastResult.modifier}
                </>
              )}
            </div>
            <div className="total">
              <span>Total: </span>
              {lastResult.total}
            </div>
          </>
        )}
      </div>
    </section>
  );
}
