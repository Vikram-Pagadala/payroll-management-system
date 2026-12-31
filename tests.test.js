import './workspace.test.cjs';
import { test } from "node:test";
import assert from "node:assert/strict";
import { initialState, loadState, getRun, parseCents, calculate, totals, updateEmployee, transition, changePeriod, MAX_CENTS, departmentTotals, compareRuns, demoStatement, exportRegister, runEvents } from "./model.js";
import { readFileSync } from "node:fs";
test("cent parsing is exact and rejects negative, scientific, fractional-cent or too-large input",()=>{
  assert.equal(parseCents("0.01"),1);
  assert.equal(parseCents("12.5"),1250);
  assert.equal(parseCents("1000000.00"),MAX_CENTS);
  for (const text of ["-1","", "2.111", "1e4", "1000000.01", "12,000", "NaN", "Infinity"]) assert.throws(()=>parseCents(text));
});
test("known example rounds sample deduction half-up",()=>{
  assert.deepEqual(calculate({ base:480000,allowance:35000,bonus:12000 }),{ gross:527000,percentage:38208,fixed:1250,deduction:39458,net:487542 });
});
test("zero gross and small amounts never yield negative net",()=>{
  assert.deepEqual(calculate({base:0,allowance:0,bonus:0}),{gross:0,percentage:0,fixed:0,deduction:0,net:0});
  const tiny=calculate({base:1,allowance:0,bonus:0});
  assert.equal(tiny.net,0);
  assert.equal(tiny.deduction,1);
});
test("large valid cents remain safe and balanced",()=>{
  const result=calculate({base:MAX_CENTS,allowance:MAX_CENTS,bonus:MAX_CENTS});
  assert.equal(result.gross,300000000);
  assert.equal(result.gross-result.deduction,result.net);
  assert.ok(Number.isSafeInteger(result.deduction));
  assert.throws(()=>calculate({base:0.1,allowance:0,bonus:0}));
  assert.throws(()=>calculate({base:-1,allowance:0,bonus:0}));
});
test("three sample periods each contain unique sample rows and balance",()=>{
  const state=initialState();
  assert.equal(state.runs.length,3);
  for(const run of state.runs){
    assert.equal(new Set(run.rows.map(row=>row.id)).size,6);
    const summary=totals(run.rows);
    assert.equal(summary.gross-summary.deduction,summary.net);
    assert.equal(summary.deduction,summary.fixed+summary.percentage);
  }
});
test("editing a draft updates only the selected period; exact storage round-trip",()=>{
  const before=initialState(), id=getRun(before).rows[0].id;
  const after=updateEmployee(before,id,{base:100,allowance:20,bonus:5,name:"ignored"});
  assert.equal(getRun(after).rows[0].base,100);
  assert.equal(getRun(after).rows[0].name,getRun(before).rows[0].name);
  assert.equal(getRun(before).rows[0].base,480000);
  assert.deepEqual(after.runs[0],before.runs[0]);
  assert.deepEqual(loadState(JSON.stringify(after)),after);
});
test("review and approval transitions prevent direct approval, reopen reviewed runs, lock approved runs",()=>{
  const state=initialState();
  assert.throws(()=>transition(state,"approve"));
  const review=transition(state,"review");
  assert.equal(getRun(review).status,"reviewed");
  assert.throws(()=>updateEmployee(review,"DEMO-101",{base:100,allowance:20,bonus:0}));
  assert.equal(getRun(transition(review,"reopen")).status,"draft");
  const approved=transition(review,"approve");
  assert.equal(getRun(approved).status,"approved");
  assert.throws(()=>transition(approved,"reopen"));
  assert.throws(()=>updateEmployee(approved,"DEMO-101",{base:0,allowance:0,bonus:0}));
});
test("tampered or corrupt storage is rejected and reset creates fresh objects",()=>{
  const starting=initialState();
  assert.deepEqual(loadState("{bad json"),starting);
  const forged=structuredClone(starting);
  forged.runs[1].rows[0].base=-1;
  assert.deepEqual(loadState(JSON.stringify(forged)),starting);
  const identity=structuredClone(starting); identity.runs[1].rows[0].name="Not a sample seed";
  assert.deepEqual(loadState(JSON.stringify(identity)),starting);
  assert.notStrictEqual(getRun(initialState()).rows[0],getRun(starting).rows[0]);
});
test("approved historical periods remain isolated when switching",()=>{
  const state=initialState(), other=changePeriod(state,"2026-11");
  assert.equal(getRun(other).status,"approved");
  assert.equal(getRun(state).status,"draft");
  assert.throws(()=>changePeriod(state,"bad"));
});
test("static entry references local files and contains core UI controls",()=>{
  const html=readFileSync(new URL("./index.html",import.meta.url),"utf8");
  const js=readFileSync(new URL("./app.js",import.meta.url),"utf8");
  const ids=[...js.matchAll(/\$\("([\w-]+)"\)/g)].map(match=>match[1]);
  for (const id of new Set(ids)) assert.ok(html.includes(`id="${id}"`),`Missing DOM target ${id}`);
  assert.match(html, /type="module" src="app\.js\?v=20270101-reports"/);
  assert.match(html, /src="\.\/report-kit\.js\?v=20270101-reports"/);
  assert.match(html, /href="styles\.css\?v=20261227-r2"/);
  assert.match(html,/No real tax calculations/);
});
test("entry module executes and wires core demo actions through a simulated DOM", async () => {
  // Deliberately small DOM harness: checks JS wiring, not browser layout/focus.
  class Element {
    constructor(id) { this.id=id; this.hidden=false; this.value=""; this.innerHTML=""; this.textContent=""; this.dataset={}; this.events={}; this.attrs={}; this.open=false; }
    addEventListener(event,handler) { this.events[event]=handler; }
    setAttribute(name,value) { this.attrs[name]=value; }
    removeAttribute(name) { delete this.attrs[name]; }
    showModal() { this.open=true; }
    close() { this.open=false; }
    emit(event, target=this) { this.events[event]?.({ target, preventDefault(){} }); }
  }
  const html=readFileSync(new URL("./index.html",import.meta.url),"utf8");
  const elements=new Map([...html.matchAll(/id="([^"]+)"/g)].map(match=>[match[1],new Element(match[1])]));
  const views=["overview","employees","runs","guide","statements","comparison","departments","audit"].map(id=>elements.get(id));
  const nav=views.map(view=>Object.assign(new Element("nav-"+view.id),{dataset:{view:view.id}}));
  const brand=new Element("brand");
  let downloaded;
  let persisted=null;
  const realTimeout=globalThis.setTimeout, realClear=globalThis.clearTimeout;
  const originals=Object.fromEntries(["document","localStorage","window"].map(key=>[key,Object.getOwnPropertyDescriptor(globalThis,key)]));
  const put=(key,value)=>Object.defineProperty(globalThis,key,{value,configurable:true,writable:true});
  put("document",{getElementById:id=>elements.get(id),querySelector:()=>brand,querySelectorAll:selector=>selector===".view"?views:nav,body:{appendChild(){}},createElement:()=>({click(){downloaded=this;},remove(){}})});
  put("localStorage",{getItem:()=>persisted,setItem:(_,value)=>{persisted=value;}});
  put("window",{confirm:()=>true});
  globalThis.setTimeout=()=>0; globalThis.clearTimeout=()=>{};
  const $=id=>elements.get(id);
  const click=(id,data)=>$(id).emit("click",{closest:()=>({dataset:data})});
  try {
    await import("./app.js?entry-smoke");
    assert.match($("ledger").innerHTML,/Avery Example/);
    assert.match($("workflow").innerHTML,/class="step active" aria-current="step"/);
    assert.equal(($("workflow").innerHTML.match(/class="step pending"/g)||[]).length,2);
    $("search").value="Taylor Mock"; $("search").emit("input");
    assert.match($("ledger").innerHTML,/Taylor Mock/);
    assert.doesNotMatch($("ledger").innerHTML,/Avery Example/);
    $("search").value=""; $("search").emit("input");
    click("ledger",{edit:"DEMO-101"});
    assert.equal($("edit-dialog").open,true);
    $("base").value="-1"; $("edit-form").emit("submit");
    assert.match($("form-error").textContent,/non-negative/);
    $("base").value="5000.10"; $("edit-form").emit("submit");
    assert.equal($("edit-dialog").open,false);
    assert.match($("ledger").innerHTML,/₹5,000.10/);
    click("workflow",{action:"review"});
    assert.match($("run-badge").innerHTML,/Reviewed/);
    assert.equal(($("workflow").innerHTML.match(/class="step done"/g)||[]).length,1);
    assert.match($("workflow").innerHTML,/class="step active" aria-current="step"/);
    click("workflow",{action:"reopen"});
    click("workflow",{action:"review"});
    click("workflow",{action:"approve"});
    assert.match($("run-badge").innerHTML,/Approved/);
    assert.equal(($("workflow").innerHTML.match(/class="step done"/g)||[]).length,3);
    assert.equal(($("workflow").innerHTML.match(/aria-current="step"/g)||[]).length,1);
    assert.doesNotMatch($("ledger").innerHTML,/data-edit=/);
    assert.equal(getRun(loadState(persisted)).status,"approved");
    nav.find(n=>n.dataset.view==="runs").emit("click");
    assert.match($("events").innerHTML,/Demo approval recorded/);
    click("history",{period:"2027-01"});
    assert.equal($("period").value,"2027-01");
    nav.find(n=>n.dataset.view==="employees").emit("click");
    assert.match($("directory").innerHTML,/Jordan Placeholder/);
    assert.match($("directory").innerHTML,/SYN-OPS/);
    click("quick-actions",{quick:"statements"});
    assert.match($("statement-output").innerHTML,/Avery Example/);
    $("statement-employee").value="DEMO-106"; $("statement-employee").emit("change");
    assert.match($("statement-output").innerHTML,/Taylor Mock/);
    click("quick-actions",{quick:"comparison"});
    assert.match($("variance-table").innerHTML,/Gross Δ/);
    $("changed-only").checked=true; $("changed-only").emit("change");
    assert.match($("variance-summary").innerHTML,/Net variance/);
    click("quick-actions",{quick:"departments"});
    assert.match($("department-summary").innerHTML,/Engineering/);
    click("quick-actions",{quick:"audit"});
    $("event-filter").value="approval"; $("event-filter").emit("change");
    assert.match($("audit-table").innerHTML,/Demo approval recorded/);
    assert.doesNotMatch($("audit-table").innerHTML,/Updated pay components/);
    click("quick-actions",{quick:"export"});
    assert.equal(downloaded.download,"sample-payroll-2027-01.csv");
    const downloadedCSV=await (await fetch(downloaded.href)).text();
    assert.match(downloadedCSV,/demo_employee_id/);
    assert.match(downloadedCSV,/gross_inr_paise,sample_percentage_inr_paise,sample_fixed_inr_paise,deduction_inr_paise,net_inr_paise/);
    assert.match(downloadedCSV,/Avery Example/);
    URL.revokeObjectURL(downloaded.href);
    $("reset").emit("click");
    assert.equal($("period").value,"2026-12");
    assert.match($("ledger").innerHTML,/₹4,800.00/);
    assert.deepEqual(loadState(persisted),initialState());
  } finally {
    for(const [key,descriptor] of Object.entries(originals)) {
      if(descriptor) Object.defineProperty(globalThis,key,descriptor); else delete globalThis[key];
    }
    globalThis.setTimeout=realTimeout; globalThis.clearTimeout=realClear;
  }
});

test("department reporting sums exact rounded employee totals",()=>{
  const run=getRun(initialState()), groups=departmentTotals(run);
  assert.equal(groups.length,3);
  assert.equal(groups.reduce((n,g)=>n+g.employees,0),run.rows.length);
  for(const key of ["gross","deduction","net"]) assert.equal(groups.reduce((sum,g)=>sum+g[key],0),totals(run.rows)[key]);
});
test("period comparison preserves signed cent deltas and totals",()=>{
  const state=initialState(), current=getRun(state), baseline=state.runs[0];
  const report=compareRuns(current,baseline);
  assert.equal(report.records.length,6);
  assert.deepEqual(report.records.find(r=>r.id==="DEMO-104").delta,{gross:0,deduction:0,net:0});
  assert.equal(report.delta.gross,totals(current.rows).gross-totals(baseline.rows).gross);
  assert.equal(report.delta.net,report.delta.gross-report.delta.deduction);
  const reversed=compareRuns(baseline,current);
  assert.equal(reversed.delta.net,-report.delta.net);
});
test("sample statement and register CSV use calculated cents, never actual pay data",()=>{
  const run=getRun(initialState()), statement=demoStatement(run,"DEMO-101"), csv=exportRegister(run);
  assert.equal(statement.employee.name,"Avery Example");
  assert.equal(statement.gross,527000);
  assert.equal(statement.net,487542);
  assert.throws(()=>demoStatement(run,"unknown"));
  assert.equal(csv.trim().split("\r\n").length,7);
  assert.match(csv,/gross_cents,sample_percentage_cents,sample_fixed_cents,deduction_cents,net_cents/);
  assert.match(csv,/"527000","38208","1250","39458","487542"/);
});
test("event log filters demo history across periods without inventing timestamps",()=>{
  let state=initialState();
  state=updateEmployee(state,"DEMO-101",{base:100,allowance:0,bonus:0});
  state=transition(state,"review");
  state=transition(state,"reopen");
  assert.equal(runEvents(state,"edit").length,1);
  assert.equal(runEvents(state,"reopen").length,1);
  assert.equal(runEvents(state,"approval").length,1);
  assert.ok(runEvents(state,"all").every(event=>event.sequence>0));
});

test('walkthrough routes and highlights a real control, progresses, skips and replays without auto-clicking actions',async()=>{
 const {readFileSync:read}=await import('node:fs'),{runInNewContext}=await import('node:vm');
 const module={exports:{}};runInNewContext(read('./tour.js','utf8'),{module});
 const {config,init}=module.exports,html=read('./index.html','utf8');
 assert.ok(config.steps.length>=10);assert.ok(html.includes('src="./tour.js?v=20261229-staff-inr-reports"'));
 assert.ok(config.steps.every(step=>step[3]&&step[1].includes('Click')||step[3]&&step[1].includes('highlighted')));
 const store=new Map(),win={localStorage:{getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v)},location:{},requestAnimationFrame(fn){fn();return 1},cancelAnimationFrame(){},getComputedStyle(){return {visibility:'visible',display:'block'}},addEventListener(){},innerHeight:800,innerWidth:390};
 function build(){
  const map=new Map(),found=[];
  function node(id){if(!map.has(id)){const events={},classes=new Set(),attrs=new Map();
  map.set(id,{id,open:false,events,textContent:'',disabled:false,isConnected:true,style:{},classList:{add:v=>classes.add(v),remove:v=>classes.delete(v),contains:v=>classes.has(v),toggle:(v,b)=>b?classes.add(v):classes.delete(v)},getAttribute:k=>attrs.get(k),setAttribute(k,v){attrs.set(k,v)},removeAttribute:k=>attrs.delete(k),closest(){return null},getClientRects(){return [1]},getBoundingClientRect(){return {left:30,right:250,top:300,bottom:350,width:220,height:220}},focus(){this.focused=true},scrollIntoView(){this.scrolled=true},addEventListener(type,fn){events[type]=fn},append(){},click(){this.clicked=true;events.click?.()},show(){this.open=true},close(){this.open=false;events.close?.()}})}
  return map.get(id)}
  const body=node('body');const doc={body,activeElement:body,getElementById:node,createElement:()=>node('pointer'),addEventListener(){},querySelector(sel){return node(sel)},querySelectorAll(sel){found.push(sel);return [node(sel)]}};
  return {doc,node,found};
 }
 let {doc,node,found}=build();const tour=init(doc,win),dialog=node('tour-dialog');
 assert.equal(dialog.open,true);assert.equal(node('tour-back').disabled,true);assert.equal(node('tour-heading').textContent,config.steps[0][0]);
 const initial=node(config.steps[0][3]);assert.equal(initial.classList.contains('guided-spotlight'),true);assert.equal(initial.scrolled,true);assert.equal(initial.clicked,undefined);
 node('tour-next').click();assert.equal(tour.current(),1);assert.equal(initial.classList.contains('guided-spotlight'),false);
 const target=node(config.steps[1][3]);assert.equal(target.classList.contains('guided-spotlight'),true);node('tour-explore').click();assert.equal(target.focused,true);assert.equal(target.clicked,undefined);assert.equal(dialog.open,true);
 node('tour-back').click();assert.equal(tour.current(),0);node('tour-skip').click();assert.equal(dialog.open,false);assert.equal(initial.classList.contains('guided-spotlight'),false);assert.equal(store.get(config.key),'seen');
 ({doc,node,found}=build());init(doc,win);assert.equal(node('tour-dialog').open,false);node('tour-open').click();assert.equal(node('tour-dialog').open,true);
 for(let i=0;i<config.steps.length;i++)node('tour-next').click();assert.equal(node('tour-dialog').open,false);
 node('tour-open').click();let prevented=false;node('tour-dialog').events.cancel({preventDefault(){prevented=true}});assert.ok(prevented);assert.equal(node('tour-dialog').open,false);
});

