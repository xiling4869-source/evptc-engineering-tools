<section id="selector" class="page">
    <div class="page-head">
      <div><h1>PTC coolant heater selector</h1><p>Check heat demand, DC voltage range and installation space before requesting a quote.</p></div>
      <a class="btn" href="../coolant-heater-calculator/"><i data-icon="ArrowLeft"></i>Calculator</a>
    </div>
    <div class="split">
      <section class="panel filters">
        <h2><i data-icon="SlidersHorizontal"></i>Requirements</h2>
        <div class="field"><label for="circuit">Coolant circuit</label><div class="select"><select id="circuit"><option value="single">Single circuit</option><option value="dual">Dual circuit · battery &amp; cabin</option></select></div></div>
        <div id="dual-fields" hidden></div>
        <div class="field" id="single-power">
          <label for="target">Target heating power</label>
          <div class="number"><input type="number" step="any" min="0" id="target" inputmode="decimal"><span>kW</span></div>
          <div class="origin" id="origin"></div>
        </div>
        <div class="field">
          <label for="voltage">Nominal DC voltage</label>
          <div class="select"><select id="voltage"><option value="600">600 V DC</option><option value="800" selected>800 V DC</option><option value="400">400 V DC · custom</option><option value="other">Other voltage</option></select></div>
          <div class="number" id="other-voltage" hidden><input type="number" aria-label="Custom voltage in V DC" id="custom-v" min="0" step="any"><span>V DC</span></div>
        </div>
        <div class="field">
          <span class="label">Operating range <span class="optional">Optional · V DC</span></span>
          <div class="pair"><div class="number"><input type="number" min="0" step="any" id="min-v" aria-label="Minimum DC voltage" placeholder="Minimum"><span>V</span></div><div class="number"><input type="number" min="0" step="any" id="max-v" aria-label="Maximum DC voltage" placeholder="Maximum"><span>V</span></div></div>
          <small id="voltage-hint"></small>
        </div>
        <div class="field">
          <label for="control">Control requirement</label>
          <div class="select"><select id="control"><option value="any">Any control type</option><option value="can" selected>CAN</option><option value="thermostat">Thermostat protection · no CAN</option></select></div>
        </div>
        <div class="field">
          <span class="label">Available space <span class="optional">Optional · mm</span></span>
          <div class="lengths">
            <input type="number" min="0" step="any" id="length" placeholder="Length" aria-label="Length in millimeters">
            <input type="number" min="0" step="any" id="width" placeholder="Width" aria-label="Width in millimeters">
            <input type="number" min="0" step="any" id="height" placeholder="Height" aria-label="Height in millimeters">
          </div>
        </div>
        <p class="error" id="filter-error" role="alert" hidden></p>
        <p class="muted filter-info">Ranges are for initial screening. Confirm the heater’s allowable inlet and outlet temperatures, power map, port layout and pressure drop.</p>
      </section>
      <div class="list-col">
        <div class="row between heading-list"><h2 id="count" aria-live="polite">Matching heater series</h2>
          <button id="to-rfq" disabled class="btn primary">Build RFQ<i data-icon="ArrowRight"></i></button>
        </div>
        <div id="checks" aria-live="polite"></div>
        <div id="matches"></div>
        <div id="excluded"></div>
        <p class="below" id="pick-help"></p>
      </div>
    </div>
  </section>
