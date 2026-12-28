// Regenerate the three static documents and their shared sitemap.
"use strict";
const fs = require("node:fs");
const path = require("node:path");
const root = path.resolve(__dirname, "..");
const base = new URL(process.env.SITE_URL || "https://xiling4869-source.github.io/evptc-engineering-tools/");
if (base.protocol !== "https:" || base.search || base.hash || base.username || base.password || !/^\/[A-Za-z0-9._\-/]*$/.test(base.pathname))
  throw Error("SITE_URL must be an HTTPS site or project directory.");
if (!base.pathname.endsWith("/")) base.pathname += "/";

const pages = [
  {
    id: "calculator", slug: "coolant-heater-calculator",
    title: "Coolant Heater Calculator for Power, Flow and ΔT | EVLINK",
    description: "Calculate coolant heating power, flow rate or temperature rise for water, 50% ethylene glycol or a custom fluid. Download a PDF or a CSV curve.",
    name: "Coolant heater calculator"
  },
  {
    id: "selector", slug: "ptc-heater-selector",
    title: "PTC Coolant Heater Selector for 600 V and 800 V | EVLINK",
    description: "Compare EVLINK PTC coolant heater series by heat demand, DC voltage range, controls and space. Check battery and cabin loads separately for dual circuits.",
    name: "PTC coolant heater selector"
  },
  {
    id: "rfq", slug: "rfq-builder",
    title: "PTC Heater RFQ Builder | Prepare a Quote Request | EVLINK",
    description: "Turn your heater selection and coolant conditions into a request for quotation. Review the draft, copy the message or download a PDF to send to EVLINK.",
    name: "PTC heater RFQ builder"
  }
];
const read = file => fs.readFileSync(path.join(root,"templates",file+".tpl"),"utf8").trim();
function write(file, source){
  const dest = path.join(root, file);
  fs.mkdirSync(path.dirname(dest),{recursive:true});
  fs.writeFileSync(dest,source.trim()+"\n");
}
const layout = read("layout");
const urls = {};
for (const {id,slug,name,title,description} of pages) {
  const url = new URL(slug+"/",base).href;
  urls[id]=url;
  const image = new URL("assets/heater.webp",base).href;
  const schema = {
    "@context":"https://schema.org", "@type":"WebApplication",
    "@id":url+"#app", name, description, url, inLanguage:"en",
    applicationCategory:"UtilitiesApplication",operatingSystem:"Any",
    browserRequirements:"JavaScript and session storage for linked tools",
    publisher:{"@type":"Organization",name:"EVLINK Electronics Co., Ltd.",url:"https://www.evptc.com/"}
  };
  const head=`<title>${title}</title>
  <meta name="description" content="${description}">
  <link rel="canonical" href="${url}">
  <meta property="og:type" content="website">
  <meta property="og:site_name" content="EVLINK Engineering Tools">
  <meta property="og:title" content="${title}">
  <meta property="og:description" content="${description}">
  <meta property="og:url" content="${url}">
  <meta property="og:image" content="${image}">
  <meta property="og:image:alt" content="EVLINK Q Series high-voltage coolant heater">
  <meta name="twitter:card" content="summary">
  <script type="application/ld+json">${JSON.stringify(schema)}</script>`;
  const parts = {id,head,tool:read(id),guide:read("guides/"+id),
    curve:id==="calculator"?'<script defer src="../src/curve.js"></script>':""};
  const html=layout.replace(/\{\{(\w+)\}\}/g,(_,key)=>parts[key])
    .replace(`data-page="${id}"`,`data-page="${id}" aria-current="page"`);
  write(slug+"/index.html",html.replace(/^[ \t]+$/gm,""));
}
// Keep the original V2 entry points functional. Only fixed local routes are valid.
const routes=Object.fromEntries(pages.map(p=>[p.id,"./"+p.slug+"/"]));
write("index.html",`<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>EVLINK Engineering Tools</title>
  <link rel="canonical" href="${urls.calculator}">
  <link rel="icon" href="assets/logo.png">
  <script>
    const routes = ${JSON.stringify(routes)};
    const page = location.hash.slice(1);
    location.replace(Object.prototype.hasOwnProperty.call(routes,page) ? routes[page] : routes.calculator);
  </script>
  <noscript><meta http-equiv="refresh" content="0;url=./coolant-heater-calculator/"></noscript>
</head>
<body>
  <p>Open an EVLINK engineering tool</p>
  <ul>
    ${pages.map(p=>`<li><a href="${routes[p.id]}">${p.name}</a></li>`).join("\n    ")}
  </ul>
</body>
</html>`);
write("sitemap.xml",`<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${Object.values(urls).map(url=>`  <url><loc>${url}</loc></url>`).join("\n")}
</urlset>`);
console.log("Built three static tools and sitemap for "+base.href);
