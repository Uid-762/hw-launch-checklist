const test = require("node:test");
const assert = require("node:assert/strict");

const data = require("../data/checks.js");

test("has ten phases and a substantial checklist", () => {
  assert.equal(data.phases.length, 10);
  assert.ok(data.checks.length >= 90, "expected at least 90 checks");
  assert.equal(data.version, "0.1.0");
});

test("phase ids and check ids are unique", () => {
  const phaseIds = data.phases.map((phase) => phase.id);
  const checkIds = data.checks.map((check) => check.id);
  assert.equal(new Set(phaseIds).size, phaseIds.length);
  assert.equal(new Set(checkIds).size, checkIds.length);
  assert.equal(new Set(data.checks.map((check) => check.title)).size, data.checks.length);
});

test("every check has a valid phase and complete content", () => {
  const phaseIds = new Set(data.phases.map((phase) => phase.id));
  const severities = new Set(["critical", "major", "minor"]);
  for (const check of data.checks) {
    assert.ok(phaseIds.has(check.phase), `${check.id} has an invalid phase`);
    assert.ok(severities.has(check.severity), `${check.id} has an invalid severity`);
    assert.ok(check.title.length >= 12, `${check.id} title is too short`);
    assert.ok(check.why.length >= 40, `${check.id} why is too short`);
    assert.ok(check.evidence.length >= 30, `${check.id} evidence is too short`);
    assert.ok(Array.isArray(check.tags) && check.tags.length > 0, `${check.id} needs tags`);
  }
});

test("each phase is review-sized and has a critical gate", () => {
  for (const phase of data.phases) {
    for (const key of ["number", "title", "short", "description"]) {
      assert.ok(phase[key], `${phase.id} is missing ${key}`);
    }
    const phaseChecks = data.checks.filter((check) => check.phase === phase.id);
    assert.ok(phaseChecks.length >= 8 && phaseChecks.length <= 12, `${phase.id} has ${phaseChecks.length} checks`);
    assert.ok(phaseChecks.some((check) => check.severity === "critical"), `${phase.id} has no critical check`);
    assert.ok(phaseChecks.some((check) => check.severity === "major"), `${phase.id} has no major check`);
  }
});

test("severity distribution is useful rather than everything-critical", () => {
  const counts = { critical: 0, major: 0, minor: 0 };
  for (const check of data.checks) counts[check.severity] += 1;
  assert.ok(counts.critical >= 20, "need enough critical checks to be meaningful");
  assert.ok(counts.critical <= 35, "too many critical checks makes the gate meaningless");
  assert.ok(counts.major > counts.critical, "major should be the largest bucket");
  assert.ok(counts.minor > 0, "minor checks should exist");
  assert.equal(counts.critical + counts.major + counts.minor, data.checks.length);
});

test("phase descriptions explain the review intent", () => {
  for (const phase of data.phases) {
    assert.ok(phase.description.length >= 50, `${phase.id} description is too short`);
  }
});

