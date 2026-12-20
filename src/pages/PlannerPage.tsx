import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { BedsChart } from "../components/charts/BedsChart";
import { InfectionChart } from "../components/charts/InfectionChart";
import { ShortfallBarChart } from "../components/charts/ShortfallBarChart";
import {
  allocateBeds,
  DEFAULT_PARAMS,
  DEFAULT_ZONES,
  runToCsv,
  SCENARIO_PRESETS,
  type SimParams,
  type ZoneConfig,
} from "../engine/seir";
import {
  paramsFromSearch,
  stateToSearch,
  zonesFromSearch,
} from "../engine/urlState";
import { useSimulation } from "../hooks/useSimulation";

type PlannerView = "officer" | "admin" | "analyst";

const VIEWS: Array<{ id: PlannerView; label: string; hint: string }> = [
  { id: "officer", label: "District Officer", hint: "Date to act & scenario buttons" },
  { id: "admin", label: "Hospital Admin", hint: "Zones, weights & who gets what" },
  { id: "analyst", label: "Analyst", hint: "All sliders, drift check & CSV" },
];

function SliderField({
  id,
  label,
  valueLabel,
  min,
  max,
  step,
  value,
  onChange,
}: {
  id: string;
  label: string;
  valueLabel: string;
  min: number;
  max: number;
  step: number;
  value: number;
  onChange: (val: number) => void;
}) {
  return (
    <div className="space-y-1.5">
      <div className="flex items-baseline justify-between gap-2">
        <label htmlFor={id} className="text-xs font-medium text-ink">
          {label}
        </label>
        <span className="font-mono text-xs font-semibold tabular-nums text-ink">
          {valueLabel}
        </span>
      </div>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="sw-range"
      />
    </div>
  );
}

