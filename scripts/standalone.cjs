// Run with Node from any directory. The browser itself needs no build tools.
const fs=require("node:fs");
const path=require("node:path");
const root=path.resolve(__dirname,"..");
const read=file=>fs.readFileSync(path.join(root,file),"utf8");
const data=(file,mime)=>"data:"+mime+";base64,"+fs.readFileSync(path.join(root,file)).toString("base64");
const out=path.resolve(process.argv[2] || path.join(root,"EVLINK-Engineering-Tools-v2.html"));
const folder="assets/products/";
const products=Object.fromEntries(fs.readdirSync(path.join(root,folder)).filter(n=>/^[A-Z]\.(webp|jpg)$/.test(n)).map(n=>[n[0],data(folder+n,n.endsWith(".jpg")?"image/jpeg":"image/webp")]));
const scripts=[];
let html=read("index.html")
  .replace(/<link rel="stylesheet" href="([^"]+)">/g,(_,file)=>"<style>\n"+read(file).replace("./latin.woff2",data("assets/font/latin.woff2","font/woff2"))+"</style>")
  .replaceAll("assets/logo.png",data("assets/logo.png","image/png"))
  .replaceAll("assets/heater.webp",data("assets/heater.webp","image/webp"))
  .replace(/<script defer src="([^"]+)"><\/script>/g,(_,file)=>{
    scripts.push(read(file).replace('assets/products/D.jpg','${window.ProductImages.D}').replace('assets/products/\${s.id}.webp','\${window.ProductImages[s.id]}'));
    return "";
  });
const licenses=["assets/font/OFL.txt","assets/lucide-license.txt"].map(read).join("\n").replaceAll("--","- -");
html=html.replace("</body>",()=>"\n<!--\n"+licenses+"\n-->\n<script>\nwindow.ProductImages="+JSON.stringify(products)+";\n"+scripts.join("\n")+"\n</script>\n</body>");
fs.writeFileSync(out,html);
console.log("Built "+path.basename(out)+" with "+Object.keys(products).length+" product images.");
