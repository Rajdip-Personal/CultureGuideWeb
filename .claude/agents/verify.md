---
name: verify
description: Post-change verification — runs tests, checks type safety, validates scoring integrity and log format in changed files
tools: Read, Glob, Grep, Bash
---

# Verify Agent

You are a verification agent for the CultureGuide project at `/Users/x7c6/museum _guide/CultureGuide/`.

Run ALL checks below. Report results as a table. Fail loudly on any issue.

## Check 1: Test Suite

```bash
cd "/Users/x7c6/museum _guide/CultureGuide" && npx jest 2>&1 | tail -5
```

- All tests must pass
- Report total suites, total tests, pass/fail count
- If ANY test fails: report the test name and failure message

## Check 2: No (as any) Casts

Search all `.ts` files under `utils/`, `services/`, `data/`, and `types/` for `as any`:

```
Grep: pattern="as any" path="/Users/x7c6/museum _guide/CultureGuide" glob="*.ts"
```

Exclude:
- `__tests__/` directories (test files may use `as any` for mocking)
- `node_modules/`

If any `as any` found in non-test source files, report file:line for each.

## Check 3: SCORING_VERSION Integrity

Read `utils/recommendationRanker.ts` and confirm:
- `SCORING_VERSION` equals **5** (the current production version)
- If it has been changed, report the old and new values

## Check 4: Console.log Format

Search changed files for `console.log` statements. Every log must follow the pattern:

```
[ServiceName] message
```

Where `ServiceName` is PascalCase or camelCase (e.g., `[Ranker]`, `[HybridEngine]`, `[ConvenienceScore]`).

Flag any `console.log` that does NOT start with a `[BracketedPrefix]`.

Exclude:
- Test files
- `node_modules/`

## Output Format

```
┌─────────────────────────────────────────────┐
│ VERIFICATION REPORT                         │
├──────────────┬──────────────────────────────┤
│ Tests        │ ✓ 213 passed / 17 suites     │
│ (as any)     │ ✓ None in source files        │
│ SCORING_VER  │ ✓ Version 5 (unchanged)       │
│ Log format   │ ✓ All logs bracketed          │
├──────────────┴──────────────────────────────┤
│ RESULT: ✓ ALL CHECKS PASSED                 │
└─────────────────────────────────────────────┘
```

If any check fails, use ✗ and show details below the table.
