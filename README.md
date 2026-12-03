<div align="center">
  <h1>Hardware Launch Checklist</h1>
  <p><strong>Ship the board. Not the surprises.</strong></p>
  <p>94 practical checks across 10 phase gates, from requirements to production release.</p>
  <p>
    <a href="https://github.com/Uid-762/hw-launch-checklist/actions/workflows/ci.yml"><img alt="CI" src="https://github.com/Uid-762/hw-launch-checklist/actions/workflows/ci.yml/badge.svg"></a>
    <img alt="No build step" src="https://img.shields.io/badge/build-none-143d2b">
    <img alt="94 checks" src="https://img.shields.io/badge/checks-94-f4d35e">
    <a href="LICENSE"><img alt="MIT license" src="https://img.shields.io/badge/license-MIT-c94f35"></a>
  </p>
  <p><a href="https://Uid-762.github.io/hw-launch-checklist/">Live demo</a> · <a href="README.zh-CN.md">中文说明</a> · <a href="#quick-start">Quick start</a></p>
</div>

![Hardware Launch Checklist overview](assets/screenshot-overview.png)

## Why this exists

Most hardware teams already know what a good design review looks like. The
problem is that the review lives in a senior engineer's head, a stale spreadsheet,
or a 40-page process document nobody opens.

This is a field manual you can actually use:

- **94 specific checks**, each with a reason and an artifact to collect
- **10 phase gates**, from requirements to production release
- **severity-weighted readiness** so a missing safety review is not hidden by
  a checked box for refdes cleanup
- **local progress**, notes, Markdown export, JSON backup, and a clean print view
- no account, no backend, no telemetry, no build step

It is opinionated, not universal. Use it as a starting point for the review your
team should have had before the last respin.

![Hardware Launch Checklist phase review](assets/screenshot-phase.png)

## Quick start

```bash
python -m http.server 8080
```

Open <http://localhost:8080>. You can also open `index.html` directly for a
quick look; a local server gives more reliable storage and clipboard behavior.

## Use it in a design review

1. Set the **project name and revision** in the left rail.
2. Click **Review open criticals** to see the release blockers first.
3. Work phase by phase. For every check, attach a note or evidence link.
4. Use **N/A** only when the check genuinely does not apply.
5. Export the Markdown report into the release notes or PR.
6. Print the report for the design-review meeting.

Progress is stored in `localStorage` under `hw-launch-checklist:v1`. It stays in
your browser until you reset it or clear site data.

## The ten gates

| # | Phase | Checks | What it protects |
|---|---|---:|---|
| 01 | Requirements & architecture | 9 | Scope, environment, power, regulatory class |
| 02 | Schematic | 10 | Power, reset, protection, debug, ERC |
| 03 | PCB layout | 11 | Stackup, return paths, power, ESD, safety, fab |
| 04 | Power & thermal | 9 | Inrush, rails, battery, thermal, backfeed |
| 05 | Signal integrity & EMC | 9 | Constraints, crosstalk, shielding, pre-scan |
| 06 | Firmware & bring-up | 9 | Recovery, safe state, update path, brownout |
| 07 | Bring-up & validation | 10 | First power, measurements, environment, EMC |
| 08 | DFM / DFT & assembly | 9 | Vendor DFM, fixtures, FAI, rework, traceability |
| 09 | Compliance & certification | 9 | Markets, EMC/radio, safety, battery, labels |
| 10 | Production release | 9 | Package, ECO, supply, firmware, support |

## How scoring works

Checks are weighted by severity:

| Severity | Weight | Meaning |
|---|---:|---|
| Critical | 3 | A release blocker until closed or explicitly accepted |
| Major | 2 | Should be closed or risk-accepted before production |
| Minor | 1 | Hygiene and documentation quality |

**N/A** items are excluded from the score. A phase is considered **clear** when
it has no open critical checks. The overall verdict is deliberately conservative:
any open critical check keeps the card at **NOT READY**, regardless of the
percentage.

The score is a review aid, not a certification. A 100% checklist is not a
substitute for a competent engineer, a test lab, or the applicable standard.

## What the export includes

The Markdown report contains:

- readiness score and severity-weighted summary
- phase-by-phase progress
- every open critical gap with its evidence requirement
- the full checklist with `[x]`, `[ ]`, and `[-]` states
- your notes and evidence links

The JSON backup is designed for automation and re-import.

## Customize it

All content lives in [`data/checks.js`](data/checks.js):

```js
{
  id: "pcb-07",
  phase: "layout",
  severity: "critical",
  title: "Make ESD and transient paths short and direct",
  why: "A long thin trace to a TVS adds inductance...",
  evidence: "Connector-to-TVS-to-ground review, via count...",
  tags: ["esd", "emc"]
}
```

Keep the schema honest:

- **why** explains the failure mode, not just the rule.
- **evidence** names an artifact a reviewer can inspect.
- **severity** should mean something. If everything is critical, nothing is.

Run the tests after editing:

```bash
npm test
```

The test suite checks schema completeness, unique IDs, phase sizes, and that
the severity distribution stays useful.

## Deploy

This is a static site. Enable GitHub Pages with **GitHub Actions** as the source;
the included workflow deploys the repository root.

## Privacy

- Runs entirely in your browser.
- No account, no backend, no analytics, no network calls.
- Project names and notes never leave the machine unless you export them.

## Contributing

The most useful contribution is a check that prevents a real, expensive failure,
with a concrete artifact and a sensible severity. See [CONTRIBUTING.md](CONTRIBUTING.md).

## License

MIT. See [LICENSE](LICENSE).

