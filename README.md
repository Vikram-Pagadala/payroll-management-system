# PayLedger · Payroll Management System

![PayLedger logo](logo.svg)

A responsive, dependency-free, open-source learning demo for fictional payroll workflows. Explore a compensation register, sample pay calculations and a review/approval state machine. **Not payroll software**: no real people, salary records, tax rules, legal advice, payments, authentication or server-side storage.

[Open the demo](https://vikram-pagadala.github.io/payroll-management-system/) · [Discussions](https://github.com/Vikram-Pagadala/payroll-management-system/discussions) · [Report a bug](https://github.com/Vikram-Pagadala/payroll-management-system/issues)

## Ten implemented workflows

| Workflow | What actually works |
| --- | --- |
| Pay register | Search fixed synthetic records and filter by department. |
| Employee directory | View fictional names, demo IDs, roles, grade and cost-center codes. |
| Edit draft values | Adjust base, allowance and bonus in integer cents with validation. |
| Review and approve | Review, reopen and simulate approval; approved runs lock in this UI. |
| Pay periods | Select three independent sample periods; inspect their local history and balances. |
| Sample statements | Inspect per-employee gross, each illustrative deduction and net in the selected period. Not genuine pay records. |
| Period comparison | Compare two different sample periods, showing signed exact-cent gross, deduction and net changes; filter changed rows. |
| Department reports | Review headcount and gross/deduction/net totals aggregated from individual rows. |
| Demo event log | Filter local event history by setup, edit, review, approval and reopening. Sequence numbers are per period, not secure audit timestamps. |
| Export register | Download the selected period's synthetic CSV with explicit integer-cent column names; no server or payments. |

Secondary controls include the calculation guide, selected-period breakdown and totals, local browser persistence and reset. All values are fictional, and no site or runtime dependencies or third-party scripts are needed. The three sample months have different bonus fixtures so variance reporting can be explored immediately.

## Run locally

Requires Node.js 20+ for tests and Python 3 for the static server.

```sh
npm test
npm start
```

Open http://localhost:8000. Use a static server instead of opening the file directly because the app uses JavaScript modules. No package installation is needed.

## Try the demo

1. Choose December 2026, a draft period, and edit a fictional pay component.
2. Check the gross, sample deductions and net totals.
3. Mark the run reviewed, then return it to draft or approve the example.
4. Open Pay periods, switch periods, and inspect the local event history.
5. Explore sample statements, period comparisons, department reports and the filtered event log.
6. Export the selected fictional register as a CSV in integer cents.
7. Reload to see local persistence or reset demo data.

### Integer-cent model

All components are nonnegative integers, bounded at 100,000,000 cents per component. Gross = base + allowance + bonus. The illustrative deduction is 7.25% (725 basis points) of gross rounded half-up to the nearest cent, plus a fixed 1,250 cents capped by remaining gross. Net = gross − deductions. The sample percentages and amounts are arbitrary, not tax rates or jurisdictional rules. Totals are summed from rounded employee results.

## Architecture

```text
index.html + styles.css
          |
        app.js ── browser localStorage (demo only)
          |
        model.js ── integer-cent functions and immutable state transitions
          |
        tests.test.js ── Node test runner
```

Tests cover the numerical model, corrupt storage, record isolation, state transitions, department and variance reconciliation, statement details, CSV contents, event categories, static entry references and entry-module event wiring using a simulated DOM. Layout and focus behavior still need a real browser check. No production security, legal compliance, payroll accuracy or payment behavior is claimed. Browser storage is not an authoritative audit record and may be modified or cleared; shared devices can see it. Never enter actual employee information.

## Contribute

Ideas, feedback and feature discussions are welcome through [GitHub Discussions](https://github.com/Vikram-Pagadala/payroll-management-system/discussions). Please report reproducible bugs via [Issues](https://github.com/Vikram-Pagadala/payroll-management-system/issues). Proposed (not implemented) enhancements include automated real-browser tests, richer accessibility evaluation and additional fictional fixture scenarios. Read [CONTRIBUTING.md](CONTRIBUTING.md).

MIT © 2026 Vikram Pagadala
