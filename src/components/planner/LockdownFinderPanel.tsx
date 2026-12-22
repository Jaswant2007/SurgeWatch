import { useEffect, useState } from "react";
import {
  findBestLockdownStart,
  simulateLockdownWindow,
  type LockdownRun,
  type SimParams,
} from "../../engine/seir";

interface Props {
  params: SimParams;
}

interface SearchState {
  duration: number;
  strength: number;
  guessDay: number;
  beds: number;
  noLockdown: LockdownRun;
  guessRun: LockdownRun;
  bestRun: LockdownRun;
  bestStartDay: number;
}

function niceCeil(val: number): number {
  if (val <= 10) return 10;
  const exp = Math.floor(Math.log10(val));
  const base = Math.pow(10, exp);
  const f = val / base;
  if (f <= 1.2) return 1.2 * base;
  if (f <= 1.5) return 1.5 * base;
  if (f <= 2) return 2 * base;
  if (f <= 3) return 3 * base;
  if (f <= 5) return 5 * base;
  if (f <= 8) return 8 * base;
  return 10 * base;
}

export function LockdownFinderPanel({ params }: Props) {
  const [duration, setDuration] = useState(30);
  const [strength, setStrength] = useState(60);
  const [guessDay, setGuessDay] = useState(80);
  const [beds, setBeds] = useState(() => Math.round(params.N * 0.01));

  // Keep default 1% of population in sync when population changes unless edited
  useEffect(() => {
    setBeds(Math.round(params.N * 0.01));
  }, [params.N]);

  const maxStart = Math.max(0, 300 - Math.round(duration));
  const errors: string[] = [];
  if (!Number.isFinite(duration) || duration <= 0 || duration > 300) {
    errors.push("Duration must be between 1 and 300 days.");
  }
  if (!Number.isFinite(strength) || strength < 0 || strength > 100) {
    errors.push("Strength must be between 0% and 100%.");
  }
  if (!Number.isFinite(guessDay) || guessDay < 0 || guessDay > maxStart) {
    errors.push(`Start day guess must be between 0 and ${maxStart}.`);
  }
  if (!Number.isFinite(beds) || beds < 0) {
    errors.push("Hospital beds cannot be negative.");
  }
  const isValid = errors.length === 0;

  const runSearch = (
    dur: number,
    str: number,
    guess: number,
    bedCap: number
  ): SearchState => {
    const noLockdown = simulateLockdownWindow(params, null, dur, str);
    const guessRun = simulateLockdownWindow(params, guess, dur, str);
    const { bestStartDay, bestRun } = findBestLockdownStart(params, dur, str);
    return {
      duration: dur,
      strength: str,
      guessDay: guess,
      beds: bedCap,
      noLockdown,
      guessRun,
      bestRun,
      bestStartDay,
    };
  };

  const [result, setResult] = useState<SearchState>(() =>
    runSearch(30, 60, 80, Math.round(params.N * 0.01))
  );

  // Re-run when core model parameters (N, beta, incubation, infectious) change
  useEffect(() => {
    if (isValid) {
      setResult(runSearch(duration, strength, guessDay, beds));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params.N, params.beta, params.incubation, params.infectious]);

  const handleFind = () => {
    if (!isValid) return;
    setResult(runSearch(duration, strength, guessDay, beds));
  };

  // Chart geometry (matches InfectionChart / BedsChart style)
  const W = 680;
  const H = 310;
  const pad = { top: 28, right: 24, bottom: 38, left: 52 };
  const plotW = W - pad.left - pad.right;
  const plotH = H - pad.top - pad.bottom;

  // 5% of I need a bed -> capacity threshold in terms of I is beds / 0.05
  const capacityI = result.beds / 0.05;
  const maxY = niceCeil(
    Math.max(
      result.noLockdown.peakI,
      result.guessRun.peakI,
      result.bestRun.peakI,
      capacityI * 1.05,
      100
    ) * 1.08
  );

  const xOf = (d: number) => pad.left + (d / 300) * plotW;
  const yOf = (v: number) => pad.top + plotH - (v / maxY) * plotH;
  const pathOf = (arr: number[], t: number[]) =>
    arr
      .map((v, i) => `${i === 0 ? "M" : "L"}${xOf(t[i]).toFixed(1)},${yOf(v).toFixed(1)}`)
      .join(" ");

  const yTicks = [0, 0.25, 0.5, 0.75, 1].map((f) => Math.round(f * maxY));
  const xTicks = [0, 50, 100, 150, 200, 250, 300];
  const fmtK = (v: number) =>
    v >= 1000 ? `${(v / 1000).toFixed(v % 1000 === 0 ? 0 : 1)}k` : String(v);

  const curves = [
    {
      label: "No lockdown",
      run: result.noLockdown,
      color: "text-ink-muted",
    },
    {
      label: `Your guess (day ${result.guessDay})`,
      run: result.guessRun,
      color: "text-[#9B7A2F]",
    },
    {
      label: `Best strategy (day ${result.bestStartDay})`,
      run: result.bestRun,
      color: "text-safe",
    },
  ];

  return (
    <section className="border-t border-rule-strong pt-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-ink-soft">
            Temporary Lockdown Optimiser
          </p>
          <h3 className="mt-1 font-serif text-2xl sm:text-3xl font-semibold text-ink">
            Find Best Lockdown Strategy
          </h3>
        </div>
        <div className="sm:text-right">
          <p className="font-mono text-[11px] uppercase tracking-wider text-ink-soft">
            Best start day
          </p>
          <p className="font-mono text-3xl sm:text-4xl font-semibold tabular-nums text-safe">
            Day {result.bestStartDay}
          </p>
        </div>
      </div>

      {/* Inputs */}
      <div className="no-print grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 bg-paper-warm border border-rule p-4 items-end">
        <div>
          <label htmlFor="ld-dur" className="block text-xs font-medium text-ink mb-1">
            Duration (days)
          </label>
          <input
            id="ld-dur"
            type="number"
            min={1}
            max={300}
            value={duration}
            onChange={(e) => setDuration(Number(e.target.value))}
            className="w-full px-2.5 py-1.5 border border-rule-strong bg-paper font-mono text-sm text-ink"
          />
        </div>
        <div>
          <label htmlFor="ld-str" className="block text-xs font-medium text-ink mb-1">
            Strength (% cut in β)
          </label>
          <input
            id="ld-str"
            type="number"
            min={0}
            max={100}
            value={strength}
            onChange={(e) => setStrength(Number(e.target.value))}
            className="w-full px-2.5 py-1.5 border border-rule-strong bg-paper font-mono text-sm text-ink"
          />
        </div>
        <div>
          <label htmlFor="ld-guess" className="block text-xs font-medium text-ink mb-1">
            Your guess (start day)
          </label>
          <input
            id="ld-guess"
            type="number"
            min={0}
            max={maxStart}
            value={guessDay}
            onChange={(e) => setGuessDay(Number(e.target.value))}
            className="w-full px-2.5 py-1.5 border border-rule-strong bg-paper font-mono text-sm text-ink"
          />
        </div>
        <div>
          <label htmlFor="ld-beds" className="block text-xs font-medium text-ink mb-1">
            Hospital beds (1% N)
          </label>
          <input
            id="ld-beds"
            type="number"
            min={0}
            value={beds}
            onChange={(e) => setBeds(Number(e.target.value))}
            className="w-full px-2.5 py-1.5 border border-rule-strong bg-paper font-mono text-sm text-ink"
          />
        </div>
        <button
          type="button"
          disabled={!isValid}
          onClick={handleFind}
          className="w-full px-4 py-2 bg-ink text-paper text-xs font-mono uppercase tracking-wider hover:bg-signal transition-colors disabled:opacity-40"
        >
          Find Best Strategy
        </button>
      </div>

      {!isValid && (
        <div role="alert" className="border-l-4 border-signal bg-signal-soft px-4 py-2.5 text-xs text-ink">
          {errors.join(" ")}
        </div>
      )}

      {/* Chart of I */}
      <figure className="w-full">
        <svg
          viewBox={`0 0 ${W} ${H}`}
          className="w-full h-auto block select-none"
          role="img"
          aria-label="Infectious people over 300 days comparing no lockdown, user guess, and best lockdown strategy"
        >
          {yTicks.map((val) => {
            const y = yOf(val);
            return (
              <g key={val}>
                <line x1={pad.left} y1={y} x2={W - pad.right} y2={y} stroke="#E2DDD3" strokeWidth="1" />
                <text x={pad.left - 8} y={y + 4} textAnchor="end" className="font-mono fill-ink-soft" fontSize="10.5">
                  {fmtK(val)}
                </text>
              </g>
            );
          })}

          {xTicks.map((day) => {
            const x = xOf(day);
            return (
              <g key={day}>
                <line x1={x} y1={pad.top + plotH} x2={x} y2={pad.top + plotH + 5} stroke="#B9B1A1" strokeWidth="1" />
                <text x={x} y={pad.top + plotH + 20} textAnchor="middle" className="font-mono fill-ink-soft" fontSize="10.5">
                  {day === 0 ? "Day 0" : day}
                </text>
              </g>
            );
          })}

          <line x1={pad.left} y1={pad.top + plotH} x2={W - pad.right} y2={pad.top + plotH} stroke="#8B8477" strokeWidth="1.2" />

          {/* Hospital capacity line (assuming 5% of I need a bed) */}
          <line
            x1={pad.left}
            y1={yOf(capacityI)}
            x2={W - pad.right}
            y2={yOf(capacityI)}
            stroke="#C83E2B"
            strokeWidth="1.6"
            strokeDasharray="6 4"
          />
          <text
            x={W - pad.right}
            y={Math.max(pad.top + 10, yOf(capacityI) - 6)}
            textAnchor="end"
            className="font-mono fill-signal"
            fontSize="10"
            fontWeight="600"
          >
            {`Bed limit: ${result.beds.toLocaleString()} beds (assumes 5% of I)`}
          </text>

          {/* Three curves of I */}
          <path
            d={pathOf(result.noLockdown.I, result.noLockdown.t)}
            fill="none"
            stroke="#7B8489"
            strokeWidth="1.8"
            strokeDasharray="5 4"
          />
          <path
            d={pathOf(result.guessRun.I, result.guessRun.t)}
            fill="none"
            stroke="#9B7A2F"
            strokeWidth="2.1"
          />
          <path
            d={pathOf(result.bestRun.I, result.bestRun.t)}
            fill="none"
            stroke="#1D6B63"
            strokeWidth="2.6"
          />
        </svg>

        <figcaption className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-xs font-mono text-ink-soft">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3.5 border-t border-dashed border-[#7B8489] inline-block" /> No lockdown
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3.5 h-0.5 bg-[#9B7A2F] inline-block" /> Your guess (d{result.guessDay})
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3.5 h-0.5 bg-safe inline-block" /> Best strategy (d{result.bestStartDay})
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3.5 border-t border-dashed border-signal inline-block" /> Hospital capacity (5% of I assumption)
          </span>
        </figcaption>
      </figure>

      {/* Summary table below the chart */}
      <div className="overflow-x-auto">
        <table className="w-full text-sm font-mono tabular-nums border-collapse">
          <thead>
            <tr className="border-b-2 border-ink text-left">
              <th className="py-2 pr-3 text-[11px] uppercase text-ink-soft">Curve</th>
              <th className="py-2 px-2 text-[11px] uppercase text-ink-soft text-right">Peak infected (I)</th>
              <th className="py-2 px-2 text-[11px] uppercase text-ink-soft text-right">Peak day</th>
              <th className="py-2 pl-2 text-[11px] uppercase text-ink-soft text-right">Beds exceeded? (5% of I)</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-rule text-xs sm:text-sm">
            {curves.map((c) => {
              const bedsNeeded = 0.05 * c.run.peakI;
              const exceeded = bedsNeeded > result.beds;
              return (
                <tr key={c.label}>
                  <td className={`py-2.5 pr-3 font-sans font-semibold ${c.color}`}>{c.label}</td>
                  <td className="py-2.5 px-2 text-right font-semibold text-ink">
                    {Math.round(c.run.peakI).toLocaleString()}
                  </td>
                  <td className="py-2.5 px-2 text-right text-ink-muted">
                    Day {Math.round(c.run.peakIDay)}
                  </td>
                  <td className={`py-2.5 pl-2 text-right font-semibold ${exceeded ? "text-signal" : "text-safe"}`}>
                    {exceeded
                      ? `Yes (${Math.round(bedsNeeded).toLocaleString()} > ${result.beds.toLocaleString()})`
                      : `No (${Math.round(bedsNeeded).toLocaleString()} ≤ ${result.beds.toLocaleString()})`}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
