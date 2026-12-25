import { test } from "node:test";
import assert from "node:assert/strict";
import { initialState, loadState, getRun, parseCents, calculate, totals, updateEmployee, transition, changePeriod, MAX_CENTS } from "./model.js";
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
test("three sample periods each contain unique fictional rows and balance",()=>{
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
  const identity=structuredClone(starting); identity.runs[1].rows[0].name="Not a fictional seed";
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
  assert.match(html, /type="module" src="app.js"/);
  assert.match(html, /href="styles.css"/);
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
  const views=["overview","employees","runs","guide"].map(id=>elements.get(id));
  const nav=views.map(view=>Object.assign(new Element("nav-"+view.id),{dataset:{view:view.id}}));
  const brand=new Element("brand");
  let persisted=null;
  const realTimeout=globalThis.setTimeout, realClear=globalThis.clearTimeout;
  const originals=Object.fromEntries(["document","localStorage","window"].map(key=>[key,Object.getOwnPropertyDescriptor(globalThis,key)]));
  const put=(key,value)=>Object.defineProperty(globalThis,key,{value,configurable:true,writable:true});
  put("document",{getElementById:id=>elements.get(id),querySelector:()=>brand,querySelectorAll:selector=>selector===".view"?views:nav});
  put("localStorage",{getItem:()=>persisted,setItem:(_,value)=>{persisted=value;}});
  put("window",{confirm:()=>true});
  globalThis.setTimeout=()=>0; globalThis.clearTimeout=()=>{};
  const $=id=>elements.get(id);
  const click=(id,data)=>$(id).emit("click",{closest:()=>({dataset:data})});
  try {
    await import("./app.js?entry-smoke");
    assert.match($("ledger").innerHTML,/Avery Example/);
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
    assert.match($("ledger").innerHTML,/\$5,000.10/);
    click("workflow",{action:"review"});
    assert.match($("run-badge").innerHTML,/Reviewed/);
    click("workflow",{action:"reopen"});
    click("workflow",{action:"review"});
    click("workflow",{action:"approve"});
    assert.match($("run-badge").innerHTML,/Approved/);
    assert.doesNotMatch($("ledger").innerHTML,/data-edit=/);
    assert.equal(getRun(loadState(persisted)).status,"approved");
    nav.find(n=>n.dataset.view==="runs").emit("click");
    assert.match($("events").innerHTML,/Demo approval recorded/);
    click("history",{period:"2027-01"});
    assert.equal($("period").value,"2027-01");
    nav.find(n=>n.dataset.view==="employees").emit("click");
    assert.match($("directory").innerHTML,/Jordan Placeholder/);
    $("reset").emit("click");
    assert.equal($("period").value,"2026-12");
    assert.match($("ledger").innerHTML,/\$4,800.00/);
    assert.deepEqual(loadState(persisted),initialState());
  } finally {
    for(const [key,descriptor] of Object.entries(originals)) {
      if(descriptor) Object.defineProperty(globalThis,key,descriptor); else delete globalThis[key];
    }
    globalThis.setTimeout=realTimeout; globalThis.clearTimeout=realClear;
  }
});
