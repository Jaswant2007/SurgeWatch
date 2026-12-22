import assert from "node:assert/strict";
import {
  allocateBeds,
  DEFAULT_PARAMS,
  DEFAULT_ZONES,
  findBestLockdownStart,
  simulateEuler,
  simulateLockdownWindow,
} from "./seir.ts";

const base = simulateEuler(DEFAULT_PARAMS, false);

assert.equal(Math.round(base.peakI), 9716, `Expected peak I 9716, got ${base.peakI}`);
assert.equal(Math.round(base.peakIDay), 110, `Expected peak I day 110, got ${base.peakIDay}`);
assert.equal(Math.round(base.peakH), 439, `Expected peak H 439, got ${base.peakH}`);
assert.equal(Math.round(base.peakHDay), 111, `Expected peak H day 111, got ${base.peakHDay}`);
assert.ok(Math.abs(base.attackRate * 100 - 82.26) < 0.2, `Attack rate mismatch: ${base.attackRate}`);
assert.equal(Math.round(base.sEnd), 17737, `Expected S(300)=17737, got ${base.sEnd}`);
assert.ok(base.maxDrift < 1e-9, `Drift too high: ${base.maxDrift}`);
assert.equal(Math.round(base.overStart ?? -1), 95, `Overload start mismatch: ${base.overStart}`);
assert.equal(Math.round(base.overEnd ?? -1), 128, `Overload end mismatch: ${base.overEnd}`);
assert.equal(Math.round(base.daysOver), 33, `Days over mismatch: ${base.daysOver}`);
assert.equal(Math.round(base.shortfall), 111, `Shortfall mismatch: ${base.shortfall}`);
assert.equal(Math.round(base.buildByDay ?? -1), 85, `Build-by day mismatch: ${base.buildByDay}`);

const d40 = simulateEuler({ ...DEFAULT_PARAMS, intDay: 40, intEff: 33 }, true);
const d80 = simulateEuler({ ...DEFAULT_PARAMS, intDay: 80, intEff: 33 }, true);
const d100 = simulateEuler({ ...DEFAULT_PARAMS, intDay: 100, intEff: 33 }, true);
assert.equal(Math.round(d40.peakH), 128, `Day 40 peak H mismatch: ${d40.peakH}`);
assert.equal(Math.round(d80.peakH), 227, `Day 80 peak H mismatch: ${d80.peakH}`);
assert.equal(Math.round(d100.peakH), 398, `Day 100 peak H mismatch: ${d100.peakH}`);
assert.equal(Math.round(d100.daysOver), 20, `Day 100 days over mismatch: ${d100.daysOver}`);

const alloc = allocateBeds(DEFAULT_PARAMS.beds, base.peakH, DEFAULT_ZONES);
assert.equal(Math.round(alloc.wsGreedy), 111, `Greedy shortfall mismatch: ${alloc.wsGreedy}`);
assert.equal(Math.round(alloc.wsEqual), 186, `Equal shortfall mismatch: ${alloc.wsEqual}`);
assert.equal(Math.round(alloc.wsProportional), 252, `Proportional shortfall mismatch: ${alloc.wsProportional}`);
assert.ok(Math.abs(alloc.pctLowerVsEqual - 40.6) < 0.2, `Pct lower mismatch: ${alloc.pctLowerVsEqual}`);

// Lockdown Finder checks
const noLd = simulateLockdownWindow(DEFAULT_PARAMS, null, 30, 0);
const guessZero = simulateLockdownWindow(DEFAULT_PARAMS, 80, 30, 0);
const bestZero = findBestLockdownStart(DEFAULT_PARAMS, 30, 0);
assert.equal(noLd.peakI, guessZero.peakI, "Strength 0 guess must equal no-lockdown");
assert.equal(noLd.peakI, bestZero.bestRun.peakI, "Strength 0 best must equal no-lockdown");

const guess60 = simulateLockdownWindow(DEFAULT_PARAMS, 80, 30, 60);
const best60 = findBestLockdownStart(DEFAULT_PARAMS, 30, 60);
assert.ok(best60.bestRun.peakI <= guess60.peakI, "Best peak must not exceed guess peak");
assert.ok(best60.bestRun.maxDrift < 1e-9, `Lockdown conservation drift too high: ${best60.bestRun.maxDrift}`);
console.log(
  `Lockdown 30d/60%: bestStart=d${best60.bestStartDay} (peakI=${Math.round(best60.bestRun.peakI)}), guess d80 (peakI=${Math.round(guess60.peakI)}), noLockdown (peakI=${Math.round(noLd.peakI)}), drift=${best60.bestRun.maxDrift.toExponential(2)}`
);

console.log("ALL SURGEWATCH ENGINE UNIT TESTS PASSED");
