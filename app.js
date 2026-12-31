import { STORAGE_KEY, PERIODS, COMPONENTS, initialState, loadState, getRun, changePeriod, updateEmployee, transition, calculate, totals, money, parseCents, departmentTotals, compareRuns, demoStatement, exportRegister, runEvents } from "./model.js?v=20270101-inr";

const $ = id => document.getElementById(id);
const escape = value => String(value).replace(/[&<>"']/g, char => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" })[char]);
let state;
let storageAvailable = true;
try { state = loadState(localStorage.getItem(STORAGE_KEY)); }
catch { state = initialState(); storageAvailable = false; }
let activeView = "overview";
let editId;
let toastTimer;
const labels = { overview:"Overview", employees:"Employees", staff:"Staff & shifts", runs:"Pay periods", statements:"Sample statements", comparison:"Period comparison", departments:"Department reports", audit:"Activity log", guide:"Calculation guide" };
const capitalize = text => text[0].toUpperCase() + text.slice(1);
const statusBadge = status => `<span class="status ${status}">${capitalize(status)}</span>`;
const employeeCell = row => `<div class="emp-cell"><span class="avatar" aria-hidden="true">${escape(row.initials)}</span><div><strong>${escape(row.name)}</strong><small>${escape(row.id)} · ${escape(row.team)}</small></div></div>`;

