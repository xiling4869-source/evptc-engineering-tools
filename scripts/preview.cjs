// Local read-only preview under the same project path used by GitHub Pages.
"use strict";
const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");
const root = path.resolve(__dirname,"..");
const base = "/evptc-engineering-tools/";
const host = "127.0.0.1";
const port = Number(process.env.PORT || 48731);
const pages = new Set(["","coolant-heater-calculator/","ptc-heater-selector/","rfq-builder/"]);
const types = {".html":"text/html; charset=utf-8",".xml":"application/xml; charset=utf-8",
 ".js":"text/javascript; charset=utf-8",".css":"text/css; charset=utf-8",".jpg":"image/jpeg",
 ".webp":"image/webp",".png":"image/png",".woff2":"font/woff2"};
const server = http.createServer((req,res)=>{
  function fail(code){res.writeHead(code,{"Content-Type":"text/plain"});res.end(http.STATUS_CODES[code])}
  const redirect=dest=>{res.writeHead(302,{Location:dest});res.end()};
  if(![host+":"+port,"localhost:"+port].includes(req.headers.host))return fail(403);
  if(req.method!=="GET"&&req.method!=="HEAD")return fail(405);
  const url=req.url.split("?")[0];
  if(url==="/"||url===base.slice(0,-1))return redirect(base);
  if(!url.startsWith(base))return fail(404);
  let file=url.slice(base.length);
  if(pages.has(file+"/"))return redirect(base+file+"/");
  if(pages.has(file))file+="index.html";
  const doc=file.endsWith("index.html") && pages.has(file.slice(0,-10));
  if(!doc && file!=="sitemap.xml" && !/^(?:assets|src)\/(?:[a-z0-9_-]+\/)*[a-z0-9_-]+\.(?:js|css|png|jpg|webp|woff2)$/i.test(file))return fail(404);
  fs.readFile(path.join(root,file),(err,body)=>{
    if(err)return fail(404);
    res.writeHead(200,{"Content-Type":types[path.extname(file)],"Cache-Control":"no-store",
      "X-Robots-Tag":"noindex","X-Content-Type-Options":"nosniff"});
    res.end(req.method==="HEAD"?undefined:body);
  });
});
server.on("error",error=>{
  console.error(error.code==="EADDRINUSE"?"Preview port is in use. Set PORT to a different local port.":error.message);
  process.exitCode=1;
});
server.listen(port,host,()=>{
  console.log("EVLINK Engineering Tools V3\nhttp://"+host+":"+port+base+"\nPress Ctrl+C to stop the preview.");
});
