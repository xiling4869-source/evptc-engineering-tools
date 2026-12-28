<section id="calculator" class="page">
    <div class="page-head">
      <div><h1>Coolant heater calculator</h1><p>Calculate heating power, flow rate or temperature rise for your coolant loop.</p></div>
      <div class="actions">
        <div class="seg unit-toggle" aria-label="Units" role="group">
          <button data-unit="metric" aria-pressed="true">Metric</button>
          <button data-unit="us" aria-pressed="false">US</button>
        </div>
        <button class="btn" id="calc-pdf" disabled><i data-icon="Download"></i>Export PDF</button>
      </div>
    </div>
    <div id="mobile-bar"><strong id="mobile-result"></strong><button id="mobile-next" disabled class="btn primary">Select heater<i data-icon="ArrowRight"></i></button></div>
    <div class="calc-grid">
      <section class="panel settings">
        <div class="row between"><h2><i data-icon="SlidersHorizontal"></i>Input parameters</h2>
          <button class="light reset" id="reset"><i data-icon="RotateCcw"></i>Reset</button>
        </div>
        <div class="field">
          <span class="label">Calculate</span>
          <div class="seg solve" aria-label="Calculate" role="group">
            <button data-mode="power" aria-pressed="true">Power</button>
            <button data-mode="flow" aria-pressed="false">Flow rate</button>
            <button data-mode="rise" aria-pressed="false">Temp. rise</button>
          </div>
        </div>
        <div class="field">
          <label for="fluid">Coolant type</label>
          <div class="select fluid"><i data-icon="Droplets"></i><select id="fluid" autocomplete="off">
            <option value="eg50">50% ethylene glycol</option>
            <option value="water">Water</option>
            <option value="custom">Custom coolant</option>
          </select></div>
          <small id="reference"></small>
          <div class="pair" id="fluid-data" hidden>
            <div><label for="cp">Specific heat</label><div class="number"><input id="cp" type="number" step="any" min="0" inputmode="decimal" placeholder="Required"><span>kJ/kg·K</span></div></div>
            <div><label for="rho">Density</label><div class="number"><input id="rho" type="number" step="any" min="0" inputmode="decimal" placeholder="Required"><span>kg/L</span></div></div>
            <div><label for="minTemp">Minimum temp.</label><div class="number"><input id="minTemp" type="number" step="any" placeholder="Min"><span>°C</span></div></div>
            <div><label for="maxTemp">Maximum temp.</label><div class="number"><input id="maxTemp" type="number" step="any" placeholder="Max"><span>°C</span></div></div>
          </div>
        </div>
        <div class="field thermal-temps">
          <div><label for="inlet">Coolant inlet</label><div class="number"><input type="number" step="any" id="inlet" aria-describedby="inlet-unit"><span id="inlet-unit">°C</span></div></div>
          <div class="outlet"><span class="label">Outlet</span><strong id="outlet">—</strong></div>
          <div class="outlet"><span class="label">Mean</span><strong id="mean">—</strong></div>
        </div>
        <div id="measures"></div>
        <div id="calc-error" class="error" role="alert" hidden></div>
        <details id="method">
          <summary><i data-icon="BookOpen"></i>Calculation method<i data-icon="ChevronDown"></i></summary>
          <div class="description"><strong>P = ρ × c<sub>p</sub> × Q × ΔT / 60</strong>
            <p>For a single pass at steady flow, multiply density (kg/L), specific heat (kJ/kg·K), flow (L/min) and temperature rise (K). Divide by 60 to get heat delivered to the fluid in kW.</p>
            <p id="properties"></p>
            <p>For 50% ethylene glycol by volume, density and specific heat are interpolated separately at the average of inlet and outlet temperatures. The temperature-rise calculation solves for both the outlet and the fluid properties together.</p>
            <p>Both port temperatures must lie within the property model. Check freezing, boiling, pressure, and the heater’s own operating limits separately. Custom properties are treated as constant over your stated range. Custom data use metric units. US flow uses US gallons.</p>
            <p>Allow for system losses and confirm actual heater output at your inlet temperature, flow and voltage. This estimate excludes warm-up time and pressure drop.</p>
            <a href="https://www.evptc.com/news/ptc-coolant-heater-power-calculation-load-flow-and-temperature-rise-464232.html" target="_blank" rel="noopener noreferrer">EVLINK sizing guide ↗</a> &nbsp;
            <a href="https://pwai.co.th/wp-content/uploads/2019/04/DowthermSR-1-Tech-Data-Sheet.pdf#page=2" target="_blank" rel="noopener noreferrer">Dow fluid data ↗</a>
          </div>
        </details>
      </section>
      <div class="result">
        <div class="technical" aria-hidden="true"></div>
        <img class="heater" src="../assets/heater.webp" width="1050" height="779" fetchpriority="high" alt="Illustrative EVLINK Q Series coolant heater">
        <div class="result-copy">
          <div class="result-label"><i data-icon="Zap"></i><span id="result-label">Required heating power</span></div>
          <output aria-live="polite"><b id="result-value">—</b><span id="result-unit">kW</span></output>
          <p id="model-caption"></p>
          <button id="to-selector" disabled class="btn primary ts-button">Find matching heaters<i data-icon="ArrowRight"></i></button>
        </div>
      </div>
      <section class="panel graph">
        <div class="row between"><h2><i data-icon="ChartSpline"></i><span id="chart-title">Power vs. flow rate</span></h2>
          <button class="light" id="csv" disabled aria-label="Download curve data as CSV"><i data-icon="Download"></i>CSV</button>
        </div>
        <div id="chart-key" class="row"></div>
        <div id="plot" role="img"></div>
      </section>
    </div>
    <div class="below"><i data-icon="Info"></i><span id="caution">Power refers to heat delivered to the coolant. Verify electrical input and operating limits with EVLINK.</span></div>
  </section>