function save() {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); storageAvailable = true; }
  catch { storageAvailable = false; }
}
function toast(message,kind="info") {
  const el = $("toast");
  el.textContent = message + (storageAvailable ? "" : " Browser storage unavailable; changes may not persist.");
  el.hidden = false;
  globalThis.PortfolioMotion?.feedback(el,kind==="success"&&!storageAvailable?"info":kind);
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el.hidden = true; }, 4500);
}
function switchView(view) {
  if (!(view in labels)) return;
  activeView = view;
  for (const section of document.querySelectorAll(".view")) section.hidden = section.id !== view;
  for (const button of document.querySelectorAll("[data-view]")) {
    if (button.dataset.view === view) button.setAttribute("aria-current","page");
    else button.removeAttribute("aria-current");
  }
  $("breadcrumb").textContent = labels[view];
  render();
}
function renderLedger() {
  const run = getRun(state);
  const query = $("search").value.trim().toLowerCase();
  const team = $("team-filter").value || "all";
  const rows = run.rows.filter(row => (team === "all" || row.team === team) && [row.name,row.team,row.id,row.role].some(value => value.toLowerCase().includes(query)));
  $("ledger").innerHTML = `<table><thead><tr><th scope="col">Employee</th><th scope="col" class="num">Base</th><th scope="col" class="num">Allowance</th><th scope="col" class="num">Bonus</th><th scope="col" class="num">Gross</th><th scope="col" class="num">Sample deductions</th><th scope="col" class="num">Net pay</th><th scope="col">Action</th></tr></thead><tbody>${rows.map(row => {
    const pay = calculate(row);
    return `<tr><td>${employeeCell(row)}</td><td class="num">${money(row.base)}</td><td class="num">${money(row.allowance)}</td><td class="num">${money(row.bonus)}</td><td class="num">${money(pay.gross)}</td><td class="num" title="Sample percentage: ${money(pay.percentage)}; sample fixed: ${money(pay.fixed)}">${money(pay.deduction)}</td><td class="num net">${money(pay.net)}</td><td>${run.status === "draft" ? `<button class="small-btn" data-edit="${row.id}" aria-label="Edit ${escape(row.name)}">Edit</button>` : "Locked"}</td></tr>`;
  }).join("") || '<tr><td colspan="8">No matching employees.</td></tr>'}</tbody></table>`;
}
function renderOverview() {
  const run = getRun(state);
  const summary = totals(run.rows);
  $("period").value = state.selected;
  const prior=state.runs[state.runs.indexOf(run)-1]; const previous=prior?totals(prior.rows):null;
  const cmp=(key,note)=>previous?note+" · "+(summary[key]-previous[key]>=0?"+":"")+money(summary[key]-previous[key])+" vs prior period":note+" · no prior period";
  const metrics = [
    { title:"Gross payroll", icon:"↗", value:money(summary.gross), note:cmp("gross","Total sample earnings") },
    { title:"Sample deductions", icon:"−", value:money(summary.deduction), note:cmp("deduction","Arbitrary percentage + fixed") },
    { title:"Net pay", icon:"✓", value:money(summary.net), note:cmp("net","Illustrative total only"), primary:true },
    { title:"Employees", icon:"♙", value:run.rows.length, note:"Sample employee records" }
  ];
  $("metrics").innerHTML = metrics.map(metric => `<article class="metric ${metric.primary ? "primary-metric" : ""}"><div class="metric-label">${metric.title}<span class="metric-icon" aria-hidden="true">${metric.icon}</span></div><strong>${metric.value}</strong><small>${metric.note}</small></article>`).join("");
  const components = COMPONENTS.map((key,index) => ({ title:capitalize(key), value:run.rows.reduce((sum,row)=>sum + row[key],0), index }));
  $("breakdown").innerHTML = `<div class="bar" role="img" aria-label="${components.map(c=>c.title + " " + money(c.value)).join(", ")}">${components.map(c=>`<span class="legend-color-${c.index}" style="width:${summary.gross ? c.value / summary.gross * 100 : 0}%"></span>`).join("")}</div>${components.map(c=>`<div class="legend-row"><span><span class="legend-dot legend-color-${c.index}"></span>${c.title}</span><strong>${money(c.value)}</strong></div>`).join("")}`;
  $("run-badge").innerHTML = statusBadge(run.status);
  const statuses = ["draft","reviewed","approved"];
  const index = statuses.indexOf(run.status);
  const workflowCopy = {
    draft:"Validate the sample register before marking it reviewed. Review stays in this browser.",
    reviewed:"Review complete. Approve the example run, or return it to draft to edit amounts.",
    approved:"Approval recorded in this browser only. No real payroll, tax filing or payment was performed."
  };
  const buttons = run.status === "draft" ? [["review","Mark as reviewed","primary"]] : run.status === "reviewed" ? [["approve","Approve sample run","primary"],["reopen","Return to draft","secondary"]] : [];
  $("workflow").innerHTML = `<ol class="steps" aria-label="Payroll run progress">${statuses.map((status,i)=>{const done=i<index || index===2; const current=i===index; const state=done?"Completed":current?"Current step":"Pending";return `<li class="step ${done?"done":current?"active":"pending"}"${current?' aria-current="step"':""}><span class="step-marker" aria-hidden="true">${done?"✓":i+1}</span><span class="step-label">${capitalize(status)}</span><span class="step-state">${state}</span></li>`}).join("")}</ol><p class="workflow-copy">${workflowCopy[run.status]}</p><div class="actions">${buttons.map(([action,label,kind])=>`<button class="${kind}" data-action="${action}">${label}</button>`).join("")}</div>`;
  const teamValues=departmentTotals(run).map(group=>[group.team,group.gross]);
  const periodValues=state.runs.map(item=>[periodName(item.period),totals(item.rows).net]);
  function liveChart(pairs){const max=Math.max(1,...pairs.map(pair=>pair[1]));return pairs.map(pair=>'<div class="live-chart-row"><span>'+escape(pair[0])+'</span><div class="live-chart-track" aria-hidden="true"><span style="width:'+Math.round(pair[1]/max*100)+'%"></span></div><strong>'+money(pair[1])+'</strong></div>').join('');}
  $("overview-team-chart").innerHTML=liveChart(teamValues);
  $("period-trend-chart").innerHTML=liveChart(periodValues);
  renderLedger();
}
function renderDirectory() {
  $("directory").innerHTML = getRun(state).rows.map(row => `<article class="panel"><span class="avatar" aria-hidden="true">${escape(row.initials)}</span><h2>${escape(row.name)}</h2><p>${escape(row.id)} · ${escape(row.role)}</p><p>${escape(row.grade)} · Cost center ${escape(row.costCenter)} · Sample monthly pay</p><span class="subtle-badge">${escape(row.team)}</span></article>`).join("");
}
function renderRuns() {
  $("history").innerHTML = `<table><thead><tr><th scope="col">Pay period</th><th scope="col">Status</th><th scope="col" class="num">Gross</th><th scope="col" class="num">Deductions</th><th scope="col" class="num">Net</th><th scope="col">Action</th></tr></thead><tbody>${state.runs.map(run => {
    const period = PERIODS.find(p=>p.id===run.period);
    const sum = totals(run.rows);
    return `<tr><td><strong>${period.label}</strong><br><small>${period.start} to ${period.end}</small></td><td>${statusBadge(run.status)}</td><td class="num">${money(sum.gross)}</td><td class="num">${money(sum.deduction)}</td><td class="num net">${money(sum.net)}</td><td><button class="small-btn" data-period="${run.period}">Open period</button></td></tr>`;
  }).join("")}</tbody></table>`;
  const run = getRun(state);
  $("events").innerHTML = `<h2>${PERIODS.find(p=>p.id===run.period).label}: sample run history</h2><ol>${run.history.map(event=>`<li>${escape(event)}</li>`).join("")}</ol>`;
}
function periodName(id) { return PERIODS.find(period=>period.id===id).label; }
function renderStatement() {
  const run=getRun(state);
  const select=$("statement-employee");
  const previous=select.value;
  select.innerHTML=run.rows.map(row=>`<option value="${row.id}">${escape(row.name)} · ${row.id}</option>`).join("");
  select.value=run.rows.some(row=>row.id===previous)?previous:run.rows[0].id;
  const item=demoStatement(run,select.value);
  $("statement-output").innerHTML=`<div class="panel-heading"><div><p class="eyebrow">SAMPLE / ${periodName(item.period)}</p><h2>${escape(item.employee.name)}</h2><p>${item.employee.id} · ${escape(item.employee.team)} · ${escape(item.employee.role)}</p><p>${escape(item.employee.grade)} · ${escape(item.employee.costCenter)} · Sample monthly pay</p></div>${statusBadge(item.status)}</div><div class="notice"><span aria-hidden="true">ⓘ</span><p>Illustrative values only. Not a payroll document, tax calculation, or proof of income.</p></div><dl><dt>Base</dt><dd>${money(item.employee.base)}</dd><dt>Allowance</dt><dd>${money(item.employee.allowance)}</dd><dt>Bonus</dt><dd>${money(item.employee.bonus)}</dd><dt><strong>Gross</strong></dt><dd>${money(item.gross)}</dd><dt>Arbitrary 7.25% sample deduction</dt><dd>${money(item.percentage)}</dd><dt>Arbitrary capped fixed deduction</dt><dd>${money(item.fixed)}</dd><dt>Total sample deductions</dt><dd>${money(item.deduction)}</dd><dt class="statement-net">Sample net</dt><dd class="statement-net">${money(item.net)}</dd></dl>`;
}
function deltaText(value) { return (value>0?"+":"")+money(value); }
function deltaClass(value) { return value<0?"delta-negative":value>0?"delta-positive":""; }
function renderComparison() {
  const current=getRun(state);
  const select=$("baseline");
  const old=select.value;
  const choices=PERIODS.filter(period=>period.id!==current.period);
  select.innerHTML=choices.map(period=>`<option value="${period.id}">${period.label}</option>`).join("");
  select.value=choices.some(period=>period.id===old)?old:choices[0].id;
  const baseline=state.runs.find(run=>run.period===select.value);
  const result=compareRuns(current,baseline);
  $("compare-caption").textContent=periodName(current.period)+" vs "+periodName(baseline.period);
  $("variance-summary").innerHTML=["gross","deduction","net"].map(key=>`<article class="metric"><div class="metric-label">${capitalize(key)} variance</div><strong class="${deltaClass(result.delta[key])}">${deltaText(result.delta[key])}</strong><small>Current − reference</small></article>`).join("");
  const records=result.records.filter(row=>!$("changed-only").checked||Object.values(row.delta).some(value=>value!==0));
  $("variance-table").innerHTML=`<table><thead><tr><th scope="col">Sample employee</th><th scope="col" class="num">Reference gross</th><th scope="col" class="num">Current gross</th><th scope="col" class="num">Gross Δ</th><th scope="col" class="num">Deduction Δ</th><th scope="col" class="num">Net Δ</th></tr></thead><tbody>${records.map(row=>`<tr><td>${escape(row.name)}<br><small>${row.id} · ${escape(row.team)}</small></td><td class="num">${money(row.baseline.gross)}</td><td class="num">${money(row.current.gross)}</td>${["gross","deduction","net"].map(key=>`<td class="num ${deltaClass(row.delta[key])}">${deltaText(row.delta[key])}</td>`).join("")}</tr>`).join("")||'<tr><td colspan="6">No changed sample rows.</td></tr>'}</tbody></table>`;
}
function renderDepartments() {
  const run=getRun(state), groups=departmentTotals(run), sum=totals(run.rows);
  $("department-summary").innerHTML=`<div class="panel-heading"><div><p class="eyebrow">${periodName(run.period)}</p><h2>Gross by department</h2></div>${statusBadge(run.status)}</div>${groups.map(group=>`<div class="department-bar"><span>${escape(group.team)}</span><div class="bar" role="img" aria-label="${escape(group.team)} gross: ${money(group.gross)}"><span class="legend-color-0" style="width:${sum.gross ? group.gross/sum.gross*100:0}%"></span></div><strong>${money(group.gross)}</strong></div>`).join("")}<div class="table-wrap"><table><thead><tr><th scope="col">Department</th><th scope="col" class="num">Employees</th><th scope="col" class="num">Gross</th><th scope="col" class="num">Sample deductions</th><th scope="col" class="num">Net</th></tr></thead><tbody>${groups.map(group=>`<tr><td>${escape(group.team)}</td><td class="num">${group.employees}</td><td class="num">${money(group.gross)}</td><td class="num">${money(group.deduction)}</td><td class="num net">${money(group.net)}</td></tr>`).join("")}</tbody></table></div>`;
}
function renderAudit() {
  const events=runEvents(state,$("event-filter").value||"all");
  $("audit-table").innerHTML=`<table><thead><tr><th scope="col">Pay period</th><th scope="col">Local sequence</th><th scope="col">Type</th><th scope="col">Event</th></tr></thead><tbody>${events.map(event=>`<tr><td>${periodName(event.period)}</td><td>#${event.sequence}</td><td><span class="subtle-badge">${capitalize(event.category)}</span></td><td>${escape(event.text)}</td></tr>`).join("")||'<tr><td colspan="4">No events match this type.</td></tr>'}</tbody></table>`;
}
function downloadRegister() {
  const run=getRun(state);
  const file=new Blob([exportRegister(run,{inrHeaders:true})],{type:"text/csv;charset=utf-8"});
  const link=document.createElement("a");
  const url=URL.createObjectURL(file);
  link.href=url; link.download="sample-payroll-"+run.period+".csv";
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
  toast("Downloaded synthetic register in integer INR paise.");
}
function render() {
  if (activeView === "overview") renderOverview();
  if (activeView === "employees") renderDirectory();
  if (activeView === "runs") renderRuns();
  if (activeView === "statements") renderStatement();
  if (activeView === "comparison") renderComparison();
  if (activeView === "departments") renderDepartments();
  if (activeView === "audit") renderAudit();
  globalThis.PortfolioReports?.refresh();
}
function openEditor(id) {
  const run = getRun(state);
  const row = run.rows.find(r=>r.id===id);
  if (!row || run.status !== "draft") return;
  editId=id;
  $("edit-title").textContent = "Edit " + row.name;
  for (const key of COMPONENTS) $(key).value = (row[key] / 100).toFixed(2);
  $("form-error").textContent="";
  $("edit-dialog").showModal();
}
$("period").innerHTML = PERIODS.map(period=>`<option value="${period.id}">${period.label}</option>`).join("");
$("period").addEventListener("change", event => { state = changePeriod(state,event.target.value); save(); render(); });
$("search").addEventListener("input",renderLedger);
$("team-filter").addEventListener("change",renderLedger);
$("statement-employee").addEventListener("change",renderStatement);
$("baseline").addEventListener("change",renderComparison);
$("changed-only").addEventListener("change",renderComparison);
$("event-filter").addEventListener("change",renderAudit);
$("quick-actions").addEventListener("click", event=>{
  const button=event.target.closest("[data-quick]");
  if(!button) return;
  const action=button.dataset.quick;
  if(action==="export") { downloadRegister(); return; }
  if(action==="register") { switchView("overview"); $("search").focus?.(); $("ledger").scrollIntoView?.({block:"center"}); return; }
  if(action==="approval") { switchView("overview"); $("workflow").scrollIntoView?.({block:"center"}); return; }
  if(action==="edit") {
    switchView("overview");
    const run=getRun(state);
    if(run.status==="draft") openEditor(run.rows[0].id);
    else toast("This period is locked. Choose a draft period to edit sample values.");
    return;
  }
  switchView(action);
});
$("ledger").addEventListener("click", event=>{ const button=event.target.closest("[data-edit]"); if (button) openEditor(button.dataset.edit); });
$("workflow").addEventListener("click", event=>{
  const button=event.target.closest("[data-action]");
  if (!button) return;
  try { state=transition(state,button.dataset.action); save(); render(); toast("Run: " + getRun(state).status + ".","success"); }
  catch(error){toast(error.message,"error");}
});
$("history").addEventListener("click",event=>{
  const button=event.target.closest("[data-period]");
  if(button){state=changePeriod(state,button.dataset.period); save(); switchView("overview");}
});
for (const button of document.querySelectorAll("[data-view]")) button.addEventListener("click",()=>switchView(button.dataset.view));
document.querySelector(".brand").addEventListener("click",event=>{event.preventDefault();switchView("overview");});
for (const id of ["cancel","cancel-x"]) $(id).addEventListener("click",()=>$("edit-dialog").close());
$("edit-form").addEventListener("submit",event=>{
  event.preventDefault();
  try {
    const amounts = Object.fromEntries(COMPONENTS.map(key=>[key,parseCents($(key).value)]));
    state=updateEmployee(state,editId,amounts); save(); $("edit-dialog").close(); render(); toast("Sample pay components saved.","success");
  } catch(error) { $("form-error").textContent=error.message; }
});
$("reset").addEventListener("click",()=>{
  if (!window.confirm("Reset all sample payroll records and approval history in this browser?")) return;
  state=initialState(); save(); $("search").value=""; $("team-filter").value="all"; $("event-filter").value="all"; $("changed-only").checked=false; switchView("overview"); toast("Records reset.","success");
});
switchView("overview");
if (!storageAvailable) toast("Temporary workspace session.");

