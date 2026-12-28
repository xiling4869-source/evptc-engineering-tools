<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  {{head}}
  <link rel="icon" href="../assets/logo.png">
  <link rel="stylesheet" href="../assets/font/font.css">
  <link rel="stylesheet" href="../src/style.css?v=3">
  <link rel="stylesheet" href="../src/guides.css">
  <script defer src="../src/icons.js"></script>
  <script defer src="../src/thermal.js"></script>
  <script defer src="../src/catalog.js"></script>
  <script defer src="../src/report.js"></script>
  {{curve}}
  <script defer src="../src/app.js?v=3"></script>
</head>
<body data-tool="{{id}}">
<a class="skip-link" href="#main">Skip to tool</a>
<header class="mast">
  <div class="wrap mast-in">
    <a href="../coolant-heater-calculator/" class="brand"><img src="../assets/logo.png" width="198" height="60" alt="EVLINK"><span>Engineering Tools</span></a>
    <nav aria-label="Engineering tools">
      <a href="../coolant-heater-calculator/" data-page="calculator"><i data-icon="Calculator"></i>Calculator</a>
      <a href="../ptc-heater-selector/" data-page="selector"><i data-icon="Boxes"></i><span><span class="long">Heater </span>Selector</span></a>
      <a href="../rfq-builder/" data-page="rfq"><i data-icon="FileText"></i>RFQ Builder</a>
    </nav>
    <a class="company" href="https://www.evptc.com/" target="_blank" rel="noopener noreferrer">evptc.com <i data-icon="ArrowUpRight"></i></a>
  </div>
</header>
<main class="wrap" id="main">
  <p class="storage-error" id="session-warning" hidden role="alert"></p>
  <noscript>Enable JavaScript to use the engineering tools.</noscript>
  {{tool}}
  {{guide}}
</main>
<footer class="wrap"><span>© EVLINK Electronics Co., Ltd.</span><div class="row"><a href="https://www.evptc.com/" target="_blank" rel="noopener noreferrer">EVLINK website</a><a href="https://www.evptc.com/faqs.html" target="_blank" rel="noopener noreferrer">FAQ</a><a href="https://www.evptc.com/contactnow.html" target="_blank" rel="noopener noreferrer">Contact EVLINK <i data-icon="ArrowUpRight"></i></a></div></footer>
<div id="toast" role="status"></div>
<dialog id="dialog"><h2 id="dialog-title"></h2><div id="dialog-body"></div><div class="actions"><button id="cancel" class="btn">Cancel</button><button id="confirm" class="btn primary">Confirm</button></div></dialog>
</body>
</html>
