(() => {
  "use strict";

  const plot = document.getElementById("plot");
  const key = document.getElementById("chart-key");
  const title = document.getElementById("chart-title");
  const names = { water: "Water", eg50: "50% ethylene glycol", custom: "Custom coolant" };
  const labels = { flow: "Flow rate", power: "Heating power", rise: "Temperature rise" };
  const units = {
    metric: { power: "kW", flow: "L/min", rise: "°C" },
    us: { power: "kW", flow: "US gpm", rise: "°F" }
  };
  const tick = n => n >= 1e5 || (n > 0 && n < .001) ? n.toExponential(1) : String(+n.toPrecision(4));
  let chart = null;

  function clear() {
    chart = null;
    title.textContent = "Operating curve";
    plot.replaceChildren();
    key.replaceChildren();
    plot.onpointermove = plot.onpointerleave = plot.onpointercancel = null;
    plot.setAttribute("aria-label", "Enter valid inputs to plot the curve.");
  }

  function update(config) {
    if (!config?.solved || !config.input || !units[config.unit]) return clear();
    const { solved, unit, rating, fmt } = config;
    const input = { ...config.input };
    const { mode, fluid } = input;
    if (!labels[mode] || !names[fluid]) return clear();
    const fluids = [fluid, fluid === "water" ? "eg50" : "water"];
    const variable = mode === "flow" ? "power" : "flow";
    const fixed = mode === "rise" ? "power" : "rise";
    const factor = k => unit === "metric" ? 1 : { power: 1, flow: 1 / 3.785411784, rise: 1.8 }[k];
    const x = solved[variable] * factor(variable);
    if (!Number.isFinite(x) || x <= 0) return clear();
    const xu = units[unit][variable], yu = units[unit][mode];
    const xLabel = labels[variable], yLabel = mode === "power" ? "Power" : labels[mode];
    const format = (k, value) => k === "power" ? rating(value) : fmt(value);
    const base = variable === "power" ? 36 : unit === "metric" ? 60 : 16;
    const zoom = x < base * .12 || x > base;
    const min = mode === "rise" ? (zoom ? x * .4 : base / 10) : 0;
    const max = zoom ? x * 2 : base;

    // Every point is an independent heat balance, including each comparison.
    // In rise mode the mean temperature and properties change along the curve.
    function sample(z) {
      const active = z === x;
      const metricX = active ? solved[variable] : z / factor(variable);
      const results = fluids.map(id => {
        try {
          return Thermal.solve({ ...input, fluid: id, [variable]: metricX });
        } catch {
          return null;
        }
      });
      return {
        z, active, results,
        values: results.map(r => r ? r[mode] * factor(mode) : null)
      };
    }

    // Keep the exact original operating point even between sampling intervals.
    const points = [x];
    for (let i = 0; i <= 100; i++) {
      const z = min + (max - min) * i / 100;
      if (z > 0 && Math.abs(z - x) > 8 * Number.EPSILON * x) points.push(z);
    }
    const rows = points.sort((a, b) => a - b).map(sample);
    const active = rows.find(r => r.active);
    if (!active?.results[0]) return clear();
    const y = active.values[0];
    const available = rows.some(r => r.results[1]);
    const series = fluids.map(id => names[id]);
    const readout = v => v == null ? "Out of range" : `${format(mode, v)} ${yu}`;
    chart = { x, y, mode, variable, fixed, input, unit, fluids, series, xLabel, yLabel,
      xu, yu, min, max, rows, sample, active, format, readout };

    title.textContent = `${yLabel} vs. ${xLabel.toLowerCase()}`;
    key.replaceChildren(...series.map((name, i) => {
      const el = document.createElement("span");
      el.textContent = i && !available ? `${name} (out of range)` : name;
      return el;
    }));
    plot.setAttribute("aria-label", `${title.textContent}. At ${format(variable, x)} ${xu}, ` +
      `${series[0]}: ${readout(y)}. ${series[1]}: ${readout(active.values[1])}. ` +
      `Inlet ${input.inlet} °C. ${labels[fixed]} ${input[fixed]} ${units.metric[fixed]}.`);
    draw();
  }

  function draw() {
    if (!chart || !plot.clientWidth || !plot.clientHeight) return;
    const { x, y, mode, variable, series, xLabel, xu, yu, min, max, rows, sample, active, format, readout } = chart;
    const w = plot.clientWidth, h = plot.clientHeight;
    const peak = Math.max(...rows.flatMap(row => row.values).filter(Number.isFinite));
    const exp = 10 ** Math.floor(Math.log10(peak / 4));
    const step = [1, 1.25, 1.5, 2, 2.5, 3, 4, 5, 6, 7.5, 8, 10].map(v => v * exp).find(v => v * 4 >= peak) || peak / 4;
    const top = 4 * step;
    const left = 16 + Math.max(...[1, 2, 3, 4].map(n => tick(step * n).length)) * 6.7;
    const right = w - Math.max(22, tick(max).length * 3.6 + 3), bottom = h - 46, upper = 25;
    const px = n => left + (n - min) / (max - min) * (right - left);
    const py = n => bottom - (bottom - upper) * n / top;
    const xx = px(x), yy = py(y);
    const parts = [`<svg width="${w}" height="${h}" xmlns="http://www.w3.org/2000/svg" font-family="inherit" font-size="11.5" fill="#62758e" aria-hidden="true">
      <defs><linearGradient id="wash" x2="0" y2="1"><stop stop-color="#2c85f9" stop-opacity=".22"/><stop offset="1" stop-color="#2c85f9" stop-opacity=".025"/></linearGradient></defs>
      <text x="0" y="11">${yu}</text><text x="${(left+right)/2}" y="${h-3}" text-anchor="middle">${xLabel} (${xu})</text>`];
    for (let i = 0; i <= 4; i++) {
      const v = i * step, y0 = py(v);
      parts.push(`<path d="M${left} ${y0}H${right}" stroke="${i ? "#d9e3ef" : "#ccd8e5"}" stroke-dasharray="${i ? "4 4" : "none"}"/><text x="${left-11}" y="${y0+4}" text-anchor="end">${tick(v)}</text>`);
    }
    const preferred = w < 410 ? 3 : mode === "rise" ? 6 : xu === "US gpm" ? 8 : 6;
    const ticks = Math.min(preferred, Math.max(2, Math.floor((right - left) / Math.max(35, tick(max).length * 7 + 14))));
    for (let i = 0; i <= ticks; i++) {
      const z = min + (max - min) * i / ticks;
      parts.push(`<text x="${px(z)}" y="${bottom + 20}" text-anchor="middle">${tick(+z.toPrecision(3))}</text>`);
    }

    // Split paths at invalid samples so no line or fill crosses a missing range.
    function segments(n) {
      const runs = [];
      let run;
      for (const row of rows) {
        const value = row.values[n];
        if (value == null) { run = null; continue; }
        if (!run) { run = []; runs.push(run); }
        run.push([px(row.z).toFixed(2), py(value).toFixed(2)]);
      }
      return runs.map(points => ({
        path: "M" + points.map(p => p.join(" ")).join("L"),
        first: points[0][0], last: points[points.length - 1][0], single: points.length === 1 ? points[0] : null
      }));
    }
    const selected = segments(0);
    for (const line of selected) {
      parts.push(`<path d="${line.path} L${line.last} ${bottom}H${line.first}Z" fill="url(#wash)"/>`);
    }
    for (const line of segments(1)) {
      if (line.single) {
        parts.push(`<circle cx="${line.single[0]}" cy="${line.single[1]}" r="3.5" fill="#94a9c1"/>`);
        continue;
      }
      parts.push(`<path d="${line.path}" fill="none" stroke="#94a9c1" stroke-width="2.2" stroke-dasharray="6 5"/>`);
    }
    for (const line of selected) {
      parts.push(`<path d="${line.path}" fill="none" stroke="#1163de" stroke-width="3" stroke-linejoin="round"/>`);
    }
    const tag = readout(y);
    const tw = tag.length * 7 + 17, tx = Math.max(left, Math.min(right - tw, xx - tw / 2)), ty = Math.max(0, yy - 44);
    parts.push(`<path d="M${xx} ${yy} V${bottom}" stroke="#3987f0" stroke-width="1.3" stroke-dasharray="4 3"/>
      <circle cx="${xx}" cy="${yy}" r="10" fill="#1163de" opacity=".14"/><circle cx="${xx}" cy="${yy}" r="6" stroke="white" stroke-width="2.5" fill="#1163de"/>
      <g class="tag"><rect x="${tx}" y="${ty}" width="${tw}" height="25" rx="6" fill="#1163de"/><text x="${tx+tw/2}" y="${ty+16.5}" fill="white" font-size="12" font-weight="600" text-anchor="middle">${tag}</text></g>
      <path id="crosshair" stroke="#426183" stroke-dasharray="3 3" fill="none"/></svg><div class="hover" hidden></div>`);
    plot.innerHTML = parts.join("");
    const tip = plot.querySelector(".hover"), line = plot.querySelector("#crosshair"), tagBox = plot.querySelector(".tag");
    tip.style.maxWidth = `${w}px`;
    tip.style.whiteSpace = "pre-line";
    tip.style.overflowWrap = "anywhere";
    const dismiss = () => { tip.hidden = true; line.removeAttribute("d"); tagBox.style.visibility = "visible"; };
    plot.onpointerleave = plot.onpointercancel = dismiss;
    plot.onpointermove = event => {
      const box = plot.getBoundingClientRect(), cx = event.clientX - box.left, cy = event.clientY - box.top;
      if (cx < left || cx > right || cy < upper || cy > bottom) return dismiss();
      const row = Math.abs(cx - xx) <= 3 ? active : sample(min + (cx - left) / (right - left) * (max - min));
      const pos = px(row.z);
      tip.hidden = false;
      tip.textContent = `${xLabel}: ${format(variable, row.z)} ${xu}` +
        row.values.map((v, i) => `\n${series[i]}: ${readout(v)}`).join("");
      line.setAttribute("d", `M${pos} ${upper}V${bottom}`);
      tagBox.style.visibility = "hidden";
      tip.style.left = Math.max(0, pos + tip.offsetWidth + 10 > w ? pos - tip.offsetWidth - 10 : pos + 10) + "px";
      tip.style.top = (cy > (upper + bottom) / 2 ? upper : Math.max(upper, bottom - tip.offsetHeight)) + "px";
    };
  }

  new ResizeObserver(draw).observe(plot);

  function csv() {
    const asFile = text => new Blob(["\uFEFF" + text], { type: "text/csv;charset=utf-8" });
    if (!chart) return asFile("");
    const { input, fluids, fixed, series, xLabel, yLabel, xu, yu, rows } = chart;
    const assumptions = {
      eg50: "DOWTHERM SR-1 50% ethylene glycol by volume; linear interpolation at mean temperature",
      water: "Water at atmospheric pressure; approximate constant properties",
      custom: "Custom coolant; user-supplied constant properties"
    };
    const models = fluids.map(fluid => [assumptions[fluid], ...Thermal.bounds({ ...input, fluid })]);
    const columns = ["Model", "Minimum temperature (°C)", "Maximum temperature (°C)", "Status",
      "Power (kW)", "Flow (L/min)", "Temperature rise (K)", "Outlet (°C)", "Mean (°C)",
      "Specific heat (kJ/kg·K)", "Density (kg/L)"];
    const header = [
      `${xLabel} (${xu})`, ...series.map(name => `${name} plotted ${yLabel} (${yu})`),
      `Fixed ${labels[fixed].toLowerCase()} (${units.metric[fixed]})`, "Inlet (°C)",
      ...series.flatMap(name => columns.map(column => `${name} ${column}`)), "Operating point"
    ];
    // Use full round-trip decimal strings, never the rounded display labels.
    // Preserve the original SI operating point even in US display mode.
    const data = rows.map(row => [
      row.z, ...row.values, input[fixed], input.inlet,
      ...row.results.flatMap((r, i) => [
        ...models[i], r ? "Valid" : "Out of range",
        r?.power, r?.flow, r?.rise, r?.outlet, r?.mean, r?.cp, r?.rho
      ]),
      row.active ? "Yes" : ""
    ]);
    const escape = cell => {
      const text = String(cell ?? "");
      return /[",\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
    };
    return asFile([header, ...data].map(row => row.map(escape).join(",")).join("\r\n"));
  }

  window.Curve = Object.freeze({ update, csv });
})();