import './report-kit.js';
const reportApi=globalThis.PortfolioReports;

test('filtered reports preserve inclusive ranges, status and undated records',()=>{
 const {filterRows}=reportApi;
 const rows=[{start:'2027-01-01',end:'2027-01-02',status:'Open',cells:[1]},{start:'2027-01-03',end:'2027-01-03',status:'Closed',cells:[2]}];
 assert.equal(filterRows(rows,'2027-01-02','2027-01-02').length,1);
 assert.equal(filterRows(rows,'2027-01-03','2027-01-03','Closed').length,1);
 assert.equal(filterRows(rows,'2027-01-04','2027-01-05').length,0);
 assert.throws(()=>filterRows(rows,'2027-02-30',''));
 assert.throws(()=>filterRows(rows,'2027-01-03','2027-01-02'));
 assert.equal(filterRows([{status:'Open',cells:[3]}],'2027-01-01','2027-01-01','Open',false).length,1);
 assert.equal(rows.length,2);
});
test('filtered CSV escapes formula strings, quotes, and integer INR paise',()=>{
 const {toCSV,cash,inr,sum}=reportApi;
 const rows=[{cells:['=cmd()','a,"b"',cash(12500,100)]},{cells:[' \t@formula','sample',cash(2500,100)]}];
 const csv=toCSV(['label','detail','net_inr_paise'],rows);
 assert.ok(csv.includes("\"'=cmd()\""));
 assert.ok(csv.includes('"a,""b"""'));
 assert.ok(csv.includes('"12500"'));
 assert.ok(csv.includes("\"' \t@formula\""));
 assert.equal(sum(rows,2),15000);
 assert.equal(inr(15000,100),'₹150.00');
});
