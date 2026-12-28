// Offline regression checks. Run node scripts/check.cjs from the project root.
"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
global.window = {};
require("../src/thermal.js");
require("../src/catalog.js");
const { Thermal, Catalog } = window;
let solved = 0, rejected = 0;

// Calculate expected power from mass flow before testing any solver direction.
function checkPoint(fluid, inlet, rise, cp, kgPerM3) {
  for (const flow of [1, 12, 30, 50, 75]) {
    const power = (flow * kgPerM3 / 60000) * cp * rise;
    const expected = { power, flow, rise, inlet, outlet: inlet + rise, mean: inlet + rise / 2, cp, rho: kgPerM3 / 1000 };
    for (const mode of ["power", "flow", "rise"]) {
      const actual = Thermal.solve({ ...fluid, inlet, power, flow, rise, mode, [mode]: undefined });
      for (const [key, value] of Object.entries(expected)) {
        assert.ok(Math.abs(actual[key] - value) < 1e-9, mode + ": " + key + " should be " + value);
      }
      solved++;
    }
  }
}

// DOWTHERM SR-1, 50% ethylene glycol by volume, page 2. Density in kg/m³.
// https://pwai.co.th/wp-content/uploads/2019/04/DowthermSR-1-Tech-Data-Sheet.pdf
const dow = [
  [-30, 3.090, 1090.31], [-20, 3.129, 1088.15], [10, 3.245, 1078.72],
  [40, 3.361, 1064.91], [65, 3.457, 1050.05], [90, 3.554, 1032.15], [120, 3.670, 1006.66]
];
const eg = { fluid: "eg50" };
assert.deepEqual(Thermal.bounds(eg), [-30, 120]);
for (const [mean, cp, density] of dow.slice(1, -1)) checkPoint(eg, mean - 5, 10, cp, density);
for (let i = 1; i < dow.length; i++) {
  const [start, c0, d0] = dow[i - 1], [end, c1, d1] = dow[i];
  checkPoint(eg, start, end - start, (c0 + c1) / 2, (d0 + d1) / 2);
}
const water = { fluid: "water" };
const custom = { fluid: "custom", minTemp: -40, maxTemp: -5, cp: 3.6, rho: 1.05 };
checkPoint(water, 1, 98, 4.2, 1000);
checkPoint(water, 98.9, 0.1, 4.2, 1000);
checkPoint(custom, -40, 35, 3.6, 1050);
const point = { ...eg, mode: "power", inlet: 35, flow: 30, rise: 10 };
assert.equal(Thermal.solve(point).power.toFixed(2), "17.90");
assert.equal(Thermal.solve({ ...water, mode: "rise", inlet: 10, power: 20, flow: 30 }).rise.toFixed(2), "9.52");

function reject(changes) {
  assert.throws(() => Thermal.solve({ ...point, ...changes }), Error);
  rejected++;
}
for (const value of [null, undefined, "", "  ", "bad", NaN, Infinity, true]) {
  reject({ inlet: value });
  reject({ flow: value });
}
for (const key of ["cp", "rho", "minTemp", "maxTemp"]) reject({ ...custom, inlet: -20, [key]: "" });
for (const invalid of [
  { flow: 0 }, { rise: -1 }, { inlet: -31 }, { inlet: 111 }, { ...water, inlet: 0 },
  { ...custom, inlet: -10 }, { ...custom, inlet: -20, maxTemp: -41 },
  { mode: "rise", power: 35, flow: 1 }, { mode: "flow", power: 0 }
]) reject(invalid);

const ids = (power, voltage = 800, control = "can") =>
  Catalog.match({ power, voltage, control }).map(s => s.id).join("");
const cutoff = Thermal.solve({ ...point, ...water, flow: 25.7143 }).power;
assert.ok(Math.abs(cutoff - 18.00001) < 1e-10);
assert.equal(ids(18), "ABQ");
assert.equal(ids(cutoff), "BQ");
assert.equal(ids(20), "BQ");
assert.equal(ids(20, 600, "thermostat"), "E");
assert.equal(ids(20, 400), "");
assert.equal(ids(35), "Q");
assert.equal(ids(36), "");
for (const s of Catalog.series) {
  for (const voltage of [600, 800]) {
    for (const kw of [s.min, s.max]) assert.ok(ids(kw, voltage, s.control).includes(s.id));
    for (const kw of [s.min - .01, s.max + .01]) assert.ok(!ids(kw, voltage, s.control).includes(s.id));
  }
}
const dual = { dual: true, battery: 24, cabin: 8, control: "can", voltage: 600 };
assert.deepEqual(Catalog.screen(dual).matches, [Catalog.dual]);
assert.ok(Catalog.screen({ ...dual, battery: 25, cabin: 7 }).review);
const products = [...Catalog.series, Catalog.dual];
assert.equal(products.map(s => s.id).sort().join(""), "ABDEHKNQWZ");
for (const { id, url } of products) {
  const file = id === "D" ? "D.jpg" : id + ".webp";
  assert.ok(fs.statSync(path.join(__dirname, "../assets/products", file)).size > 0);
  assert.equal(new URL(url).origin, "https://www.evptc.com");
}
console.log(solved + " calculations passed, " + rejected + " invalid requests rejected, " + products.length + " series checked.");
