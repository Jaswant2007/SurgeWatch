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

      {/* Validation checks */}
      <section className="mt-14 pt-8 border-t border-rule-strong">
        <p className="font-mono text-xs uppercase tracking-[0.12em] text-ink-soft">
          03 / Validation checks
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
          04 / Assumptions &amp; honest limits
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
          05 / References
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
