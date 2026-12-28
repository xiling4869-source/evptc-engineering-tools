<div class="tool-guide">
  <section aria-labelledby="calc-example">
    <h2 id="calc-example">Heating coolant from 35 °C to 45 °C</h2>
    <p>Suppose 30 L/min passes through the heater. Select <strong>Power</strong>, enter 35 °C for the inlet and 10 °C for the temperature rise. The mean coolant temperature is 40 °C.</p>
    <table>
      <caption>Heat required at 30 L/min and a 10 °C rise</caption>
      <thead>
        <tr><th scope="col">Coolant</th><th scope="col">Heat to coolant</th></tr>
      </thead>
      <tbody>
        <tr><th scope="row">50% ethylene glycol by volume</th><td>17.90 kW</td></tr>
        <tr><th scope="row">Water</th><td>21.00 kW</td></tr>
      </tbody>
    </table>
    <p>Now select <strong>Flow rate</strong> and set heating power to 20 kW. To keep the same 10 °C rise, the glycol mix needs 33.53 L/min. Water needs 28.57 L/min.</p>
    <p>Choose <strong>Find matching heaters</strong> to carry your heat demand into the <a href="../ptc-heater-selector/">PTC heater selector</a>.</p>
  </section>
  <section aria-labelledby="calc-questions">
    <h2 id="calc-questions">Coolant calculation FAQ</h2>
    <h3>Which flow rate should I enter?</h3>
    <p>Use the flow through the heater at the operating point. If a bypass is open, some pump flow goes around the heater. A measurement upstream of the split can overstate the heater flow.</p>
    <h3>Why does the water curve disappear?</h3>
    <p>The water estimate covers 1 to 99 °C at both ports. At a subzero inlet, the chart omits water. At a hot inlet, only part of the curve may fall within range. The CSV marks those missing points as out of range.</p>
    <h3>Can I use the result to size the electrical supply?</h3>
    <p>The result gives the heat the fluid gains. Ask for electrical input at your voltage, inlet temperature and flow, plus the cold-start current trace. The <a href="https://www.evptc.com/news/ptc-coolant-heater-power-calculation-load-flow-and-temperature-rise-464232.html" target="_blank" rel="noopener noreferrer">EVLINK sizing guide</a> explains how to check those figures.</p>
  </section>
</div>