export function PlannerPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialSearch = searchParams.toString();

  const [view, setView] = useState<PlannerView>(() => {
    const v = new URLSearchParams(initialSearch).get("view");
    return v === "admin" || v === "analyst" ? v : "officer";
  });
  const [params, setParams] = useState<SimParams>(() =>
    paramsFromSearch(initialSearch)
  );
  const [zones, setZones] = useState<ZoneConfig[]>(() =>
    zonesFromSearch(initialSearch)
  );
  const [copied, setCopied] = useState(false);

  const { sim, baseline } = useSimulation(params);
  const alloc = useMemo(
    () => allocateBeds(params.beds, sim.peakH, zones),
    [params.beds, sim.peakH, zones]
  );

  // Sync state to URL query so any scenario can be shared as a link
  useEffect(() => {
    const nextSearch = stateToSearch(params, zones, view);
    const current = searchParams.toString();
    const target = nextSearch.startsWith("?") ? nextSearch.slice(1) : nextSearch;
    if (current !== target) {
      setSearchParams(target, { replace: true });
    }
  }, [params, zones, view, searchParams, setSearchParams]);

  const activePresetId = useMemo(() => {
    for (const p of SCENARIO_PRESETS) {
      const match =
        (p.patch.intDay ?? params.intDay) === params.intDay &&
        (p.patch.intEff ?? params.intEff) === params.intEff &&
        (p.patch.hospPct ?? params.hospPct) === params.hospPct;
      if (match) return p.id;
    }
    return null;
  }, [params]);

  const updateParam = <K extends keyof SimParams>(key: K, val: SimParams[K]) => {
    setParams((prev) => {
      const next = { ...prev, [key]: val };
      if (key === "intDay" && Number(val) > 0 && prev.intEff === 0) {
        next.intEff = 33;
      }
      return next;
    });
  };

  const applyPreset = (patch: Partial<SimParams>) => {
    setParams((prev) => ({ ...prev, ...patch }));
  };

  const resetAll = () => {
    setParams({ ...DEFAULT_PARAMS });
    setZones(DEFAULT_ZONES.map((z) => ({ ...z })));
  };

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  const handleDownloadCsv = () => {
    const csv = runToCsv(params, sim);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `surgewatch_N${params.N}_beds${params.beds}_d${params.intDay}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const isOver = sim.overStart !== null;
  const buildDay = sim.buildByDay !== null ? Math.round(sim.buildByDay) : null;
  const overStart = sim.overStart !== null ? Math.round(sim.overStart) : null;
  const overEnd = sim.overEnd !== null ? Math.round(sim.overEnd) : null;

  return (
    <div className="max-w-6xl mx-auto px-5 sm:px-8 py-10 lg:py-14">
      {/* Print-only header */}
      <div className="print-only border-b-2 border-ink pb-3 mb-6">
        <h1 className="font-serif text-2xl font-semibold">SurgeWatch Capacity Plan</h1>
        <p className="font-mono text-xs mt-1">
          N = {params.N.toLocaleString()} · Bed limit = {params.beds} · Lead time = {params.leadTime}d · R₀ = {sim.r0.toFixed(2)}
        </p>
      </div>

      {/* Page heading + actions */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-8 border-b border-rule">
        <div>
          <p className="font-mono text-xs uppercase tracking-[0.14em] text-ink-soft">
            Interactive Planner
          </p>
          <h1 className="mt-2 font-serif text-3xl sm:text-4xl font-semibold text-ink">
            Model the wave, pick a date, split the beds.
          </h1>
        </div>
        <div className="no-print flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleCopyLink}
            className="px-3.5 py-2 border border-rule-strong bg-paper text-xs font-mono uppercase tracking-wider text-ink hover:border-ink transition-colors"
          >
            {copied ? "Link copied" : "Copy scenario link"}
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="px-3.5 py-2 border border-rule-strong bg-paper text-xs font-mono uppercase tracking-wider text-ink hover:border-ink transition-colors"
          >
            Print plan
          </button>
          <button
            type="button"
            onClick={resetAll}
            className="px-3.5 py-2 border border-rule bg-paper-warm text-xs font-mono uppercase tracking-wider text-ink-muted hover:text-ink transition-colors"
          >
            Reset
          </button>
        </div>
      </div>

      {/* Role tabs */}
      <div
        role="tablist"
        aria-label="Planner role view"
        className="no-print flex overflow-x-auto border-b border-rule-strong mt-6"
      >
        {VIEWS.map((v) => {
          const active = view === v.id;
          return (
            <button
              key={v.id}
              role="tab"
              type="button"
              aria-selected={active}
              onClick={() => setView(v.id)}
              className={`shrink-0 text-left px-5 py-3.5 border-b-2 transition-colors ${
                active
                  ? "border-signal text-ink"
                  : "border-transparent text-ink-muted hover:text-ink"
              }`}
            >
              <span className="block text-sm font-semibold">{v.label}</span>
              <span className="block text-xs text-ink-soft mt-0.5">{v.hint}</span>
            </button>
          );
        })}
      </div>

      {/* Action warning banner — shared across all three views */}
      <section
        role="status"
        aria-live="polite"
        className={`mt-8 border-l-4 px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 print-break-inside-avoid ${
          isOver
            ? "border-signal bg-signal-soft text-ink"
            : "border-safe bg-safe-soft text-ink"
        }`}
      >
        <div>
          <p className={`font-mono text-xs uppercase tracking-[0.12em] font-semibold ${isOver ? "text-signal" : "text-safe"}`}>
            {isOver ? "Action required" : "Within capacity"}
          </p>
          <h2 className="mt-0.5 font-serif text-xl sm:text-2xl font-semibold text-ink">
            {isOver
              ? `Start opening beds by day ${buildDay}`
              : "No surge build required under this scenario"}
          </h2>
          <p className="mt-1 text-sm text-ink-muted">
            {isOver
              ? `Demand crosses ${params.beds} beds on day ${overStart} and stays overloaded until day ${overEnd} (${Math.round(
                  sim.daysOver
                )} days, short by ${Math.round(sim.shortfall)} beds at peak).`
              : `Peak demand reaches ${Math.round(sim.peakH)} beds on day ${Math.round(
                  sim.peakHDay
                )}, staying ${Math.round(params.beds - sim.peakH)} beds below your ${params.beds}-bed limit.`}
          </p>
        </div>
        <div className="shrink-0 font-mono text-xs font-semibold uppercase tracking-wider px-3 py-1.5 bg-paper border border-rule-strong">
          {isOver ? "Over limit" : "Safe"}
        </div>
      </section>

      {/* ==================== VIEW A: DISTRICT OFFICER ==================== */}
      {view === "officer" && (
        <div className="mt-10 space-y-10">
          {/* Scenario buttons */}
          <div className="no-print">
            <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-ink-soft mb-3">
              Compare a 33% transmission cut starting on:
            </p>
            <div className="flex flex-wrap gap-2.5">
              {SCENARIO_PRESETS.map((p) => {
                const active = activePresetId === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => applyPreset(p.patch)}
                    className={`px-4 py-2.5 text-sm font-medium border transition-colors ${
                      active
                        ? "bg-ink text-paper border-ink"
                        : "bg-paper text-ink border-rule-strong hover:border-ink"
                    }`}
                  >
                    {p.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* 3 decisive numbers */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-8 border-t border-b border-rule py-7 print-break-inside-avoid">
            <div>
              <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-ink-soft">
                Peak hospital beds
              </p>
              <p className={`mt-1.5 font-mono text-4xl font-semibold tabular-nums ${isOver ? "text-signal" : "text-safe"}`}>
                {Math.round(sim.peakH)}
              </p>
              <p className="mt-1 text-sm text-ink-muted">
                Day {Math.round(sim.peakHDay)} (limit {params.beds})
              </p>
            </div>
            <div className="sm:border-l sm:border-rule sm:pl-8">
              <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-ink-soft">
                Days over limit
              </p>
              <p className="mt-1.5 font-mono text-4xl font-semibold tabular-nums text-ink">
                {Math.round(sim.daysOver)}
              </p>
              <p className="mt-1 text-sm text-ink-muted">
                {isOver ? `Day ${overStart} to day ${overEnd}` : "No overload window"}
              </p>
            </div>
            <div className="sm:border-l sm:border-rule sm:pl-8">
              <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-ink-soft">
                Peak shortfall
              </p>
              <p className="mt-1.5 font-mono text-4xl font-semibold tabular-nums text-ink">
                {Math.round(sim.shortfall)}
              </p>
              <p className="mt-1 text-sm text-ink-muted">
                {params.leadTime}-day surge build lead time
              </p>
            </div>
          </div>

          {/* Primary beds chart */}
          <div className="print-break-inside-avoid">
            <div className="flex items-baseline justify-between gap-4 mb-3">
              <h3 className="font-serif text-2xl font-semibold text-ink">
                Hospital beds needed vs limit
              </h3>
              <span className="font-mono text-xs text-ink-soft">
                R₀ = {sim.r0.toFixed(2)} · N = {params.N.toLocaleString()}
              </span>
            </div>
            <BedsChart
              sim={sim}
              baseline={baseline}
              bedLimit={params.beds}
              leadTime={params.leadTime}
              showIntervention={params.intEff > 0}
            />
          </div>
        </div>
      )}

      {/* ==================== VIEW B: HOSPITAL ADMIN ==================== */}
      {view === "admin" && (
        <div className="mt-10 space-y-10">
          {/* Quick bed-budget strip */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 pb-8 border-b border-rule no-print">
            <SliderField
              id="admin-beds"
              label="Total available bed budget"
              valueLabel={`${params.beds} beds`}
              min={100}
              max={1000}
              step={1}
              value={params.beds}
              onChange={(v) => updateParam("beds", v)}
            />
            <SliderField
              id="admin-lead"
              label="Surge build lead time"
              valueLabel={`${params.leadTime} days`}
              min={1}
              max={30}
              step={1}
              value={params.leadTime}
              onChange={(v) => updateParam("leadTime", v)}
            />
          </div>

          {/* Bed type breakdown cards */}
          <div className="print-break-inside-avoid">
            <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2 mb-5">
              <h3 className="font-serif text-2xl font-semibold text-ink">
                Who gets what at peak demand ({Math.round(sim.peakH)} beds)
              </h3>
              <span className="font-mono text-xs text-ink-soft">
                Illustrative shares · weights editable below
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {zones.map((z, idx) => {
                const demand = alloc.demands[idx];
                const got = alloc.greedy[idx];
                const unmet = alloc.unmetGreedy[idx];
                const coverage = demand > 0 ? (got / demand) * 100 : 100;
                return (
                  <div
                    key={z.id}
                    className="border-t-2 border-ink pt-4 pb-2 flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-baseline justify-between gap-2">
                        <h4 className="font-serif text-xl font-semibold text-ink">
                          {z.name}
                        </h4>
                        <span className="font-mono text-xs text-ink-soft">
                          w = {z.weight}
                        </span>
                      </div>
                      <p className="text-xs text-ink-muted mt-1 leading-snug">
                        {z.note}
                      </p>
                    </div>
                    <div className="mt-4">
                      <p className="font-mono text-2xl font-semibold tabular-nums text-ink">
                        {got.toFixed(1)}
                        <span className="text-sm font-normal text-ink-soft">
                          {" "}/ {demand.toFixed(1)}
                        </span>
                      </p>
                      <div className="w-full h-1.5 bg-paper-warm mt-2">
                        <div
                          className="h-full transition-all"
                          style={{
                            width: `${Math.min(100, coverage)}%`,
                            backgroundColor: unmet > 0.1 ? "#C83E2B" : "#1D6B63",
                          }}
                        />
                      </div>
                      <p className={`mt-1.5 font-mono text-[11px] ${unmet > 0.1 ? "text-signal font-semibold" : "text-safe"}`}>
                        {unmet > 0.1 ? `${unmet.toFixed(1)} beds short` : "100% covered"}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Allocation table + shortfall comparison */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 border-t border-rule pt-8 print-break-inside-avoid">
            <div className="lg:col-span-8 overflow-x-auto">
              <h4 className="font-serif text-xl font-semibold text-ink mb-4">
                Editable zone priority table
              </h4>
              <table className="w-full text-sm tabular-nums border-collapse">
                <thead>
                  <tr className="border-b-2 border-ink text-left">
                    <th className="py-2.5 pr-3 font-mono text-[11px] uppercase tracking-wider text-ink-soft">Zone</th>
                    <th className="py-2.5 px-2 font-mono text-[11px] uppercase tracking-wider text-ink-soft text-right">Share</th>
                    <th className="py-2.5 px-2 font-mono text-[11px] uppercase tracking-wider text-ink-soft text-right">Weight</th>
                    <th className="py-2.5 px-2 font-mono text-[11px] uppercase tracking-wider text-ink-soft text-right">Demand</th>
                    <th className="py-2.5 px-2 font-mono text-[11px] uppercase tracking-wider text-safe text-right">Priority</th>
                    <th className="py-2.5 px-2 font-mono text-[11px] uppercase tracking-wider text-ink-soft text-right">Equal</th>
                    <th className="py-2.5 pl-2 font-mono text-[11px] uppercase tracking-wider text-ink-soft text-right">Prop.</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-rule">
                  {zones.map((z, idx) => (
                    <tr key={z.id}>
                      <td className="py-3 pr-3 font-medium text-ink">{z.name}</td>
                      <td className="py-3 px-2 font-mono text-right text-ink-muted">
                        {Math.round(z.share * 100)}%
                      </td>
                      <td className="py-3 px-2 text-right">
                        <input
                          type="number"
                          min={0}
                          max={20}
                          step={0.5}
                          aria-label={`${z.name} priority weight`}
                          value={z.weight}
                          onChange={(e) => {
                            const val = Math.max(0, Number(e.target.value) || 0);
                            setZones((prev) =>
                              prev.map((item, i) =>
                                i === idx ? { ...item, weight: val } : item
                              )
                            );
                          }}
                          className="w-16 px-2 py-1 border border-rule-strong bg-paper font-mono text-xs text-right font-semibold text-ink"
                        />
                      </td>
                      <td className="py-3 px-2 font-mono text-right text-ink">
                        {alloc.demands[idx].toFixed(1)}
                      </td>
                      <td className="py-3 px-2 font-mono text-right font-semibold text-ink">
                        {alloc.greedy[idx].toFixed(1)}
                      </td>
                      <td className="py-3 px-2 font-mono text-right text-ink-muted">
                        {alloc.equal[idx].toFixed(1)}
                      </td>
                      <td className="py-3 pl-2 font-mono text-right text-ink-muted">
                        {alloc.proportional[idx].toFixed(1)}
                      </td>
                    </tr>
                  ))}
                  <tr className="border-t-2 border-ink font-semibold bg-paper-warm">
                    <td className="py-3 pr-3 text-ink" colSpan={3}>
                      Weighted shortfall
                    </td>
                    <td className="py-3 px-2 font-mono text-right text-ink-muted">—</td>
                    <td className="py-3 px-2 font-mono text-right text-safe">
                      {Math.round(alloc.wsGreedy)}
                    </td>
                    <td className="py-3 px-2 font-mono text-right text-ink">
                      {Math.round(alloc.wsEqual)}
                    </td>
                    <td className="py-3 pl-2 font-mono text-right text-signal">
                      {Math.round(alloc.wsProportional)}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            <div className="lg:col-span-4 lg:border-l lg:border-rule lg:pl-8 flex flex-col justify-between gap-6">
              <div>
                <h4 className="font-serif text-xl font-semibold text-ink mb-4">
                  Shortfall comparison
                </h4>
                <ShortfallBarChart
                  wsGreedy={alloc.wsGreedy}
                  wsEqual={alloc.wsEqual}
                  wsProportional={alloc.wsProportional}
                />
              </div>
              <div className="border-t border-rule pt-4">
                <p className="font-mono text-2xl font-semibold tabular-nums text-safe">
                  {alloc.pctLowerVsEqual.toFixed(1)}% lower
                </p>
                <p className="text-xs text-ink-muted mt-1 leading-relaxed">
                  weighted shortfall than an equal split. Greedy assignment by highest
                  weight is mathematically optimal for this fractional knapsack problem.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ==================== VIEW C: ANALYST ==================== */}
      {view === "analyst" && (
        <div className="mt-10 grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          {/* Controls column */}
          <aside className="lg:col-span-4 space-y-6 lg:border-r lg:border-rule lg:pr-8 no-print">
            <div>
              <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-ink-soft mb-4">
                Outbreak parameters
              </p>
              <div className="space-y-4">
                <SliderField
                  id="sl-n"
                  label="Population (N)"
                  valueLabel={params.N.toLocaleString()}
                  min={20000}
                  max={500000}
                  step={10000}
                  value={params.N}
                  onChange={(v) => updateParam("N", v)}
                />
                <SliderField
                  id="sl-beta"
                  label="Transmission rate (β)"
                  valueLabel={params.beta.toFixed(2)}
                  min={0.1}
                  max={0.6}
                  step={0.01}
                  value={params.beta}
                  onChange={(v) => updateParam("beta", v)}
                />
                <SliderField
                  id="sl-inc"
                  label="Incubation period"
                  valueLabel={`${params.incubation.toFixed(1)} d`}
                  min={1}
                  max={14}
                  step={0.2}
                  value={params.incubation}
                  onChange={(v) => updateParam("incubation", v)}
                />
                <SliderField
                  id="sl-inf"
                  label="Infectious period"
                  valueLabel={`${params.infectious.toFixed(1)} d`}
                  min={2}
                  max={14}
                  step={0.5}
                  value={params.infectious}
                  onChange={(v) => updateParam("infectious", v)}
                />
              </div>
            </div>

            <div className="pt-5 border-t border-rule">
              <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-ink-soft mb-4">
                Hospital capacity
              </p>
              <div className="space-y-4">
                <SliderField
                  id="sl-hosp"
                  label="Needing a bed"
                  valueLabel={`${params.hospPct.toFixed(1)}%`}
                  min={1}
                  max={12}
                  step={0.5}
                  value={params.hospPct}
                  onChange={(v) => updateParam("hospPct", v)}
                />
                <SliderField
                  id="sl-los"
                  label="Mean length of stay"
                  valueLabel={`${params.los} d`}
                  min={2}
                  max={20}
                  step={1}
                  value={params.los}
                  onChange={(v) => updateParam("los", v)}
                />
                <SliderField
                  id="sl-beds"
                  label="Available beds (B)"
                  valueLabel={`${params.beds}`}
                  min={50}
                  max={1500}
                  step={1}
                  value={params.beds}
                  onChange={(v) => updateParam("beds", v)}
                />
                <SliderField
                  id="sl-lead"
                  label="Surge build time"
                  valueLabel={`${params.leadTime} d`}
                  min={1}
                  max={30}
                  step={1}
                  value={params.leadTime}
                  onChange={(v) => updateParam("leadTime", v)}
                />
              </div>
            </div>

            <div className="pt-5 border-t border-rule">
              <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-ink-soft mb-4">
                Intervention (step cut in <span className="normal-case">β</span>)
              </p>
              <div className="space-y-4">
                <SliderField
                  id="sl-intday"
                  label="Start day"
                  valueLabel={params.intEff > 0 ? `Day ${params.intDay}` : "Off"}
                  min={0}
                  max={200}
                  step={5}
                  value={params.intDay}
                  onChange={(v) => updateParam("intDay", v)}
                />
                <SliderField
                  id="sl-inteff"
                  label="Transmission cut"
                  valueLabel={`${params.intEff}%`}
                  min={0}
                  max={70}
                  step={1}
                  value={params.intEff}
                  onChange={(v) => updateParam("intEff", v)}
                />
              </div>
            </div>

            <div className="pt-5 border-t border-rule">
              <button
                type="button"
                onClick={handleDownloadCsv}
                className="w-full px-4 py-2.5 bg-ink text-paper text-sm font-medium hover:bg-signal transition-colors"
              >
                Download CSV (300 days)
              </button>
            </div>
          </aside>

          {/* Charts + audit column */}
          <div className="lg:col-span-8 space-y-10">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-5 border-b border-rule pb-6">
              <div>
                <p className="font-mono text-[11px] uppercase tracking-wider text-ink-soft">R₀</p>
                <p className="font-mono text-2xl font-semibold tabular-nums text-ink mt-1">
                  {sim.r0.toFixed(2)}
                </p>
              </div>
              <div>
                <p className="font-mono text-[11px] uppercase tracking-wider text-ink-soft">Attack rate</p>
                <p className="font-mono text-2xl font-semibold tabular-nums text-ink mt-1">
                  {(sim.attackRate * 100).toFixed(1)}%
                </p>
              </div>
              <div>
                <p className="font-mono text-[11px] uppercase tracking-wider text-ink-soft">Peak I</p>
                <p className="font-mono text-2xl font-semibold tabular-nums text-ink mt-1">
                  {Math.round(sim.peakI).toLocaleString()}
                </p>
              </div>
              <div>
                <p className="font-mono text-[11px] uppercase tracking-wider text-ink-soft">S(300)</p>
                <p className="font-mono text-2xl font-semibold tabular-nums text-ink mt-1">
                  {Math.round(sim.sEnd).toLocaleString()}
                </p>
              </div>
            </div>

            <div className="print-break-inside-avoid">
              <h3 className="font-serif text-xl font-semibold text-ink mb-3">
                Exposed and infectious curves
              </h3>
              <InfectionChart
                sim={sim}
                baseline={baseline}
                showIntervention={params.intEff > 0}
              />
            </div>

            <div className="pt-6 border-t border-rule print-break-inside-avoid">
              <h3 className="font-serif text-xl font-semibold text-ink mb-3">
                Hospital beds needed vs limit
              </h3>
              <BedsChart
                sim={sim}
                baseline={baseline}
                bedLimit={params.beds}
                leadTime={params.leadTime}
                showIntervention={params.intEff > 0}
              />
            </div>

            <div className="border-t border-rule-strong pt-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <p className="font-mono text-xs uppercase tracking-wider text-ink-soft">
                  Population conservation audit (S + E + I + R = N)
                </p>
                <p className="font-mono text-sm text-ink mt-1">
                  Max drift across 3,000 steps:{" "}
                  <strong className={sim.maxDrift < 1e-9 ? "text-safe" : "text-signal"}>
                    {sim.maxDrift.toExponential(2)}
                  </strong>{" "}
                  (target &lt; 1.00e-9)
                </p>
              </div>
              <span className={`font-mono text-xs font-semibold uppercase tracking-wider px-2.5 py-1 border ${sim.maxDrift < 1e-9 ? "border-safe text-safe bg-safe-soft" : "border-signal text-signal bg-signal-soft"}`}>
                {sim.maxDrift < 1e-9 ? "Pass" : "Check"}
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
