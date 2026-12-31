# PayLedger · Payroll Management System

![PayLedger logo](logo.svg)

A responsive, dependency-free, open-source learning demo for sample payroll workflows. Explore a compensation register, sample pay calculations and a review/approval state machine. **Not payroll software**: no real people, salary records, tax rules, legal advice, payments, authentication or server-side storage.

[Open the demo](https://vikram-pagadala.github.io/payroll-management-system/) · [Discussions](https://github.com/Vikram-Pagadala/payroll-management-system/discussions) · [Report a bug](https://github.com/Vikram-Pagadala/payroll-management-system/issues)

## Ten implemented workflows

| Workflow | What actually works |
| --- | --- |
| Pay register | Search fixed synthetic records and filter by department. |
| Employee directory | View sample names, demo IDs, roles, grade and cost-center codes. |
| Edit draft values | Adjust base, allowance and bonus in integer paise with validation. |
| Review and approve | Review, reopen and simulate approval; approved runs lock in this UI. |
| Pay periods | Select three independent sample periods; inspect their local history and balances. |
| Sample statements | Inspect per-employee gross, each illustrative deduction and net in the selected period. Not genuine pay records. |
| Period comparison | Compare two different sample periods, showing signed exact-paise gross, deduction and net changes; filter changed rows. |
| Department reports | Review headcount and gross/deduction/net totals aggregated from individual rows. |
| Activity log | Filter local event history by setup, edit, review, approval and reopening. Sequence numbers are per period, not secure audit timestamps. |
| Export register | Download the selected period's synthetic CSV with explicit integer-paise column names; no server or payments. |

Secondary controls include the calculation guide, selected-period breakdown and totals, local browser persistence and reset. All values are illustrative samples, and no site or runtime dependencies or third-party scripts are needed. The three sample months have different bonus fixtures so variance reporting can be explored immediately.

## Run locally

Requires Node.js 20+ for tests and Python 3 for the static server.

```sh
npm test
npm start
```

Open http://localhost:8000. Use a static server instead of opening the file directly because the app uses JavaScript modules. No package installation is needed.

## Try the demo

1. Choose December 2026, a draft period, and edit a sample pay component.
2. Check the gross, sample deductions and net totals.
3. Mark the run reviewed, then return it to draft or approve the example.
4. Open Pay periods, switch periods, and inspect the local event history.
5. Explore sample statements, period comparisons, department reports and the filtered event log.
6. Export the selected sample register as a CSV in integer paise.
7. Reload to see local persistence or reset demo data.

### Integer-paise model

All displayed amounts are INR (₹), without FX conversion. Legacy internal names and the default programmatic CSV API are retained for compatibility; the in-app export uses `_inr_paise` headers. All components are nonnegative integers, bounded at 100,000,000 paise per component. Gross = base + allowance + bonus. The illustrative deduction is 7.25% (725 basis points) of gross rounded half-up to the nearest paise, plus a fixed 1,250 paise capped by remaining gross. Net = gross − deductions. The sample percentages and amounts are arbitrary, not tax rates or jurisdictional rules. Totals are summed from rounded employee results.

## Architecture

```text
index.html + styles.css
          |
        app.js ── browser localStorage (demo only)
          |
        model.js ── integer-paise functions and immutable state transitions
          |
        tests.test.js ── Node test runner
```

Tests cover the numerical model, corrupt storage, record isolation, state transitions, department and variance reconciliation, statement details, CSV contents, event categories, static entry references and entry-module event wiring using a simulated DOM. Layout and focus behavior still need a real browser check. No production security, legal compliance, payroll accuracy or payment behavior is claimed. Browser storage is not an authoritative audit record and may be modified or cleared; shared devices can see it. Never enter actual employee information.

## Contribute

Ideas, feedback and feature discussions are welcome through [GitHub Discussions](https://github.com/Vikram-Pagadala/payroll-management-system/discussions). Please report reproducible bugs via [Issues](https://github.com/Vikram-Pagadala/payroll-management-system/issues). Proposed (not implemented) enhancements include automated real-browser tests, richer accessibility evaluation and additional sample fixture scenarios. Read [CONTRIBUTING.md](CONTRIBUTING.md).

MIT © 2026 Vikram Pagadala


## First-visit walkthrough and feature guide

The first visit opens an interactive step-by-step guide. Choose Next or Back, skip/close at any time, or open the feature described in the current step. The **Explore guide** button lets you reopen it. Completion stays in your browser; clearing browser storage may show it again. The guide does not edit or submit records.

### Welcome to PayLedger
Explore sample compensation and approval workflows using sample amounts only. This browser-local educational project has no actual payroll, payments, employment or tax calculations.

### Choose a pay period
Select November 2026 (approved), December 2026 (draft) or January 2027 (draft) to inspect sample gross pay, arbitrary deductions and net pay.

### Edit the draft register
On Overview choose a draft run, search or filter the compensation register by department, then open Edit on a row to change sample base, allowance and bonus.

### Review and approve sample values
Use Overview Run status to mark a draft reviewed, approve the reviewed run and reopen it when permitted. No actual payroll is sent.

### Inspect statements and comparisons
Select an employee to view a sample statement. Period comparison shows exact-paise variance against a chosen reference run; department reports aggregate by team.

### Reports, log and calculations
Explore Department reports, Activity log and Calculation guide. Export register on Overview downloads selected sample paise; Reset restores sample periods and event history.


## Welcome and live visual insights

The original local SVG hero illustration represents the PayLedger workflow category. Live visual insights derive from current sample app state instead of promotional or fabricated metrics. Share ideas and feedback through [GitHub Discussions](https://github.com/Vikram-Pagadala/payroll-management-system/discussions); report reproducible bugs in GitHub Issues.


## Workspace access and scheduling

Open the site and sign in with the public credentials shown on its entrance screen: `admin@payledger.com` / `Admin#9999`. On the entrance screen, select **Fill account details** in the Shared sample account card, then select **Open sample workspace →**. You can also type the shown credentials yourself. This is a browser-local sample-access flow, not genuine authentication or authorization; all source and sample data are public. Do not reuse this password or enter personal, confidential or production records.

Use the appointment panel to choose a service, location, date and free half-hour slot, then schedule or cancel it. Appointment changes stay in this browser. The selectable map is illustrative, with no real addresses or external service requests. Dashboard values remain derived from sample data, not invented operational figures.

## Communication drafts / WhatsApp

Choose **WhatsApp drafts** near the top of the local workspace. The page suggests a generic message purpose based on the current workflow. Select a template, review, then choose **Open WhatsApp** to open the unedited template in WhatsApp and select a recipient yourself. Edit and copy a draft locally; edited drafts never enter the WhatsApp URL. No recipient is preset. Messages are not sent automatically, no API or webhook is used, and no record is accessed by the draft feature. Never enter personal, medical, employee, student, financial, account, or other sensitive information. The chosen fixed template is handed to WhatsApp only on your explicit click.

## Staff, shifts, leave and salary planning

Open Staff & shifts from navigation or Employees. Choose a synthetic employee and period; configure a sample hourly rate, team or active status, add generated sample employees, log non-overlapping same-day shift timings, request and approve/decline leave, and inspect an illustrative payroll preview. Approved paid leave adds eight hours per day, approved unpaid and pending leave add zero; hourly base is rounded half-up to paise. The existing arbitrary PayLedger deduction formula is reused. Planning data is local and intentionally separate from historic payroll runs; new staff are not automatically inserted into immutable sample registers. No real pay, personal data, tax compliance, authentication or payments. The workforce-specific reset does not alter payroll history.


## Interaction and accessibility

Short press feedback, disclosure transitions and success/error feedback use one motion language in light and dark mode. Successful record changes use a small check reveal; informational and failed actions remain distinct. Reduced-motion preferences disable these effects. Native scrolling and keyboard workflows are preserved. No new library or backend is required.


## Reports & exports
Open Department reports and find **Reports & exports**. Choose Report type, Status, and From/To dates where the records contain dates; date-less reports display an explanation instead. **Reset filters** restores all matching rows, **Export filtered CSV** downloads only the displayed report rows (spreadsheet-safe text, explicit currency units where applicable), and **Print / Save as PDF** opens the browser print dialog for the selected report, not the workspace. Reports read current browser-local sample data without changing records.
