export function MethodPage() {
  return (
    <div className="max-w-4xl mx-auto px-5 sm:px-8 py-12 lg:py-20">
      <p className="font-mono text-xs uppercase tracking-[0.14em] text-ink-soft">
        Method &amp; Validation
      </p>
      <h1 className="mt-3 font-serif text-4xl sm:text-5xl font-semibold leading-[1.06] text-ink">
        Transparent equations, audited three ways.
      </h1>
      <p className="mt-5 text-lg text-ink-muted leading-relaxed">
        If a health officer is going to act on a day-85 warning, the maths underneath
        it has to be simple enough to inspect and exact enough to trust.
      </p>

      {/* Equations */}
      <section className="mt-14 pt-8 border-t border-rule-strong">
        <p className="font-mono text-xs uppercase tracking-[0.12em] text-ink-soft">
          01 / Governing equations
        </p>
        <h2 className="mt-2 font-serif text-3xl font-semibold text-ink">
          SEIR + hospital bed compartment
        </h2>
        <p className="mt-3 text-sm text-ink-muted leading-relaxed">
          People move from Susceptible (S) to Exposed (E), Infectious (I), and Recovered (R).
          Four percent of progressions from E to I require a hospital bed (H), with a mean
          stay of 8 days.
        </p>

        <div className="mt-6 bg-paper-warm border-l-2 border-ink p-6 font-mono text-sm sm:text-base leading-loose text-ink overflow-x-auto">
          <div>dS / dt &nbsp;= &minus;&beta; &middot; S &middot; I / N</div>
          <div>dE / dt &nbsp;= &nbsp;&beta; &middot; S &middot; I / N &minus; &sigma; &middot; E</div>
          <div>dI / dt &nbsp;= &nbsp;&sigma; &middot; E &minus; &gamma; &middot; I</div>
          <div>dR / dt &nbsp;= &nbsp;&gamma; &middot; I</div>
          <div className="text-signal font-semibold">dH / dt &nbsp;= &nbsp;0.04 &middot; &sigma; &middot; E &minus; H / 8</div>
        </div>

        <p className="mt-4 font-mono text-xs text-ink-soft leading-relaxed">
          Solver: Forward Euler, dt = 0.1 day, 300 days (3,000 steps). Defaults: N = 100,000;
          E₀ = 20; I₀ = 10; β = 0.30; σ = 1/5.2; γ = 1/7; R₀ = β/γ = 2.1.
          Intervention multiplies β by (1 − effect) from the chosen day.
        </p>
      </section>

      {/* Allocation */}
      <section className="mt-14 pt-8 border-t border-rule-strong">
        <p className="font-mono text-xs uppercase tracking-[0.12em] text-ink-soft">
          02 / Bed allocation optimisation
        </p>
        <h2 className="mt-2 font-serif text-3xl font-semibold text-ink">
          Fractional knapsack formulation
        </h2>
        <div className="mt-6 bg-paper-warm border-l-2 border-safe p-6 font-mono text-sm sm:text-base leading-loose text-ink overflow-x-auto">
          <div>minimise &nbsp;&Sigma;<sub>r</sub> w<sub>r</sub> &middot; max(D<sub>r</sub> &minus; x<sub>r</sub>, 0)</div>
          <div>subject to &nbsp;&Sigma;<sub>r</sub> x<sub>r</sub> &le; B, &nbsp;&nbsp;0 &le; x<sub>r</sub> &le; D<sub>r</sub></div>
        </div>
        <p className="mt-4 text-sm text-ink-muted leading-relaxed">
          Because bed counts can be treated continuously across zones, filling zones in
          descending order of clinical priority weight (<em>greedy</em>) is provably optimal.
          At peak demand (439 beds) with B = 328, greedy yields a weighted shortfall of{" "}
          <strong className="text-ink font-mono">111</strong> versus{" "}
          <strong className="text-ink font-mono">186</strong> (equal split, 40.6% worse) and{" "}
          <strong className="text-ink font-mono">252</strong> (proportional split).
        </p>
      </section>

      {/* Worked calculation */}
      <section className="mt-14 pt-8 border-t border-rule-strong">
        <p className="font-mono text-xs uppercase tracking-[0.12em] text-ink-soft">
          03 / Worked calculation
        </p>
        <h2 className="mt-2 font-serif text-3xl font-semibold text-ink">
          Trace the maths step by step
        </h2>
        <p className="mt-3 text-sm text-ink-muted leading-relaxed">
          Below is one complete Forward Euler step at the start of the outbreak, followed
          by the exact greedy fill order at peak demand. No black box — every number can
          be checked with a pocket calculator.
        </p>

        {/* Step A: First Euler step */}
        <div className="mt-6 border border-rule-strong bg-paper-warm p-5 sm:p-6">
          <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2 pb-3 border-b border-rule">
            <h3 className="font-serif text-xl font-semibold text-ink">
              A. First Forward Euler step (t = 0 &rarr; t = 0.1 day)
            </h3>
            <span className="font-mono text-xs text-ink-soft">
              S₀ = 99,970 · E₀ = 20 · I₀ = 10 · R₀ = 0 · H₀ = 0
            </span>
          </div>

          <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-6 text-xs sm:text-sm font-mono text-ink leading-relaxed">
            <div className="space-y-1.5">
              <p className="text-[11px] uppercase tracking-wider text-ink-soft mb-2">
                1. Compute daily flow rates
              </p>
              <p>inf &nbsp;= 0.30 &times; 99,970 &times; 10 / 100,000 = <strong>2.9991</strong>/day</p>
              <p>prog = (1 / 5.2) &times; 20 = <strong>3.8462</strong>/day</p>
              <p>rec &nbsp;= (1 / 7) &times; 10 = <strong>1.4286</strong>/day</p>
              <p>dis &nbsp;= 0 / 8 = <strong>0.0000</strong>/day</p>
            </div>

            <div className="space-y-1.5 md:border-l md:border-rule md:pl-6">
              <p className="text-[11px] uppercase tracking-wider text-ink-soft mb-2">
                2. Update each compartment (dt = 0.1)
              </p>
              <p>S(0.1) = 99,970 &minus; 2.9991 &times; 0.1 = <strong>99,969.7001</strong></p>
              <p>E(0.1) = 20 + (2.9991 &minus; 3.8462) &times; 0.1 = <strong>19.9153</strong></p>
              <p>I(0.1) = 10 + (3.8462 &minus; 1.4286) &times; 0.1 = <strong>10.2418</strong></p>
              <p>R(0.1) = 0 + 1.4286 &times; 0.1 = <strong>0.1429</strong></p>
              <p className="text-signal">
                H(0.1) = 0 + (0.04 &times; 3.8462 &minus; 0) &times; 0.1 = <strong>0.0154</strong>
              </p>
            </div>
          </div>

          <p className="mt-4 pt-3 border-t border-rule font-mono text-xs text-safe">
            Conservation check: 99,969.7001 + 19.9153 + 10.2418 + 0.1429 = 100,000.0000
          </p>
        </div>

        {/* Step B: Greedy knapsack fill order */}
        <div className="mt-6">
          <h3 className="font-serif text-xl font-semibold text-ink mb-2">
            B. Greedy fill order at peak demand (438.7 beds, budget B = 328)
          </h3>
          <p className="text-sm text-ink-muted mb-4">
            Zones are sorted by priority weight (highest first). Each zone receives{" "}
            <code className="font-mono text-xs bg-paper-warm px-1 py-0.5">min(demand, remaining)</code>{" "}
            until the 328-bed budget reaches zero.
          </p>

          <div className="overflow-x-auto">
            <table className="w-full text-sm tabular-nums border-collapse">
              <thead>
                <tr className="border-b-2 border-ink text-left">
                  <th className="py-2 pr-3 font-mono text-[11px] uppercase tracking-wider text-ink-soft">Order</th>
                  <th className="py-2 px-2 font-mono text-[11px] uppercase tracking-wider text-ink-soft">Zone</th>
                  <th className="py-2 px-2 font-mono text-[11px] uppercase tracking-wider text-ink-soft text-right">Weight</th>
                  <th className="py-2 px-2 font-mono text-[11px] uppercase tracking-wider text-ink-soft text-right">Demand (D)</th>
                  <th className="py-2 px-2 font-mono text-[11px] uppercase tracking-wider text-safe text-right">Given (x)</th>
                  <th className="py-2 px-2 font-mono text-[11px] uppercase tracking-wider text-ink-soft text-right">Unmet</th>
                  <th className="py-2 pl-2 font-mono text-[11px] uppercase tracking-wider text-ink-soft text-right">Budget left</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-rule font-mono text-xs sm:text-sm">
                <tr>
                  <td className="py-2.5 pr-3 text-ink-soft">1</td>
                  <td className="py-2.5 px-2 font-sans font-medium text-ink">ICU (22%)</td>
                  <td className="py-2.5 px-2 text-right">4</td>
                  <td className="py-2.5 px-2 text-right">96.5</td>
                  <td className="py-2.5 px-2 text-right font-semibold text-safe">96.5</td>
                  <td className="py-2.5 px-2 text-right text-ink-soft">0.0</td>
                  <td className="py-2.5 pl-2 text-right">231.5</td>
                </tr>
                <tr>
                  <td className="py-2.5 pr-3 text-ink-soft">2</td>
                  <td className="py-2.5 px-2 font-sans font-medium text-ink">High-dependency (22%)</td>
                  <td className="py-2.5 px-2 text-right">3</td>
                  <td className="py-2.5 px-2 text-right">96.5</td>
                  <td className="py-2.5 px-2 text-right font-semibold text-safe">96.5</td>
                  <td className="py-2.5 px-2 text-right text-ink-soft">0.0</td>
                  <td className="py-2.5 pl-2 text-right">135.0</td>
                </tr>
                <tr>
                  <td className="py-2.5 pr-3 text-ink-soft">3</td>
                  <td className="py-2.5 px-2 font-sans font-medium text-ink">Isolation (18%)</td>
                  <td className="py-2.5 px-2 text-right">2</td>
                  <td className="py-2.5 px-2 text-right">79.0</td>
                  <td className="py-2.5 px-2 text-right font-semibold text-safe">79.0</td>
                  <td className="py-2.5 px-2 text-right text-ink-soft">0.0</td>
                  <td className="py-2.5 pl-2 text-right">56.0</td>
                </tr>
                <tr className="bg-signal-soft/50">
                  <td className="py-2.5 pr-3 text-ink-soft">4</td>
                  <td className="py-2.5 px-2 font-sans font-medium text-ink">General (38%)</td>
                  <td className="py-2.5 px-2 text-right">1</td>
                  <td className="py-2.5 px-2 text-right">166.7</td>
                  <td className="py-2.5 px-2 text-right font-semibold text-ink">56.0</td>
                  <td className="py-2.5 px-2 text-right font-semibold text-signal">110.7</td>
                  <td className="py-2.5 pl-2 text-right">0.0</td>
                </tr>
              </tbody>
            </table>
          </div>

          <p className="mt-3 text-xs text-ink-muted leading-relaxed">
            Total weighted shortfall = (4 &times; 0) + (3 &times; 0) + (2 &times; 0) + (1 &times; 110.7) ={" "}
            <strong className="font-mono text-ink">110.7 (~111)</strong>. Inspect the exact TypeScript implementation in{" "}
            <a
              href="https://github.com/Jaswant2007/SurgeWatch/blob/main/src/engine/seir.ts"
              target="_blank"
              rel="noreferrer"
              className="text-ink underline underline-offset-4 decoration-rule-strong hover:decoration-signal font-mono"
            >
              src/engine/seir.ts
            </a>
            .
          </p>
        </div>
      </section>

      {/* Validation checks */}
      <section className="mt-14 pt-8 border-t border-rule-strong">
        <p className="font-mono text-xs uppercase tracking-[0.12em] text-ink-soft">
          04 / Validation checks
        </p>
        <h2 className="mt-2 font-serif text-3xl font-semibold text-ink">
          Three independent proofs
        </h2>

        <div className="mt-6 divide-y divide-rule border-t border-b border-rule">
          <div className="py-5 grid grid-cols-1 sm:grid-cols-12 gap-4 items-baseline">
            <p className="sm:col-span-4 font-medium text-ink">Population conservation</p>
            <p className="sm:col-span-5 font-mono text-sm text-ink-muted">
              Max drift = 1.89 &times; 10⁻¹⁰ (target &lt; 10⁻⁹)
            </p>
            <p className="sm:col-span-3 sm:text-right font-mono text-xs font-semibold text-safe uppercase tracking-wider">
              Pass
            </p>
          </div>
          <div className="py-5 grid grid-cols-1 sm:grid-cols-12 gap-4 items-baseline">
            <p className="sm:col-span-4 font-medium text-ink">Final-size equation</p>
            <p className="sm:col-span-5 font-mono text-sm text-ink-muted">
              z = 1 &minus; e<sup>&minus;R₀z</sup>: 82.2% vs model 82.3%
            </p>
            <p className="sm:col-span-3 sm:text-right font-mono text-xs font-semibold text-safe uppercase tracking-wider">
              Pass
            </p>
          </div>
          <div className="py-5 grid grid-cols-1 sm:grid-cols-12 gap-4 items-baseline">
            <p className="sm:col-span-4 font-medium text-ink">RK45 cross-check</p>
            <p className="sm:col-span-5 font-mono text-sm text-ink-muted">
              Peak I: 9,695 (RK45) vs 9,716 (Euler) — 0.22% apart
            </p>
            <p className="sm:col-span-3 sm:text-right font-mono text-xs font-semibold text-safe uppercase tracking-wider">
              Pass
            </p>
          </div>
        </div>
      </section>

      {/* Honest limits */}
      <section className="mt-14 pt-8 border-t border-rule-strong">
        <p className="font-mono text-xs uppercase tracking-[0.12em] text-ink-soft">
          05 / Assumptions &amp; honest limits
        </p>
        <ul className="mt-5 space-y-3 text-sm text-ink-muted leading-relaxed list-disc pl-5">
          <li>
            <strong className="text-ink">Homogeneous mixing:</strong> everyone has the same
            chance of contacting everyone else. Real cities have age bands, households, and
            commuter clusters.
          </li>
          <li>
            <strong className="text-ink">Fixed parameters:</strong> outside the single step
            intervention, β, σ, γ, hospitalisation fraction, and length of stay stay constant.
          </li>
          <li>
            <strong className="text-ink">Illustrative zone shares &amp; weights:</strong>{" "}
            ICU (22%, w=4), High-dependency (22%, w=3), Isolation (18%, w=2), and General
            (38%, w=1) are placeholders for planning discussions and can be edited live.
          </li>
          <li>
            <strong className="text-ink">Beds only:</strong> the model does not yet constrain
            nursing ratios, ventilators, or liquid-oxygen supply chains.
          </li>
        </ul>
      </section>

      {/* References */}
      <section className="mt-14 pt-8 border-t border-rule-strong">
        <p className="font-mono text-xs uppercase tracking-[0.12em] text-ink-soft">
          06 / References
        </p>
        <ol className="mt-4 space-y-2.5 text-sm text-ink-muted list-decimal pl-5 leading-relaxed">
          <li>
            Grasselli G, Pesenti A, Cecconi M. Critical Care Utilization for the COVID-19
            Outbreak in Lombardy, Italy. <em>JAMA</em> (2020).
          </li>
          <li>
            <em>The Quint</em>, 5 May 2021 — Chennai COVID-19 bed availability report
            (ordinary beds vs oxygen beds).
          </li>
          <li>
            Associated Press / NBC News — Construction and staffing of Huoshenshan Hospital,
            Wuhan (January–February 2020).
          </li>
        </ol>
      </section>
    </div>
  );
}
