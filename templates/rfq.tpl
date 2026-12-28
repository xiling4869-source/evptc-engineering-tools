<section id="rfq" class="page">
    <div class="page-head">
      <div><h1>PTC heater RFQ builder</h1><p>Review your heater requirements and prepare a request for quotation to send to EVLINK.</p></div>
      <a class="btn" href="../ptc-heater-selector/"><i data-icon="ArrowLeft"></i>Heater selector</a>
    </div>
    <div class="rfq-grid">
      <section class="panel rfq-fields">
        <div class="row between"><h2><i data-icon="ClipboardList"></i>Project details</h2>
          <button class="light" id="clear"><i data-icon="Trash2"></i>Clear details</button>
        </div>
        <div class="fields" id="project">
          <div><label for="application">Application</label>
            <div class="select"><select id="application"><option value="">Select application</option>
            <option>Electric truck</option><option>Electric bus</option><option>Mining vehicle</option><option>Construction equipment</option><option>Passenger vehicle</option><option>Fuel cell vehicle</option><option>Energy storage</option><option>Other</option></select></div>
          </div>
          <div><label for="quantity">Quantity</label><div class="number"><input type="number" min="1" step="1" id="quantity" placeholder="e.g. 50" inputmode="numeric"><span>units</span></div></div>
          <div class="wide"><label for="connector">Connector preference</label><input maxlength="100" id="connector" placeholder="Type or part number"></div>
          <div class="wide"><label for="notes">Additional requirements</label><textarea rows="3" maxlength="900" id="notes" placeholder="Duty cycle, delivery date, drawings or special tests…"></textarea></div>
          <div><label for="name">Contact name</label><input id="name" maxlength="90" autocomplete="name" placeholder="Full name"></div>
          <div><label for="company">Company</label><input id="company" maxlength="110" autocomplete="organization" placeholder="Company name"></div>
          <div class="wide"><label for="email">Work email</label><input type="email" id="email" maxlength="150" placeholder="name@company.com" autocomplete="email"></div>
        </div>
        <div class="below"><i data-icon="LockKeyhole"></i>Optional fields. This tab keeps your draft across pages and reloads. Clear details to remove your entries.</div>
      </section>
      <section class="panel draft">
        <div class="row between"><h2><i data-icon="FileText"></i>RFQ preview</h2><a class="light" href="../ptc-heater-selector/"><i data-icon="Pencil"></i>Edit selection</a></div>
        <div id="rfq-preview"><p class="muted">Start in the <a href="../ptc-heater-selector/">heater selector</a> and choose Build RFQ to bring your requirements here.</p></div>
        <label id="approval" hidden><input type="checkbox" id="confirm-spec" autocomplete="off"><span>I have checked the loads, voltage and circuit details for this project.</span></label>
        <p class="error" role="alert" id="rfq-error" hidden></p>
        <div class="actions">
          <button class="btn primary" id="rfq-pdf" disabled><i data-icon="Download"></i>Download PDF</button>
          <button class="btn" id="copy" disabled><i data-icon="Copy"></i>Copy message</button>
        </div>
        <p class="muted">Nothing is sent automatically. Paste the message or attach the PDF on the <a href="https://www.evptc.com/contactnow.html" target="_blank" rel="noopener noreferrer">EVLINK inquiry form ↗</a>.</p>
      </section>
    </div>
  </section>
