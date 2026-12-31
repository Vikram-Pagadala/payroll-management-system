/** Integer-paise arithmetic for sample payroll examples. Not tax software. */
export const STORAGE_KEY = "payroll-studio.demo.v1";
export const MAX_CENTS = 100_000_000;
export const PERIODS = Object.freeze([
  { id: "2026-11", label: "November 2026", start: "2026-11-01", end: "2026-11-30" },
  { id: "2026-12", label: "December 2026", start: "2026-12-01", end: "2026-12-31" },
  { id: "2027-01", label: "January 2027", start: "2027-01-01", end: "2027-01-31" },
]);
const employees = [
  { id: "DEMO-101", name: "Avery Example", initials: "AE", team: "Engineering", role: "Data engineer", grade: "Demo level 2", costCenter: "SYN-ENG", base: 480000, allowance: 35000, bonus: 12000 },
  { id: "DEMO-102", name: "Morgan Sample", initials: "MS", team: "Operations", role: "Operations analyst", grade: "Demo level 1", costCenter: "SYN-OPS", base: 375000, allowance: 25000, bonus: 8000 },
  { id: "DEMO-103", name: "Casey Demo", initials: "CD", team: "Engineering", role: "Platform engineer", grade: "Demo level 3", costCenter: "SYN-ENG", base: 520000, allowance: 40000, bonus: 15000 },
  { id: "DEMO-104", name: "Riley Fiction", initials: "RF", team: "Finance", role: "Reporting analyst", grade: "Demo level 2", costCenter: "SYN-FIN", base: 410000, allowance: 30000, bonus: 0 },
  { id: "DEMO-105", name: "Jordan Placeholder", initials: "JP", team: "Operations", role: "Support lead", grade: "Demo level 2", costCenter: "SYN-OPS", base: 395000, allowance: 20000, bonus: 6000 },
  { id: "DEMO-106", name: "Taylor Mock", initials: "TM", team: "Finance", role: "Data analyst", grade: "Demo level 2", costCenter: "SYN-FIN", base: 425000, allowance: 32000, bonus: 10000 },
];
export const DEMO_RATE_BPS = 725; // Arbitrary sample deduction rate of 7.25%.
export const DEMO_FIXED_CENTS = 1250;
export const COMPONENTS = ["base", "allowance", "bonus"];
export function parseCents(text) {
  if (typeof text !== "string" || !/^\d{1,7}(\.\d{1,2})?$/.test(text.trim())) throw new Error("Enter a non-negative number with at most two decimal places.");
  const [whole, fraction = ""] = text.trim().split(".");
  const cents = Number(whole) * 100 + Number(fraction.padEnd(2, "0"));
  if (!Number.isSafeInteger(cents) || cents > MAX_CENTS) throw new Error("Maximum demo amount is ₹10,00,000.00.");
  return cents;
}
export function validateAmounts(row) {
  for (const key of COMPONENTS) {
    if (!Number.isSafeInteger(row[key]) || row[key] < 0 || row[key] > MAX_CENTS) throw new Error("Pay components must be valid, non-negative integer paise.");
  }
}
export function calculate(row) {
  validateAmounts(row);
  const gross = row.base + row.allowance + row.bonus;
  const percentage = Math.floor((gross * DEMO_RATE_BPS + 5000) / 10000);
  const fixed = Math.min(DEMO_FIXED_CENTS, gross - percentage);
  const deduction = percentage + fixed;
  return { gross, percentage, fixed, deduction, net: gross - deduction };
}
export function totals(rows) {
  return rows.reduce((sum, row) => {
    const pay = calculate(row);
    for (const key of Object.keys(sum)) sum[key] += pay[key];
    return sum;
  }, { gross: 0, percentage: 0, fixed: 0, deduction: 0, net: 0 });
}
export function initialState() {
  return { version: 1, selected: "2026-12", runs: PERIODS.map(period => ({
    period: period.id, status: period.id === "2026-11" ? "approved" : "draft",
    rows: employees.map(e => ({ ...e, bonus: period.id === "2027-01" ? 0 : period.id === "2026-11" ? Math.floor(e.bonus / 2) : e.bonus })),
    history: period.id === "2026-11" ? ["Demo period created", "Sample review completed", "Demo approval recorded"] : ["Demo period created"]
  })) };
}
export function loadState(raw) {
  const seed = initialState();
  if (!raw) return seed;
  try {
    const value = JSON.parse(raw);
    if (value.version !== 1 || !PERIODS.some(p => p.id === value.selected) || !Array.isArray(value.runs) || value.runs.length !== PERIODS.length) throw new Error();
    const runs = seed.runs.map(defaultRun => {
      const candidate = value.runs.find(r => r.period === defaultRun.period);
      if (!candidate || !["draft","reviewed","approved"].includes(candidate.status) || !Array.isArray(candidate.rows) || candidate.rows.length !== defaultRun.rows.length || !Array.isArray(candidate.history) || candidate.history.some(s => typeof s !== "string" || s.length > 120) || candidate.history.length > 200) throw new Error();
      const rows = defaultRun.rows.map(employee => {
        const row = candidate.rows.find(r => r.id === employee.id);
        validateAmounts(row);
        return { ...employee, ...Object.fromEntries(COMPONENTS.map(key => [key,row[key]])) };
      });
      return { period: defaultRun.period, status: candidate.status, rows, history: candidate.history.slice() };
    });
    return { version: 1, selected: value.selected, runs };
  } catch { return seed; }
}
export function getRun(state) {
  return state.runs.find(run => run.period === state.selected);
}
export function changePeriod(state, period) {
  if (!PERIODS.some(p => p.id === period)) throw new Error("Unknown demo period.");
  return { ...state, selected: period };
}
function replaceRun(state, next) {
  return { ...state, runs: state.runs.map(run => run.period === next.period ? next : run) };
}
export function updateEmployee(state, employeeId, amounts) {
  const run = getRun(state);
  if (run.status !== "draft") throw new Error("Only draft runs can be edited.");
  if (!run.rows.some(row => row.id === employeeId)) throw new Error("Unknown demo employee.");
  validateAmounts(amounts);
  const rows = run.rows.map(row => row.id === employeeId ? { ...row, ...Object.fromEntries(COMPONENTS.map(key => [key, amounts[key]])) } : row);
  return replaceRun(state, { ...run, rows, history: [...run.history.slice(-199), "Updated pay components for " + employeeId] });
}
export function transition(state, action) {
  const run = getRun(state);
  const next = ({ draft: { review:"reviewed" }, reviewed: { approve:"approved", reopen:"draft" }, approved: {} })[run.status][action];
  if (!next) throw new Error("This action is not available for the current status.");
  totals(run.rows); // Throws on invalid amounts.
  const event = ({ review: "Demo review completed", approve: "Demo approval recorded (no payment)", reopen: "Reopened for editing" })[action];
  return replaceRun(state, { ...run, status: next, history: [...run.history.slice(-199), event] });
}
export function money(cents) {
  return new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" }).format(cents / 100);
}

