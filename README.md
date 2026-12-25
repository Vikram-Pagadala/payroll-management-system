# Payroll Studio · Payroll Management System

A responsive, dependency-free, open-source learning demo for fictional payroll workflows. Explore a compensation register, sample pay calculations and a review/approval state machine. **Not payroll software**: no real people, salary records, tax rules, legal advice, payments, authentication or server-side storage.

[Open the demo](https://vikram-pagadala.github.io/payroll-management-system/) · [Discussions](https://github.com/Vikram-Pagadala/payroll-management-system/discussions) · [Report a bug](https://github.com/Vikram-Pagadala/payroll-management-system/issues)

## Features

- Three independent fictional pay periods (November and December 2026, January 2027); six fixed fictional employees.
- Gross pay, arbitrary example deductions and net pay calculated in integer cents; component breakdown and filterable register.
- Edit fictional sample amounts while a run is in draft; review, reopen, or approve demo runs. Approved runs are locked in this interface.
- Local browser persistence for demo edits, status and event history; reset to the deterministic sample data.
- Keyboard-accessible navigation, form labels, responsive layout and no external scripts or runtime dependencies.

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
5. Reload to see local persistence or reset demo data.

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

Tests cover the numerical model, corrupt storage, record isolation, state transitions, static entry references and entry-module event wiring using a simulated DOM. Layout and focus behavior still need a real browser check. No production security, legal compliance, payroll accuracy or payment behavior is claimed. Browser storage is not an authoritative audit record and may be modified or cleared; shared devices can see it. Never enter actual employee information.

## Contribute

Ideas, feedback and feature discussions are welcome through [GitHub Discussions](https://github.com/Vikram-Pagadala/payroll-management-system/discussions). Please report reproducible bugs via [Issues](https://github.com/Vikram-Pagadala/payroll-management-system/issues). Potential future improvements include clearer calculation examples, accessibility evaluation, additional synthetic fixtures or automated browser tests. Read [CONTRIBUTING.md](CONTRIBUTING.md).

MIT © 2026 Vikram Pagadala
