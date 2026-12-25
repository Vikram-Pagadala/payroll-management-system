import { STORAGE_KEY, PERIODS, COMPONENTS, initialState, loadState, getRun, changePeriod, updateEmployee, transition, calculate, totals, money, parseCents } from "./model.js";

const $ = id => document.getElementById(id);
const escape = value => String(value).replace(/[&<>"']/g, char => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" })[char]);
let state;
let storageAvailable = true;
try { state = loadState(localStorage.getItem(STORAGE_KEY)); }
catch { state = initialState(); storageAvailable = false; }
let activeView = "overview";
let editId;
let toastTimer;
const labels = { overview:"Overview", employees:"Demo employees", runs:"Pay periods", guide:"Calculation guide" };
const capitalize = text => text[0].toUpperCase() + text.slice(1);
const statusBadge = status => `<span class="status ${status}">${capitalize(status)}</span>`;
const employeeCell = row => `<div class="emp-cell"><span class="avatar" aria-hidden="true">${escape(row.initials)}</span><div><strong>${escape(row.name)}</strong><small>${escape(row.id)} · ${escape(row.team)}</small></div></div>`;

function save() {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); storageAvailable = true; }
  catch { storageAvailable = false; }
}
function toast(message) {
  const el = $("toast");
  el.textContent = message + (storageAvailable ? "" : " Browser storage unavailable; changes may not persist.");
  el.hidden = false;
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
  const rows = run.rows.filter(row => [row.name,row.team,row.id,row.role].some(value => value.toLowerCase().includes(query)));
  $("ledger").innerHTML = `<table><thead><tr><th scope="col">Employee</th><th scope="col" class="num">Base</th><th scope="col" class="num">Allowance</th><th scope="col" class="num">Bonus</th><th scope="col" class="num">Gross</th><th scope="col" class="num">Demo deductions</th><th scope="col" class="num">Net pay</th><th scope="col">Action</th></tr></thead><tbody>${rows.map(row => {
    const pay = calculate(row);
    return `<tr><td>${employeeCell(row)}</td><td class="num">${money(row.base)}</td><td class="num">${money(row.allowance)}</td><td class="num">${money(row.bonus)}</td><td class="num">${money(pay.gross)}</td><td class="num" title="Sample percentage: ${money(pay.percentage)}; sample fixed: ${money(pay.fixed)}">${money(pay.deduction)}</td><td class="num net">${money(pay.net)}</td><td>${run.status === "draft" ? `<button class="small-btn" data-edit="${row.id}" aria-label="Edit ${escape(row.name)}">Edit</button>` : "Locked"}</td></tr>`;
  }).join("") || '<tr><td colspan="8">No matching demo employees.</td></tr>'}</tbody></table>`;
}
function renderOverview() {
  const run = getRun(state);
  const summary = totals(run.rows);
  $("period").value = state.selected;
  const metrics = [
    { title:"Gross payroll", icon:"↗", value:money(summary.gross), note:"Total demo earnings" },
    { title:"Sample deductions", icon:"−", value:money(summary.deduction), note:"Arbitrary percentage + fixed" },
    { title:"Net pay", icon:"✓", value:money(summary.net), note:"Illustrative total only", primary:true },
    { title:"Employees", icon:"♙", value:run.rows.length, note:"Fictional employee records" }
  ];
  $("metrics").innerHTML = metrics.map(metric => `<article class="metric ${metric.primary ? "primary-metric" : ""}"><div class="metric-label">${metric.title}<span class="metric-icon" aria-hidden="true">${metric.icon}</span></div><strong>${metric.value}</strong><small>${metric.note}</small></article>`).join("");
  const components = COMPONENTS.map((key,index) => ({ title:capitalize(key), value:run.rows.reduce((sum,row)=>sum + row[key],0), index }));
  $("breakdown").innerHTML = `<div class="bar" role="img" aria-label="${components.map(c=>c.title + " " + money(c.value)).join(", ")}">${components.map(c=>`<span class="legend-color-${c.index}" style="width:${summary.gross ? c.value / summary.gross * 100 : 0}%"></span>`).join("")}</div>${components.map(c=>`<div class="legend-row"><span><span class="legend-dot legend-color-${c.index}"></span>${c.title}</span><strong>${money(c.value)}</strong></div>`).join("")}`;
  $("run-badge").innerHTML = statusBadge(run.status);
  const statuses = ["draft","reviewed","approved"];
  const index = statuses.indexOf(run.status);
  const workflowCopy = {
    draft:"Validate the sample register before marking it reviewed. Review is only a local demonstration.",
    reviewed:"Demo review complete. Approve the example run, or return it to draft to edit amounts.",
    approved:"Approval recorded in this browser only. No real payroll, tax filing or payment was performed."
  };
  const buttons = run.status === "draft" ? [["review","Mark as reviewed","primary"]] : run.status === "reviewed" ? [["approve","Approve demo run","primary"],["reopen","Return to draft","secondary"]] : [];
  $("workflow").innerHTML = `<div class="steps">${statuses.map((status,i)=>`<div class="step ${i < index || i === 2 && index === 2 ? "done" : i===index ? "active" : ""}">${i < index || i===2&&index===2 ? "✓" : i+1} &nbsp;${capitalize(status)}</div>`).join("")}</div><p class="workflow-copy">${workflowCopy[run.status]}</p><div class="actions">${buttons.map(([action,label,kind])=>`<button class="${kind}" data-action="${action}">${label}</button>`).join("")}</div>`;
  renderLedger();
}
function renderDirectory() {
  $("directory").innerHTML = getRun(state).rows.map(row => `<article class="panel"><span class="avatar" aria-hidden="true">${escape(row.initials)}</span><h2>${escape(row.name)}</h2><p>${escape(row.id)} · ${escape(row.role)}</p><span class="subtle-badge">${escape(row.team)}</span></article>`).join("");
}
function renderRuns() {
  $("history").innerHTML = `<table><thead><tr><th scope="col">Demo period</th><th scope="col">Status</th><th scope="col" class="num">Gross</th><th scope="col" class="num">Deductions</th><th scope="col" class="num">Net</th><th scope="col">Action</th></tr></thead><tbody>${state.runs.map(run => {
    const period = PERIODS.find(p=>p.id===run.period);
    const sum = totals(run.rows);
    return `<tr><td><strong>${period.label}</strong><br><small>${period.start} to ${period.end}</small></td><td>${statusBadge(run.status)}</td><td class="num">${money(sum.gross)}</td><td class="num">${money(sum.deduction)}</td><td class="num net">${money(sum.net)}</td><td><button class="small-btn" data-period="${run.period}">Open period</button></td></tr>`;
  }).join("")}</tbody></table>`;
  const run = getRun(state);
  $("events").innerHTML = `<h2>${PERIODS.find(p=>p.id===run.period).label}: sample run history</h2><ol>${run.history.map(event=>`<li>${escape(event)}</li>`).join("")}</ol>`;
}
function render() {
  if (activeView === "overview") renderOverview();
  if (activeView === "employees") renderDirectory();
  if (activeView === "runs") renderRuns();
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
$("ledger").addEventListener("click", event=>{ const button=event.target.closest("[data-edit]"); if (button) openEditor(button.dataset.edit); });
$("workflow").addEventListener("click", event=>{
  const button=event.target.closest("[data-action]");
  if (!button) return;
  try { state=transition(state,button.dataset.action); save(); render(); toast("Demo run: " + getRun(state).status + "."); }
  catch(error){toast(error.message);}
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
    state=updateEmployee(state,editId,amounts); save(); $("edit-dialog").close(); render(); toast("Demo pay components saved.");
  } catch(error) { $("form-error").textContent=error.message; }
});
$("reset").addEventListener("click",()=>{
  if (!window.confirm("Reset all fictional payroll records and approval history in this browser?")) return;
  state=initialState(); save(); $("search").value=""; switchView("overview"); toast("Demo data reset.");
});
switchView("overview");
if (!storageAvailable) toast("Temporary demo session.");
