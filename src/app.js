(() => {
  "use strict";
  // A browser may still have the V2 root document when it requests this script.
  if (!document.body.dataset.tool) {
    const legacy = new Map([["#selector","ptc-heater-selector"],["#rfq","rfq-builder"]]);
    location.replace("./"+(legacy.get(location.hash)||"coolant-heater-calculator")+"/");
    return;
  }
  const $ = id => document.getElementById(id);
  const all = selector => [...document.querySelectorAll(selector)];
  const icon = name => `<svg class="icon" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${Icons[name]}</svg>`;
  all("[data-icon]").forEach(n=>n.outerHTML=icon(n.dataset.icon));
  const text = (id,v) => { $(id).textContent = v };
  const showError = (id,err) => { text(id,err); $(id).hidden=!err };
  // Normalize numerical noise only after the heat balance. Candidate limits
  // are always evaluated on the resulting value, never the rounded label.
  const precise=n=>+Number(n).toPrecision(14);
  const compact=n=>String(precise(n));
  const fmt=n=>Number.isFinite(n)?String(+n.toPrecision(8)):"—";
  const display=n=>n>=10000 || n<.01 ? fmt(n) : n.toFixed(2);
  function rating(n){
    if(!Number.isFinite(n))return "—";
    n=precise(n);
    const rounded=display(n);
    const cutoffs=[...Catalog.series.flatMap(s=>[s.min,s.max]),24,8,32];
    if(cutoffs.some(t=>Math.sign(n-t)!==Math.sign(Number(rounded)-t)))return String(n);
    return rounded;
  }
  let timer;
  function notice(message) {
    clearTimeout(timer); text("toast",message);
    timer=setTimeout(()=>text("toast",""),3000);
  }
  function promptUser(title,content,action,fn) {
    text("dialog-title",title);
    if (typeof content === "string") text("dialog-body",content);
    else $("dialog-body").replaceChildren(content);
    text("confirm",action);
    $("cancel").hidden=!fn;
    $("cancel").onclick=()=>$("dialog").close();
    $("confirm").onclick=()=>{ $("dialog").close(); if(fn)fn() };
    $("dialog").showModal();
  }
  function download(blob,name){
    const link=document.createElement("a");
    link.href=URL.createObjectURL(blob);link.download=name;
    document.body.append(link);link.click();link.remove();
    setTimeout(()=>URL.revokeObjectURL(link.href),60000);
  }
  async function pdf(report,name){
    try{download(await Report.pdf(report),name)}
    catch(err){ console.error(err);notice("Could not create the PDF. Check the input and try again.") }
  }

  // Each document reconstructs the engineering result from its inputs.
  // Nothing is passed in query parameters, cookies or the HTTP request body.
  const page = document.body.dataset.tool;
  const route = name => document.querySelector('nav a[data-page="'+name+'"]').href;
  const key = "evptc.engineering.v3:" + new URL("../",location.href).pathname;
  const isSelector = page==="selector";
  let available = true;
  function unavailable(){
    available=false;
    text("session-warning",location.protocol==="file:" ?
      "Open the local preview server to move between tools with your inputs." :
      "Allow session storage in this browser to carry your inputs between tools.");
    $("session-warning").hidden=false;
  }
  function readState(){
    if(location.protocol==="file:"){unavailable();return {}}
    try{
      const item=JSON.parse(sessionStorage.getItem(key)||"null");
      return item?.version===3 ? item : {};
    }catch{unavailable();return {}}
  }
  const state=readState();
  const requirements={circuit:"single",voltage:"800",control:"can",...state.filters};
  const value = id => ($(id)?.value ?? String(requirements[id] ?? "")).trim();
  const readNumber=id=>{
    const raw=value(id);
    if(!raw)return null;
    return $(id) ? $(id).valueAsNumber : Number(raw);
  };
  const restore=(fields,data={})=>{
    for(const el of fields){
      if(Object.hasOwn(data,el.id))el.value=data[el.id]??"";
    }
  };
  const take=fields=>Object.fromEntries(fields.map(el=>[el.id,el.value]));
  const filterInputs=()=>all(".filters input, .filters select");
  function save(){
    if(!available)return false;
    if(isSelector)Object.assign(requirements,take(filterInputs()));
    const project=page==="rfq"?take(inputs):state.project;
    try{
      sessionStorage.setItem(key,JSON.stringify({
        version:3,calc,sample,linked,filters:requirements,picked:[...picked],reportReady,project
      }));
      return true;
    }catch{unavailable();return false}
  }
  function go(name){
    if(save())location.assign(route(name));
    else $("session-warning").scrollIntoView({block:"center"});
  }
  // A cached document can predate the most recent edits on another tool.
  window.addEventListener("pageshow",e=>{if(e.persisted)location.reload()});

  const controls={any:"Any control type",can:"CAN",thermostat:"Thermostat protection, no CAN"};
  const fluids={eg50:"DOWTHERM SR-1, 50% ethylene glycol by volume",water:"Water (approximate properties)",custom:"Custom coolant"};
  const labels={power:"Heating power",flow:"Coolant flow rate",rise:"Temperature rise"};
  const resultLabels={power:"Required heating power",flow:"Required flow rate",rise:"Coolant temperature rise"};
  const types=["power","flow","rise"];
  const bounds={power:[1,35],flow:[1,60],rise:[1,30]};
  const units={metric:{power:"kW",flow:"L/min",rise:"°C"},us:{power:"kW",flow:"US gpm",rise:"°F"}};
  const initial = () => ({mode:"power",fluid:"eg50",inlet:35,flow:30,rise:10,unit:"metric",power:null,cp:null,rho:null,minTemp:null,maxTemp:null});
  let calc={...initial(),...state.calc};
  if(!types.includes(calc.mode)||!Object.hasOwn(fluids,calc.fluid)||!Object.hasOwn(units,calc.unit))calc=initial();
  let solved=null, linked=state.linked!==false, picked=new Set(Array.isArray(state.picked)?state.picked:[]);
  let current=[],target=null,invalidFilter="",screen,loops={};
  let sample=state.sample!==false,reportReady=state.reportReady===true;
  function invalidate(){
    reportReady=false;
    if($("confirm-spec"))$("confirm-spec").checked=false;
  }
  const unit=k=>units[calc.unit][k];
  const factor=k=>calc.unit==="metric"?1:({power:1,flow:1/3.785411784,rise:1.8})[k];
  const inUnit=(k,n)=>n*factor(k);
  const temp=n=>fmt(calc.unit==="us"?n*1.8+32:n)+" "+unit("rise");
  const activeKeys=()=>types.filter(k=>k!==calc.mode);
  function operatingRows(input,point,us=false){
    const flow=compact(point.flow)+" L/min"+(us?" ("+fmt(point.flow/3.785411784)+" US gpm)":"");
    const rise=compact(point.rise)+" K"+(us?" ("+fmt(point.rise*1.8)+" °F rise)":"");
    const t=n=>compact(n)+" °C"+(us?" ("+fmt(n*1.8+32)+" °F)":"");
    const rows=[["Coolant",fluids[input.fluid]],["Flow rate",flow],["Temperature rise",rise],
      ["Inlet / outlet",t(point.inlet)+" / "+t(point.outlet)],["Mean liquid temperature",t(point.mean)],
      ["Specific heat / density",`${compact(point.cp)} kJ/(kg·K) / ${compact(point.rho)} kg/L`]];
    if(input.fluid==="custom")rows.push(["Property interval",input.minTemp+" to "+input.maxTemp+" °C"]);
    return rows;
  }
  const today=()=>new Intl.DateTimeFormat("en-GB",{day:"numeric",month:"short",year:"numeric"}).format(new Date());
  function measures(){
    $("inlet").value=calc.inlet===null?"":compact(calc.unit==="us"?calc.inlet*1.8+32:calc.inlet);
    text("inlet-unit",unit("rise"));
    all("[data-mode]").forEach(b=>b.setAttribute("aria-pressed",b.dataset.mode===calc.mode));
    all("[data-unit]").forEach(b=>b.setAttribute("aria-pressed",b.dataset.unit===calc.unit));
    $("measures").innerHTML=activeKeys().map(k=>`<div class="field">
      <label for="${k}">${labels[k]}</label>
      <div class="number"><input type="number" id="${k}" step="any" min="0" inputmode="decimal" aria-describedby="unit-${k}"><span id="unit-${k}">${unit(k)}</span></div>
      <input type="range" aria-label="Adjust ${labels[k].toLowerCase()} in ${unit(k)}" id="range-${k}" step="0.1">
      <div class="extents"><span id="min-${k}"></span><span id="max-${k}"></span></div>
    </div>`).join("");
    for(const k of activeKeys()){
      const field=$(k),slider=$("range-"+k);
      field.value=calc[k]==null?"":compact(inUnit(k,calc[k]));
      field.oninput=()=>{
        calc[k]=field.value===""?null:field.valueAsNumber/factor(k);
        changed();
      };
      slider.oninput=()=>{
        field.value=slider.value;
        calc[k]=slider.valueAsNumber/factor(k);changed();
      };
    }
  }
  function syncSlider(k){
    const val=inUnit(k,calc[k]), slider=$("range-"+k);
    const [a,b]=bounds[k];
    const low=calc.unit==="us" && k==="flow" ? 0.1 : a;
    const high=calc.unit==="us" && k==="flow"?16:Math.round(inUnit(k,b));
    const min=val>0&&val<low?0:low, max=val>high && val<=1e6?Math.ceil(val):high;
    slider.min=min;slider.max=max;slider.value=String(val || min);
    slider.style.setProperty("--fill",(slider.valueAsNumber-min)/(max-min)*100+"%");
    text("min-"+k,min);text("max-"+k,max);
  }

  function changed(){
    sample=false;
    calculate();
  }
  function solve(input){
    const result=Thermal.solve(input);
    for(const key of [...types,"cp","rho"]){
      if(result[key]<1e-6 || result[key]>1e6)throw new Error("Value outside the display range. Check the input units.");
    }
    
    return result;
  }
  function calculate(restoring=false) {
    const {mode,fluid}=calc;
    if(!restoring&&linked&&!dual())invalidate();
    $("fluid-data").hidden=fluid!=="custom";
    const limits=calc.unit==="metric"?["−30 to 120 °C","1 to 99 °C"]:["−22 to 248 °F","33.8 to 210.2 °F"];
    text("reference",fluid==="eg50"?"DOWTHERM SR-1 · 50% by volume · "+limits[0]:fluid==="water"?"Approximate water properties · "+limits[1]:"Enter constant properties and their valid range in metric units.");
    for(const k of activeKeys())syncSlider(k);
    text("result-label",resultLabels[mode]);text("result-unit",unit(mode));
    let error="";
    try{
      for(const k of activeKeys())if(!(calc[k]>0))throw new Error("Enter a positive value for "+labels[k].toLowerCase()+".");
      solved=solve(calc);
      calc[mode]=solved[mode];
    }catch(e){error=e.message;solved=null;calc[mode]=null}
    showError("calc-error",error);
    $("to-selector").disabled=$("calc-pdf").disabled=$("csv").disabled=!solved;
    text("result-value",solved?(mode==="power"?rating(solved.power):display(inUnit(mode,solved[mode]))):"—");
    text("mobile-result",solved?labels[mode]+"   "+$("result-value").textContent+" "+unit(mode):"Check the inputs");
    $("mobile-next").disabled=!solved;
    $("result-value").classList.toggle("small",$("result-value").textContent.length>6);
    text("properties",solved?`At ${fmt(solved.mean)} °C, cₚ = ${fmt(solved.cp)} kJ/(kg·K) and ρ = ${fmt(solved.rho)} kg/L.`:"Check the fluid and inputs.");
    text("mean",solved?temp(solved.mean):"—");
    text("outlet",solved?temp(solved.outlet):"—");
    text("model-caption",!solved?"Check the input parameters":(sample?"Example · ":"")+(fluid==="eg50"?"Properties at "+temp(solved.mean)+" mean":fluid==="water"?"Approximate water properties":"User-defined fluid properties"));
    if(!solved)text("chart-title","Operating curve");
    Curve.update(solved && {input:{...calc},solved,unit:calc.unit,rating,fmt});
    save();
  }
  function startCalculator(){
    all("[data-mode]").forEach(button=>button.onclick=()=>{
      if(calc.mode===button.dataset.mode)return;
      // An unsolved quantity cannot become a suggested input in a different mode.
      if(!solved)calc[calc.mode]=null;
      calc.mode=button.dataset.mode;measures();calculate();
    });
    all("[data-unit]").forEach(b=>b.onclick=()=>{calc.unit=b.dataset.unit;measures();calculate()});
    $("fluid").onchange=()=>{calc.fluid=value("fluid");changed()};
    $("inlet").oninput=()=>{
      const n=readNumber("inlet");
      calc.inlet=n===null?null:calc.unit==="us"?Number(((n-32)/1.8).toPrecision(13)):n;
      changed();
    };
    for(const k of ["cp","rho","minTemp","maxTemp"]) $(k).oninput=()=>{calc[k]=readNumber(k);changed()};
    $("reset").onclick=()=>{
      calc=initial();sample=true;
      for(const k of ["fluid","cp","rho","minTemp","maxTemp"])$(k).value=calc[k]??"";
      measures();calculate();
    };
    $("csv").onclick=()=>{if(solved)download(Curve.csv(),"EVLINK-"+calc.mode+"-curve.csv")};
    $("calc-pdf").onclick=()=>{
      if(!solved)return;
      const other=calc.fluid==="water"?"eg50":"water";
      const resultFor=o=>compact(inUnit(calc.mode,o[calc.mode]))+" "+unit(calc.mode);
      let comparison;
      try{comparison=resultFor(solve({...calc,fluid:other}))}
      catch{comparison="Outside the reference range. No estimate."}
      pdf({title:"Coolant heater calculation",subtitle:(sample?"Example / ":"")+"Steady-state heat transfer to the coolant",
        sections:[{title:"Operating point",rows:[["Heat to coolant",compact(solved.power)+" kW"],...operatingRows(calc,solved,calc.unit==="us")]},
          {title:resultLabels[calc.mode]+" at the same input conditions",rows:[
            ["Selected coolant",resultFor(solved)],
            [other==="water"?"Water":"50% glycol",comparison]
          ]},
          {title:"Method",rows:[["Calculated value",resultLabels[calc.mode]],["Heat balance","P (kW) = density (kg/L) × specific heat (kJ/kg·K) × flow (L/min) × temperature rise (K) / 60"]]}],
        notes:["Check electrical demand, actual output, operating limits and pressure drop at the requested conditions. These are heat balance estimates.",
          "Water uses approximate properties (4.2 kJ/kg·K and 1 kg/L) over 1 to 99 °C.",
          calc.fluid==="custom"?"Custom properties and valid interval supplied by the user.":"Dow, DOWTHERM SR-1, page 2. Density and specific heat at 50% ethylene glycol by volume are interpolated at the mean temperature. Both ports must be within −30 to 120 °C."]},"EVLINK-coolant-calculation.pdf");
    };
    $("mobile-next").onclick=$("to-selector").onclick=()=>{
      if(!solved)return;
      if(dual()) {
        promptUser("Use this single-circuit load?","This switches the selector to one circuit. Your battery and cabin inputs will stay available under Dual circuit.","Use single circuit",linkSelection);
      }else linkSelection();
    };
    function linkSelection(){
      invalidate();
      if(dual())picked.clear();
      requirements.circuit="single";
      linked=true;
      go("selector");
    }
    for(const k of ["fluid","cp","rho","minTemp","maxTemp"])$(k).value=calc[k]??"";
    measures();
    calculate(true);
    new IntersectionObserver(([entry])=>{
      $("mobile-bar").classList.toggle("show",!entry.isIntersecting && entry.boundingClientRect.bottom<=0);
    }).observe(document.querySelector(".result"));
  }
  const voltage=()=>Number(value("voltage")==="other"?value("custom-v"):value("voltage"));
  const dual=()=>value("circuit")==="dual";
  const chosen=()=>current.filter(s=>picked.has(s.id));
  const unique=items=>[...new Set(items)];
  const dims=["length","width","height"];
  const circuits=["battery","cabin"];
  const circuitName={battery:"Battery",cabin:"Cabin"};
  function buildLoop(k){
    const label=circuitName[k];
    const field=(id,title,suffix)=>`<div><label for="${k}-${id}">${title}</label><div class="number"><input type="number" step="any" id="${k}-${id}" aria-label="${label} ${title} (${suffix})"><span>${suffix}</span></div></div>`;
    return `<section class="loop">
      <h3>${label} circuit</h3>
      <div class="select"><select id="${k}-source" aria-label="${label} input method">
        <option value="power">Enter required power</option>
        <option value="calculate">Calculate from flow and rise</option>
      </select></div>
      <div id="${k}-manual">${field("kw","Required heat","kW")}</div>
      <div id="${k}-calc" hidden>
        <label for="${k}-fluid">Coolant</label>
        <div class="select"><select id="${k}-fluid"><option value="eg50">50% ethylene glycol</option><option value="water">Water</option><option value="custom">Custom coolant</option></select></div>
        <div class="pair" id="${k}-custom" hidden>${field("cp","Specific heat","kJ/kg·K")}${field("rho","Density","kg/L")}${field("minTemp","Min. temp.","°C")}${field("maxTemp","Max. temp.","°C")}</div>
        <div class="pair">${field("inlet","Inlet","°C")}${field("flow","Flow","L/min")}${field("rise","Temp. rise","K")}<div><span class="label">Heat to coolant</span><strong id="${k}-output"></strong></div></div>
        <small id="${k}-temps"></small>
      </div></section>`;
  }
  function readLoop(k){
    const manual=value(k+"-source")==="power";
    if(isSelector)$(k+"-manual").hidden=!manual;
    if(isSelector)$(k+"-calc").hidden=manual;
    if(manual)return {power:readNumber(k+"-kw")};
    const input={fluid:value(k+"-fluid"),mode:"power"};
    if(isSelector)$(k+"-custom").hidden=input.fluid!=="custom";
    for(const key of ["flow","rise","inlet","cp","rho","minTemp","maxTemp"])input[key]=readNumber(k+"-"+key);
    try{
      const point=solve(input);
      if(isSelector)text(k+"-output",rating(point.power)+" kW");
      if(isSelector)text(k+"-temps","Outlet "+fmt(point.outlet)+" °C · Mean "+fmt(point.mean)+" °C");
      return {power:precise(point.power),input,point};
    }catch(e){
      if(isSelector){text(k+"-output","—");text(k+"-temps",e.message);}
      return {power:null};
    }
  }
  function seriesRating(s){
    return s.id==="D"?"24 + 8 kW":s.min+"–"+s.max+" kW";
  }
  function filter(){
    const two=dual();
    if(isSelector){
      if(linked)$("target").value=solved?rating(solved.power):"";
      $("dual-fields").hidden=!two;
      $("single-power").hidden=two;
      $("other-voltage").hidden=value("voltage")!=="other";
      $("origin").innerHTML=linked?
        icon("Calculator")+(solved?(sample?"Example · ":"")+"Linked to calculator":'<a href="../coolant-heater-calculator/">Check calculator inputs</a>'):
        `<button id="relink">${icon("RotateCcw")} Use calculator${solved?" ("+rating(solved.power)+" kW)":""}</button>`;
      if(!linked)$("relink").onclick=()=>{
        invalidate();linked=true;filter();
        if(!solved)go("calculator");
      };
    }
    target=linked?(solved?precise(solved.power):null):readNumber("target");
    const v=voltage(),control=value("control");
    if(isSelector)text("voltage-hint",two?"D Series · 600 V DC nominal · 450–750 V DC":
      [600,800].includes(v)?`Standard window · ${v*.75}–${v*1.25} V DC`:"Custom voltage requires engineering review.");
    if(two){
      for(const k of circuits)loops[k]=readLoop(k);
      const sum=loops.battery.power+loops.cabin.power;
      if(isSelector)text("dual-sum",circuits.every(k=>loops[k].power>0) && Number.isFinite(sum) ? "Combined demand  "+compact(sum)+" kW":"Enter both circuit loads.");
    }
    const requestData={power:target,voltage:v,control,minV:value("min-v"),maxV:value("max-v"),dual:two,
      battery:loops.battery?.power,cabin:loops.cabin?.power};
    for(const key of dims)requestData[key]=value(key);
    screen=Catalog.screen(requestData);
    if(all(".filters input").some(el=>!el.closest("[hidden]") && el.validity.badInput))
      screen.errors.push("Complete the numeric fields before proceeding.");
    if(two && !Number.isFinite(loops.battery.power+loops.cabin.power))screen.errors.push("Check both circuit powers.");
    invalidFilter=screen.errors.join(" ");
    current=invalidFilter?[]:screen.matches;
    picked=new Set(chosen().map(s=>s.id));
    if(!isSelector)return;
    save();
    showError("filter-error",invalidFilter);
    const n=current.length;
    text("count",invalidFilter?"Check requirements":n?n+" matching series":"Engineering review");
    $("to-rfq").disabled=!!invalidFilter;
    $("selector").classList.toggle("dual",two);
    const alerts=screen.warnings.slice();
    if(!two && linked && sample) alerts.unshift("Example load. Check the calculator values before using them for a project.");
    if(!two && linked && solved && !invalidFilter)alerts.push("Sizing point: "+fmt(solved.flow)+" L/min, "+fmt(solved.inlet)+" °C inlet, "+fmt(solved.rise)+" K rise.");
    $("checks").replaceChildren(...alerts.map(msg=>make("p",msg)));
    $("checks").hidden=!alerts.length || !!invalidFilter;
    $("checks").classList.toggle("review",screen.review);
    $("excluded").replaceChildren(...screen.excluded.filter(o=>!alerts.includes(o.reason)).map(o=>make("p",o.id+" Series · "+o.reason)));
    if(!n){
      $("matches").innerHTML=invalidFilter?`<div class="panel empty"><h3>Complete the requirements</h3><p class="muted"></p></div>`:
        `<div class="panel empty"><h3>No standard match</h3><p class="muted">You can prepare a request for engineering review without a product recommendation.</p></div>`;
      if(invalidFilter)$("matches").querySelector("p").textContent=invalidFilter;
    }else{
      $("matches").innerHTML=current.map(s=>`<article class="panel product" data-id="${s.id}">
          <figure><img class="${"DEWZ".includes(s.id)?"branded":""}" src="${s.id==='D'?`../assets/products/D.jpg`:`../assets/products/${s.id}.webp`}" width="${s.id==='D'?1000:820}" height="${s.id==='D'?1000:820}" alt="EVLINK ${s.id} Series coolant heater"></figure>
          <div><h3>${s.id} Series</h3>
          <p class="statline">${seriesRating(s)} &nbsp;·&nbsp; ${controls[s.control]}</p>
          <p class="muted">${s.dimensions.length?s.dimensions.join(" × ")+" mm":"Drawing on request"} &nbsp;·&nbsp; ${s.weight} kg</p>
          <p class="muted">${s.note}</p>
          <a href="${s.url}" target="_blank" rel="noopener noreferrer">View product ${icon("ArrowUpRight")}</a></div>
          <button class="choice" aria-label="Include ${s.id} Series in RFQ" data-pick="${s.id}"></button></article>`).join("");
    }
    paintChoices();
  }
  function paintChoices(){
    all("[data-pick]").forEach(b=>{
      const on=picked.has(b.dataset.pick);
      b.setAttribute("aria-pressed",on);
      b.closest("article").classList.toggle("chosen",on);
      b.innerHTML=icon(on?"Check":"Plus")+(on?"Selected":"Select");
    });
    const c=chosen().map(s=>s.id+" Series").join(", ");
    text("pick-help",c?"Selected for RFQ: "+c:current.length?"Select one or more series, or leave the choice to EVLINK.":"");
    $("to-rfq").innerHTML=(picked.size?"Build RFQ ("+picked.size+")":"Build RFQ")+icon("ArrowRight");
  }
  function startSelector(){
    $("matches").onclick=e=>{
      const btn=e.target.closest("[data-pick]");if(!btn)return;
      const id=btn.dataset.pick;
      if(picked.has(id))picked.delete(id);else picked.add(id);
      invalidate();paintChoices();save();
    };

    $("dual-fields").innerHTML=circuits.map(buildLoop).join("")+'<strong id="dual-sum"></strong>';
    $("target").oninput=()=>{linked=false;invalidate();filter()};
    for(const field of all(".filters input, .filters select")){
      if(field.id!=="target")field.oninput=()=>{invalidate();filter()};
    }
    restore(filterInputs(),requirements);
    $("to-rfq").onclick=()=>{
      filter();
      if(invalidFilter)return;
      reportReady=true;go("rfq");
    };
    filter();
  }
  const inputs=all("#project input, #project select, #project textarea");
  const optional=[["application","Application"],["quantity","Quantity"],["connector","Connectors"],["notes","Requirements"]];
  const contact=[["name","Name"],["company","Company"],["email","Email"]];
  const readRows=fields=>fields.filter(([k])=>value(k)).map(([k,name])=>[name,value(k)+(k==="quantity"?(+value(k)===1?" unit":" units"):"")]);
  function request(){
    const list=chosen().map(s=>s.id+" Series ("+seriesRating(s)+", "+controls[s.control]+")");
    const rows=[
      ["Requested series",screen.review?"Engineering review required":list.join(", ")||"EVLINK recommendation requested"],
      ["Circuit",dual()?"Dual circuit":"Single circuit"],
      ["Nominal voltage",voltage()+" V DC"],
      ["DC voltage range",value("min-v")?value("min-v")+"–"+value("max-v")+" V DC":"To be confirmed"],
      ["Control",controls[value("control")]]
    ];
    if(value("length"))rows.push(["Space (L × W × H)",dims.map(value).join(" × ")+" mm"]);
    const sections=[{title:"Heater requirements",rows}];
    const notes=[];
    if(dual()){
      for(const k of circuits){
        const loop=loops[k];
        const entries=[["Heat to coolant",(loop.point?compact(loop.power):String(loop.power))+" kW"]];
        if(loop.point)entries.push(...operatingRows(loop.input,loop.point));
        else entries.push(["Operating point","Manual load. Confirm coolant, inlet temperature and flow."]);
        sections.push({title:circuitName[k]+" circuit",rows:entries});
      }
      rows.push(["Combined demand",compact(loops.battery.power+loops.cabin.power)+" kW"]);
    }else{
      rows.push(["Heat to coolant",(linked?compact(target):String(target))+" kW"]);
      if(linked)sections.push({title:"Coolant operating point",rows:operatingRows(calc,solved,calc.unit==="us")});
      else notes.push("Manual power target. Confirm coolant, inlet temperature, flow and rise before sizing.");
    }
    const job=readRows(optional),person=readRows(contact);
    if(job.length) sections.push({title:"Project details",rows:job});
    if(person.length)sections.push({title:"Contact",rows:person});
    notes.push(...screen.warnings);
    if(chosen().some(s=>s.id==="W"))notes.push("Please verify the W Series housing dimensions in mm against the installation drawing.");
    if(screen.review)notes.push(...screen.excluded.map(entry=>entry.reason));
    notes.push("Please confirm allowable inlet and outlet temperatures, heat output, pressure drop and interfaces. Include price, lead time and minimum order quantity.");
    return {title:"Request for quotation",subtitle:screen.review?"Engineering review requested":"High-voltage PTC coolant heater",sections,notes:unique(notes)};
  }
  function rfqError(){
    if(!reportReady||invalidFilter)return "Choose the requirements in Heater Selector, then click Build RFQ.";
    if(!$("quantity").validity.valid)return "Quantity must be a positive whole number.";
    if(!$("email").validity.valid)return "Check the email address or leave it empty.";
    return "";
  }
  function authorized(){return !rfqError() && $("confirm-spec").checked}
  function make(tag,str){
    const el=document.createElement(tag);
    if(str!==undefined)el.textContent=str;
    return el;
  }
  function preview(){
    const root=$("rfq-preview");
    save();
    const err=rfqError();
    const ready=reportReady&&!invalidFilter;
    $("rfq").classList.toggle("needs-selection",!ready);
    showError("rfq-error",ready?err:"");
    $("approval").hidden=!ready;
    $("rfq-pdf").disabled=$("copy").disabled=!authorized();
    root.replaceChildren();
    if(!ready){
      const box=make("div");box.className="start-request";
      const link=make("a","Review heater requirements");link.href=route("selector");link.className="btn";
      box.append(make("h3","Set the operating conditions"),make("p",err),link);
      root.append(box);return;
    }
    if(sample&&linked&&!dual()&&!$("confirm-spec").checked) {
      const p=make("p","This draft uses the example calculation. Check that it describes your project before exporting.");
      p.className="review callout";root.append(p);
    }
    const report=request();
    for(const section of report.sections){
      const details=make("dl");
      section.rows.forEach(([k,v])=>{
        const row=make("div");row.append(make("dt",k),make("dd",v));details.append(row);
      });
      root.append(make("h3",section.title),details);
    }
    for(const message of report.notes){
      const p=make("p",message);p.className="muted";root.append(p);
    }
  }
  function startRequest(){
    restore(inputs,state.project);
    $("confirm-spec").checked=false;
    if(reportReady)filter();
    preview();
    $("confirm-spec").onchange=preview;
    inputs.forEach(input=>input.addEventListener("input",preview));
    $("clear").onclick=()=>{
      if(!inputs.some(input=>input.value))return notice("No project details to clear.");
      promptUser("Clear project details?","Your heater selection and calculator values will stay in place.","Clear details",()=>{
        inputs.forEach(input=>input.value="");$("confirm-spec").checked=false;preview();notice("Project details cleared.");
      });
    };
    $("rfq-pdf").onclick=()=>{if(authorized())pdf(request(),"EVLINK-heater-RFQ.pdf")};
    $("copy").onclick=async()=>{
      if(!authorized())return;
      const {title,subtitle,sections,notes}=request();
      const msg=[title+" – "+subtitle+" ("+today()+")","Dear EVLINK team,",...sections.map(s=>s.title+"\n"+s.rows.map(row=>row.join(": ")).join("\n")),notes.join(" "),"Thank you."].join("\n\n");
      try{
        await navigator.clipboard.writeText(msg);notice("RFQ message copied.");
      }catch{
        const ta=make("textarea");ta.value=msg;ta.readOnly=true;
        promptUser("Copy the selected RFQ message",ta,"Close");ta.focus();ta.select();
      }
    };
  }
  if(page==="calculator")startCalculator();
  else {
    try{solved=solve(calc)}catch{solved=null}
    if(isSelector)startSelector();
    else if(page==="rfq")startRequest();
  }
})();
