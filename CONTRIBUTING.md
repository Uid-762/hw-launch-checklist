# Contributing

The best contribution is a check that prevents a real, expensive failure.

## A good check has

- a specific failure mode in **why**, not a generic instruction
- an inspectable artifact in **evidence**
- a severity that matches the cost of missing it
- tags that make it searchable
- no vendor-specific claim without a source

## Before opening a PR

```bash
npm test
```

Add or update a test if you change the schema, phase sizes, or severity balance.
Open a screenshot if the UI changes. Keep the project dependency-free.

## Accuracy

This checklist is generic by design. If you add a regulatory or safety claim,
name the standard or test method and add a review note. When in doubt, describe
the artifact to collect rather than asserting compliance.