function buildPortfolioReports(){
 const P=globalThis.PortfolioReports;
 return [{id:'pay-periods',title:'Pay-period totals',dated:true,note:'Includes recorded pay periods overlapping the selected dates (inclusive). Full-period totals, not prorated amounts or actual payments. CSV money is integer INR paise; the screen and PDF display INR.',headers:['Period start','Period end','Status','Employees','Gross (INR)','Deductions (INR)','Net pay (INR)'],csvHeaders:['period_start','period_end','status','employee_count','gross_inr_paise','deductions_inr_paise','net_inr_paise'],rows:state.runs.map(run=>{const period=PERIODS.find(p=>p.id===run.period),t=totals(run.rows),status=capitalize(run.status);return {start:period.start,end:period.end,status,cells:[period.start,period.end,status,run.rows.length,P.cash(t.gross,100),P.cash(t.deduction,100),P.cash(t.net,100)]}}),totals:r=>[['Employee-period rows',P.sum(r,3)],['Gross',P.inr(P.sum(r,4),100)],['Deductions',P.inr(P.sum(r,5),100)],['Net pay',P.inr(P.sum(r,6),100)]]}];
}
window.addEventListener?.('load',()=>globalThis.PortfolioReports?.mount(document.getElementById('departments'),'PayLedger',buildPortfolioReports),{once:true});
