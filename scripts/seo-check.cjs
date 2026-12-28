// Check the generated documents, not the templates or the JavaScript DOM.
"use strict";
const fs = require("node:fs"), path = require("node:path"), assert = require("node:assert/strict");
const root=path.resolve(__dirname,"..");
const read=file=>fs.readFileSync(path.join(root,file),"utf8");
const base=new URL(process.env.SITE_URL || "https://xiling4869-source.github.io/evptc-engineering-tools/");
if(!base.pathname.endsWith("/"))base.pathname+="/";
const paths={calculator:"coolant-heater-calculator/",selector:"ptc-heater-selector/",rfq:"rfq-builder/"};
const pageUrls=Object.values(paths).map(slug=>new URL(slug,base).href);
const sitemap=[...read("sitemap.xml").matchAll(/<loc>([^<]+)<\/loc>/g)].map(m=>m[1]);
assert.deepEqual(sitemap.sort(),pageUrls.sort(),"Sitemap must contain exactly the three clean URLs.");
const titles=new Set(), descriptions=new Set(), headings=new Set();
function one(html,pattern){
  const matches=[...html.matchAll(pattern)];
  assert.equal(matches.length,1,"Expected exactly one "+pattern);
  return matches[0][1];
}
for(const [id,dir] of Object.entries(paths)){
  const html=read(dir+"index.html"), url=new URL(dir,base);
  assert.ok(html.includes('<html lang="en">'));
  assert.doesNotMatch(html,/[\u4e00-\u9fff]|\{\{|localhost|127\.0\.0\.1|noindex|href="#(?:calculator|selector|rfq)"/i);
  assert.equal(one(html,/<link rel="canonical" href="([^"]+)"/g),url.href);
  assert.equal(one(html,/<meta property="og:url" content="([^"]+)"/g),url.href);
  const title=one(html,/<title>([^<]+)<\/title>/g);
  const desc=one(html,/<meta name="description" content="([^"]+)"/g);
  const heading=one(html,/<h1>([^<]+)<\/h1>/g);
  assert.ok(title&&desc&&heading);
  titles.add(title);descriptions.add(desc);headings.add(heading);
  const data=JSON.parse(one(html,/<script type="application\/ld\+json">([^<]+)<\/script>/g));
  assert.equal(data["@type"],"WebApplication");
  assert.equal(data.name,heading);
  assert.equal(data.url,url.href);
  assert.equal(data.description,desc);
  assert.equal(data.inLanguage,"en");
  assert.equal(data.publisher.url,"https://www.evptc.com/");
  assert.equal(one(html,/<section id="([^"]+)" class="page">/g),id);
  assert.equal(one(html,/data-page="([^"]+)" aria-current="page"/g),id);
  const nav=one(html,/<nav\b[^>]*>([\s\S]*?)<\/nav>/g);
  assert.deepEqual([...nav.matchAll(/href="([^"]+)"/g)].map(m=>new URL(m[1],url).href).sort(),pageUrls);
  const guide=one(html,/<div class="tool-guide">([\s\S]*?)<\/main>/g);
  assert.equal((guide.match(/<h3>/g)||[]).length,3);
  assert.ok(guide.includes("https://www.evptc.com/"));
  const ids=[...html.matchAll(/ id="([^"]+)"/g)].map(m=>m[1]);
  assert.equal(ids.length,new Set(ids).size,"Duplicate ID");
  for(const [,href] of html.matchAll(/ (?:href|src)="([^"]+)"/g)){
    if(href.startsWith("#")){assert.ok(ids.includes(href.slice(1)),href);continue}
    const dest=new URL(href,url);
    if(dest.origin!==base.origin){assert.equal(dest.protocol,"https:");continue}
    assert.ok(dest.href.startsWith(base.href),href);
    const file=dest.pathname.slice(base.pathname.length)+(dest.pathname.endsWith("/")?"index.html":"");
    assert.ok(fs.existsSync(path.join(root,file)),"Broken link "+file);
  }
  console.log(dir+" - static title, description, H1, schema, FAQ and links OK");
}
for(const group of [titles,descriptions,headings])assert.equal(group.size,3);
console.log("Three distinct page identities. Sitemap, canonical URLs and internal navigation agree.");
