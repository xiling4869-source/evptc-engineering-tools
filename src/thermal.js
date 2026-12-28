(() => {
  "use strict";

  // DOWTHERM SR-1, 50% ethylene glycol by volume. Typical properties, page 2:
  // https://pwai.co.th/wp-content/uploads/2019/04/DowthermSR-1-Tech-Data-Sheet.pdf
  // Temperature (°C), specific heat (kJ/(kg·K)), density (kg/L, from kg/m³).
  const glycol = [
    [-30, 3.090, 1.09031],
    [-20, 3.129, 1.08815],
    [ 10, 3.245, 1.07872],
    [ 40, 3.361, 1.06491],
    [ 65, 3.457, 1.05005],
    [ 90, 3.554, 1.03215],
    [120, 3.670, 1.00666]
  ];

  function numeric(value, label) {
    if (typeof value === "string" && /^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i.test(value.trim())) {
      value = Number(value);
    }
    if (!Number.isFinite(value)) throw new Error("Enter a valid " + label + ".");
    return value;
  }

  function positive(value, label) {
    const n = numeric(value, label);
    if (n <= 0) throw new Error("Enter a positive " + label + ".");
    return n;
  }

  // These bounds limit the calculation model, not the heater's operating range.
  function bounds(input) {
    switch (input?.fluid) {
      case "water": return [1, 99];
      case "eg50": return [glycol[0][0], glycol[glycol.length - 1][0]];
      case "custom": {
        const min = numeric(input.minTemp, "minimum coolant temperature (°C)");
        const max = numeric(input.maxTemp, "maximum coolant temperature (°C)");
        if (min <= -273.15) throw new Error("Minimum temperature must exceed absolute zero (−273.15 °C).");
        if (max <= min) throw new Error("Maximum coolant temperature must exceed the minimum.");
        return [min, max];
      }
      default: throw new Error("Choose a coolant or enter custom fluid properties.");
    }
  }

  // Interpolate the two properties separately. Never extrapolate the table.
  function glycolAt(mean) {
    for (let i = 1; i < glycol.length; i++) {
      const [t0, c0, r0] = glycol[i - 1];
      const [t1, c1, r1] = glycol[i];
      if (mean >= t0 && mean <= t1) {
        const f = (mean - t0) / (t1 - t0);
        return { cp: c0 + f * (c1 - c0), rho: r0 + f * (r1 - r0) };
      }
    }
    throw new Error("Mean temperature is outside the SR-1 property table.");
  }

  // Solve for ΔT when the mean temperature, and thus cp and density, depend on ΔT.
  // For this table, cp(Tmean) × rho(Tmean) × ΔT increases over the covered range.
  function glycolRise(inlet, maxRise, heatPerLiter, tolerance, rangeError) {
    function energy(rise) {
      const { cp, rho } = glycolAt(inlet + rise / 2);
      return cp * rho * rise;
    }
    const limit = energy(maxRise);
    if (heatPerLiter > limit + (limit / maxRise) * tolerance) throw new Error(rangeError);
    if (heatPerLiter >= limit) return maxRise;
    const minCapacity = glycol[0][1] * glycol[glycol.length - 1][2];
    let low = 0, high = Math.min(maxRise, heatPerLiter / minCapacity);
    for (let i = 0; i < 64; i++) {
      const mid = (low + high) / 2;
      if (mid === low || mid === high) break;
      const heat = energy(mid);
      if (heat === heatPerLiter) return mid;
      if (heat < heatPerLiter) low = mid;
      else high = mid;
    }
    return (low + high) / 2;
  }

  // Steady-state heat to the coolant. The solved field may be absent or stale.
  function solve(input) {
    const { mode, fluid } = input || {};
    if (!["power", "flow", "rise"].includes(mode)) {
      throw new Error("Choose whether to calculate heat output, flow rate or temperature rise.");
    }
    const [min, max] = bounds(input);
    const inlet = numeric(input.inlet, "inlet temperature (°C)");
    const scope = { eg50: "SR-1 table", water: "Atmospheric water estimate", custom: "Custom coolant range" }[fluid];
    const range = scope + ": " + min + " to " + max + " °C. ";
    if (inlet < min || inlet >= max) throw new Error(range + "Check the inlet and allow for a positive rise.");
    const maxRise = max - inlet;
    // Allow for subtraction at the scale of the temperatures, e.g. 120 - 119.9.
    const tolerance = 32 * Number.EPSILON * Math.max(Math.abs(inlet), Math.abs(max), maxRise);
    const rangeError = range + (mode === "rise"
      ? "Outlet exceeds the upper limit. Increase flow or reduce heat output."
      : "Outlet exceeds the upper limit. Reduce the temperature rise or inlet temperature.");

    // Approximate water properties from the EVLINK calculation guide:
    // https://www.evptc.com/news/ptc-coolant-heater-power-calculation-load-flow-and-temperature-rise-464232.html
    let cp, rho;
    if (fluid === "water") { cp = 4.2; rho = 1; }
    if (fluid === "custom") {
      cp = positive(input.cp, "specific heat capacity (kJ/(kg·K))");
      rho = positive(input.rho, "density (kg/L)");
    }
    let power = mode === "power" ? null : positive(input.power, "heat output (kW)");
    let flow = mode === "flow" ? null : positive(input.flow, "flow rate (L/min)");
    let rise = mode === "rise" ? null : positive(input.rise, "temperature rise (K)");

    if (mode === "rise") {
      const heatPerLiter = power / flow * 60;
      rise = fluid === "eg50" ? glycolRise(inlet, maxRise, heatPerLiter, tolerance, rangeError) : heatPerLiter / (cp * rho);
    }
    // Absorb only floating-point noise from converting or inverting a boundary point.
    if (rise > maxRise + tolerance) throw new Error(rangeError);
    const outlet = Math.min(inlet + rise, max);
    const mean = inlet + rise / 2;
    if (fluid === "eg50") ({ cp, rho } = glycolAt(mean));
    if (mode === "power") power = cp * rho * flow * rise / 60;
    if (mode === "flow") flow = power * 60 / (cp * rho * rise);
    if (![power, flow, rise].every(n => Number.isFinite(n) && n > 0) ||
        !Number.isFinite(mean) || !Number.isFinite(outlet) || outlet <= inlet) {
      throw new Error("The result is outside the calculation range. Check the values and units.");
    }
    return { power, flow, rise, cp, rho, inlet, outlet, mean };
  }

  window.Thermal = Object.freeze({ solve, bounds });
})();
