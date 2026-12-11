import { useRollConfig, useRollResult, type DieType } from '@dicecaster/react';

const paths = {
  D4: 'M16 2 30 26 2 26Z M16 2V18L2 26M16 18 30 26',
  D6: 'M16 2 29 9V23L16 30 3 23V9Z M3 9 16 16 29 9M16 16V30',
  D8: 'M16 1 29 16 16 31 3 16Z M3 16 16 21 29 16 M16 1V21',
  D10: 'M16 2 31 16 16 30 1 16Z M16 2 9 19 16 30 23 19Z M1 16 9 19 16 16 23 19 31 16',
  D12: 'M16 1 28 8 31 20 21 30H11L1 20 4 8Z M16 7 25 14 21 24H11L7 14Z M16 1V7 M4 8 7 14 M28 8 25 14 M11 24V30 M21 24V30',
  D20: 'M16 1 29 8.5V23.5L16 31 3 23.5V8.5Z M16 1 6 21 29 8.5H3L26 21Z M6 21H26L16 31Z M3 23.5 6 21M26 21 29 23.5',
};
export function DieIcon({ die }: { die: DieType }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 32 32">
      {die === 'D100' ? (
        <>
          <path d={paths.D10} transform="translate(0 1) scale(.66)" />
          <path d={paths.D10} transform="translate(11 10) scale(.66)" />
        </>
      ) : (
        <path d={paths[die]} />
      )}
    </svg>
  );
}

function Stepper({
  label,
  value,
  set,
}: {
  label: string;
  value: number;
  set: (value: number) => void;
}) {
  return (
    <div className="stepper" role="group" aria-label={label}>
      <span>{label}</span>
      <button onClick={() => set(value - 1)}>-</button>
      <strong>
        {label === 'Mod' && value >= 0 ? '+' : ''}
        {value}
      </strong>
      <button onClick={() => set(value + 1)}>+</button>
    </div>
  );
}

export function DiceRoller() {
  const config = useRollConfig();
  const result = useRollResult();
  return (
    <section className="dock" aria-label="Dice controls">
      <div className="types">
        {config.DIE_TYPES.map((die) => (
          <button
            key={die}
            aria-pressed={config.dieType === die}
            onClick={() => config.setDieType(die)}
          >
            <DieIcon die={die} />
            {die}
          </button>
        ))}
      </div>
      <div className="controls">
        <Stepper label="Count" value={config.count} set={config.setCount} />
        <Stepper label="Mod" value={config.modifier} set={config.setModifier} />
        <strong className="expression">{config.expression}</strong>
        <button
          className="roll"
          onClick={result.executeRoll}
          disabled={result.animation.phase === 'rolling'}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="m12 1 2.8 8.2L23 12l-8.2 2.8L12 23l-2.8-8.2L1 12l8.2-2.8Z" />
          </svg>
          Roll
        </button>
      </div>
    </section>
  );
}