/** Department aggregation preserves rounded employee-level deductions. */
export function departmentTotals(run) {
  const groups = new Map();
  for (const row of run.rows) {
    if (!groups.has(row.team)) groups.set(row.team, []);
    groups.get(row.team).push(row);
  }
  return [...groups].sort(([a],[b])=>a.localeCompare(b)).map(([team,rows])=>({team,employees:rows.length,...totals(rows)}));
}
export function compareRuns(current, baseline) {
  const previous = new Map(baseline.rows.map(row=>[row.id,row]));
  const records = current.rows.map(row=>{
    const prior=previous.get(row.id);
    if(!prior) throw new Error("Missing comparison employee.");
    const now=calculate(row), then=calculate(prior);
    return {id:row.id,name:row.name,team:row.team,baseline:then,current:now,delta:{gross:now.gross-then.gross,deduction:now.deduction-then.deduction,net:now.net-then.net}};
  });
  const delta=records.reduce((total,row)=>({gross:total.gross+row.delta.gross,deduction:total.deduction+row.delta.deduction,net:total.net+row.delta.net}),{gross:0,deduction:0,net:0});
  return {records,delta};
}
export function demoStatement(run,employeeId) {
  const row=run.rows.find(employee=>employee.id===employeeId);
  if(!row) throw new Error("Unknown demo employee.");
  return {period:run.period,status:run.status,employee:{...row},...calculate(row)};
}
/** CSV contains synthetic identifiers and integer paise; legacy field names remain available. */
export function exportRegister(run,{inrHeaders=false}={}) {
  const escape=value=>'"'+String(value).replaceAll('"','""')+'"';
  const headers=["period","status","demo_employee_id","sample_name","team","base_cents","allowance_cents","bonus_cents","gross_cents","sample_percentage_cents","sample_fixed_cents","deduction_cents","net_cents"];
  const rows=run.rows.map(row=>{
    const p=calculate(row);
    return [run.period,run.status,row.id,row.name,row.team,row.base,row.allowance,row.bonus,p.gross,p.percentage,p.fixed,p.deduction,p.net].map(escape).join(",");
  });
  return [(inrHeaders?headers.map(h=>h.replace(/_cents$/,"_inr_paise")):headers).join(","),...rows].join("\r\n")+"\r\n";
}
export function eventCategory(event) {
  if(event.startsWith("Updated pay")) return "edit";
  if(event.includes("review")) return "review";
  if(event.includes("approval")) return "approval";
  if(event.includes("Reopened")) return "reopen";
  return "setup";
}
export function runEvents(state,category="all") {
  return state.runs.flatMap(run=>run.history.map((text,index)=>({period:run.period,sequence:index+1,category:eventCategory(text),text}))).filter(event=>category==="all"||category===event.category);
}
