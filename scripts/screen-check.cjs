// Run independently with node scripts/screen-check.cjs. No browser or network.
"use strict";
const assert = require("node:assert/strict");
global.window = {};
require("../src/catalog.js");
const { screen, match, series, dual } = window.Catalog;
const single = { power: 20, voltage: 600, control: "can", minV: 450, maxV: 750 };
const pair = { ...single, dual: true, battery: 24, cabin: 8 };
const ids = list => list.map(item => item.id).join("");
let count = 0;

function check(input, expected) {
  const r = screen(input);
  count++;
  const label = JSON.stringify(input);
  for (const entries of [r.errors, r.warnings]) {
    assert.ok(Array.isArray(entries) && entries.every(s => typeof s === "string" && s.length), label);
  }
  assert.ok(r.excluded.every(x => x.id && x.reason), label);
  assert.equal(r.errors.length > 0, expected === "error", label);
  assert.equal(r.review, expected === "review", label);
  if (r.review) assert.ok(r.warnings.length > 0, label);
  assert.equal(ids(r.matches), r.review || r.errors.length ? "" : expected, label);
  return r;
}

// Expected strings are explicit, in increasing maximum output then ID.
assert.equal(series.length, 9);
assert.equal(ids(match(single)), "BQ");
assert.equal(ids(match({ ...single, power: 32 })), "Q");
for (const [power, expected] of [
  [0.99, "review"], [1, "N"], [3, "NWZ"], [3.01, "WZ"], [5, "WZK"],
  [8, "WZKHA"], [8.01, "KHA"], [12, "KHA"], [12.01, "HA"], [14, "HA"],
  [14.01, "A"], [15, "ABQ"], [18, "ABQ"], [18.0001, "BQ"], [20, "BEQ"],
  [24, "BEQ"], [24.0001, "Q"], [28, "Q"], [35, "Q"], [35.01, "review"]
]) {
  for (const voltage of [600, 800]) {
    const r = check({ power, voltage, control: "any" }, expected);
    assert.match(r.warnings.join(" "), /nominal voltage/i);
  }
}
check(single, "BQ");
check({ ...single, control: "thermostat" }, "E");
check({ ...single, control: "thermostat", power: 5 }, "review");
check({ ...single, power: 2 }, "review");
check({ ...single, control: "other" }, "error");
check({ ...single, dual: "false" }, "error");
check(null, "error");
check(undefined, "error");
for (const v of [undefined, null, "", "   ", true, false, 0, -1, "0", "0x14", "2 kW", NaN, Infinity, "1e999"]) {
  check({ ...single, power: v }, "error");
  check({ ...single, voltage: v }, "error");
  check({ ...pair, battery: v }, "error");
  check({ ...pair, cabin: v }, "error");
}

const eight = { ...single, voltage: "800", minV: "600", maxV: "1000" };
check(eight, "BQ");
check({ ...eight, minV: "599.99" }, "review");
check({ ...eight, maxV: "1000.001" }, "review");
check({ ...single, minV: "420", maxV: "900" }, "review");
check({ ...single, minV: "", maxV: "" }, "BQ");
check({ ...single, minV: 610, maxV: 750 }, "error");
check({ ...single, minV: 450, maxV: 580 }, "error");
check({ ...single, minV: 740, maxV: 450 }, "error");
for (const k of ["minV", "maxV"]) {
  for (const v of ["", " ", null, 0, -1, Infinity, "bad"]) check({ ...single, [k]: v }, "error");
}
for (const voltage of [400, 450, 500, 750, 870, 1000, 1100]) {
  check({ voltage, power: 20 }, "review");
}

const fit = { ...single, length: "370", width: 192, height: "128" };
assert.deepEqual(ids(check(fit, "B").excluded), "Q");
check({ ...fit, control: "any" }, "BE");
check({ ...fit, length: 192, width: 370 }, "review");
check({ ...fit, length: 354, width: 314, height: 124.5 }, "Q");
check({ ...fit, length: 354, width: 314, height: 124.49 }, "review");
check({ ...fit, length: "", width: "", height: "" }, "BQ");
const n = check({ ...fit, power: 1, control: "thermostat" }, "review");
assert.equal(n.excluded[0].id, "N");
assert.match(n.excluded[0].reason, /drawing/i);
for (const k of ["length", "width", "height"]) {
  for (const v of ["", undefined, 0, -1, Infinity, "bad"]) check({ ...fit, [k]: v }, "error");
  check({ ...fit, [k]: Number(fit[k]) - 0.01 }, "review");
}

assert.deepEqual(dual.dimensions, [366, 197, 128]);
assert.equal(dual.weight, 12);
assert.equal(dual.control, "can");
assert.equal(dual.battery, 24);
assert.equal(dual.cabin, 8);
assert.equal(new URL(dual.url).hostname, "www.evptc.com");
assert.deepEqual(check(pair, "D").matches, [dual]);
check({ ...pair, power: undefined }, "D");
check({ ...pair, power: 999, battery: 11.5, cabin: 6, control: "any" }, "D");
check({ ...pair, length: 366, width: 197, height: 128 }, "D");
check({ ...pair, length: 366, width: 197, height: 127.99 }, "review");
check({ ...pair, battery: 25, cabin: 1 }, "review");
check({ ...pair, battery: 1, cabin: 9 }, "review");
check({ ...pair, control: "thermostat" }, "review");
check({ ...pair, minV: 449.9 }, "review");
check({ ...pair, maxV: 750.1 }, "review");
check({ ...pair, ...eight }, "review");
check({ ...pair, minV: 300, maxV: 500, voltage: 400 }, "review");
console.log(count + " independent screening cases passed.");
