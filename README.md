# SurgeWatch

**Outbreak forecasting and hospital capacity planning for Problem P8**

[![Live Website](https://img.shields.io/badge/live-surgewatch.vercel.app-0f766e)](https://surgewatch.vercel.app/)
[![React](https://img.shields.io/badge/React-19-149eca)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.7-3178c6)](https://www.typescriptlang.org/)
[![Vite](https://img.shields.io/badge/Vite-6-646cff)](https://vite.dev/)

> SurgeWatch forecasts disease spread, identifies when hospital demand will exceed capacity, calculates the latest safe surge-build date, and finds a priority-based way to allocate limited beds across hospital zones.

**Live application:** https://surgewatch.vercel.app/

## Why it matters

Hospitals do not always fail because there are no beds anywhere. They fail when the beds of the required type run out: ICU, high-dependency, isolation, or general beds may not be interchangeable.

SurgeWatch helps decision makers answer:

- How many beds will be needed, and on what day will demand peak?
- When should extra surge capacity start being opened?
- How many days will the hospital operate above its bed limit?
- How should limited beds be shared across care zones?
- How does intervention timing change the outcome?

## Live features

- **Three role-based views**
  - District Officer: warning date, timeline, intervention presets, charts, and Monte Carlo uncertainty
  - Hospital Admin: editable ICU, high-dependency, isolation, and general-bed priorities
  - Analyst: all model sliders, daily tables, population-drift audit, and CSV export
- **SEIR + hospital bed simulation** for 300 days using Forward Euler with `dt = 0.1`
- **Intervention scenarios** for a 33% transmission cut starting on day 40, 80, or 100
- **Optimal priority allocation** using a fractional-knapsack greedy algorithm
- **Dynamic and peak-day bed allocation** across four hospital zones
- **Intervention heatmap** for transmission-cut and start-day combinations
- **Intervention and lockdown strategy finders**
- **Monte Carlo uncertainty analysis**
- **Least-squares beta fitting from uploaded case data**
- **Shareable URL state**, copy-link action, print-friendly layout, and CSV export
- **Built-in Suwa assistant** for plain-English explanations and live “what if” calculations
- **Offline single-file prototype** at `/outbreak_prototype.html`

## Default baseline

The live application starts with the following illustrative parameters:

| Parameter | Default |
|---|---:|
| Population, `N` | 100,000 |
| Exposed at start, `E0` | 20 |
| Infectious at start, `I0` | 10 |
| Transmission rate, `beta` | 0.30/day |
| Incubation period | 5.2 days |
| Infectious period | 7.0 days |
| Initial reproduction number, `R0` | 2.10 |
| Hospital admission share | 4.0% |
| Mean bed stay | 8 days |
| Available beds | 328 |
| Surge build lead time | 10 days |

Without intervention, the baseline is approximately:

| Result | Value |
|---|---:|
| Peak infectious people | 9,716 on day 110 |
| Peak occupied beds | 439 on day 111 |
| First overload day | Day 95 |
| Final overload day | Day 128 |
| Days over the 328-bed limit | 33 |
| Peak bed shortfall | 111 |
| Latest recommended build-start day | Day 85 |
| Attack rate by day 300 | 82.3% |

These are illustrative competition/model numbers, not real patient or hospital predictions.

## Model

SurgeWatch uses an SEIR model plus a hospital occupancy compartment:

```text
dS/dt = -beta * S * I / N
dE/dt =  beta * S * I / N - sigma * E
dI/dt =  sigma * E - gamma * I
dR/dt =  gamma * I
dH/dt =  hospPct * sigma * E - H / los

sigma = 1 / incubation
gamma = 1 / infectious
R0 = beta / gamma
```

The browser model is simulated with Forward Euler at `dt = 0.1` day for 300 days.

## Bed allocation

The planner minimises weighted unmet bed demand:

```text
minimise  sum(weight[r] * max(demand[r] - allocated[r], 0))
subject to  sum(allocated[r]) <= availableBeds
             and 0 <= allocated[r] <= demand[r]
```

The default clinical priorities are:

| Zone | Share of peak demand | Priority weight |
|---|---:|---:|
| ICU | 22% | 4 |
| High-dependency | 22% | 3 |
| Isolation | 18% | 2 |
| General | 38% | 1 |

Because beds can be allocated continuously, filling the highest-weight zone first is optimal for this weighted-shortfall objective.

## Validation

The `/method` page and browser engine expose the following checks:

- Population conservation: `S + E + I + R` is checked against the initial population
- Final-size equation: the analytical result is compared with the simulation
- RK4 reference: the primary Euler result is compared with a higher-accuracy solver
- Step-size convergence: `dt = 1, 0.5, 0.1, 0.05`
- Worked first Euler step and greedy allocation calculation

## Screenshots

The repository includes five product screenshots:

| Controls | Scenarios | Warning | Allocation | Export |
|---|---|---|---|---|
| [Controls](public/screenshots/step-01-controls.png) | [Scenarios](public/screenshots/step-02-scenarios.png) | [Warning](public/screenshots/step-03-banner.png) | [Allocation](public/screenshots/step-04-allocation.png) | [Export](public/screenshots/step-05-export.png) |

## Run the website locally

Requirements: Node.js and npm.

```bash
npm install
npm run dev
```

Open the local URL printed by Vite, usually `http://localhost:5173`.

### Build and test

```bash
npm test
npm run build
```

The test command runs the SEIR engine tests. The build command runs TypeScript checking and creates the production bundle in `dist/`.

## Run the Python analysis

The standalone Python implementation is in `code.py`.

```bash
python -m pip install numpy scipy matplotlib
python code.py
```

This script prints baseline results, intervention comparisons, bed allocation, and validation checks. It also creates `surgewatch_results.png`.

The Python script and the React application implement the same baseline model and allocation rule. The browser app adds interactive scenario tools, role views, URL sharing, fitting, and uncertainty analysis.

## Project structure

```text
.
├── src/
│   ├── App.tsx                 # Routes
│   ├── components/             # Layout, charts, panels, and Suwa chat
│   ├── engine/
│   │   ├── seir.ts             # SEIR and bed-allocation engine
│   │   ├── analysis.ts         # Fitting and advanced analysis
│   │   ├── seir.worker.ts      # Browser worker for simulation
│   │   └── urlState.ts         # Shareable scenario URL encoding
│   ├── hooks/                  # Simulation and UI hooks
│   └── pages/                  # Home, Why, Planner, Demo, Method, About
├── public/
│   ├── outbreak_prototype.html # Standalone offline prototype
│   └── screenshots/            # Product workflow images
├── code.py                     # Standalone Python analysis
├── surgewatch_results.png      # Python-generated chart
├── Problem_P8_Disease_Spread_and_Beds.pptx
├── PPT_Slides/                 # Presentation source/assets
└── package.json
```

## Routes

| Route | Purpose |
|---|---|
| `/` | Product overview and baseline headline figures |
| `/why` | Real-world bed-surge examples |
| `/planner` | Interactive role-based planning dashboard |
| `/how-to-use` | Five-step website workflow |
| `/demo` | Direct demo links, parameter glossary, and chart guide |
| `/method` | Equations and live validation |
| `/about` | Project context, team, stack, and roadmap |

## Important limitations

- Parameters, clinical shares, and priority weights are illustrative.
- The model assumes uniform mixing and a single-wave, homogeneous population.
- It does not model births, deaths, age groups, vaccination, or waning immunity.
- Intervention effectiveness is applied as an instantaneous beta reduction.
- Zone allocation is a planning abstraction, not a patient-level triage recommendation.
- The standalone prototype is not a clinical decision-support system.

## Roadmap

- Fit transmission rate directly to uploaded daily case counts
- Add time-varying and age-stratified severity
- Add multi-hospital and live bed-registry support
- Add cost-aware surge-opening plans
- Expand uncertainty and stochastic analysis

## Team

Built by **Jaswant Y** for the MATHMODE 2026 / Problem P8 competition.

## References

- Kermack, W. O. and McKendrick, A. G. (1927), *A Contribution to the Mathematical Theory of Epidemics*, Proceedings of the Royal Society A.
- Hethcote, H. W. (2000), *The Mathematics of Infectious Diseases*, SIAM Review.
- Lauer et al. (2020), incubation-period and epidemiological modelling literature.
- Grasselli et al. (2020), *Baseline Characteristics and Outcomes of 1591 ICU Patients with COVID-19*, JAMA.
- The Quint (5 May 2021), Chennai hospital-bed availability report.
- AP / NBC News (2020), reporting on the Huoshenshan field hospital build.
