# LESSONS - auto-maintained by scripts/lessons.py

> Machine-owned. Do NOT hand-edit. Changes are overwritten on the next `lessons.py` write.
> Canonical state lives in `.specs/lessons.json`. Edit lessons only via the script.
> promote_threshold=2 distinct features · window_days=45 · quarantine_threshold=2

## Confirmed (load these at Specify/Design)

Corroborated across multiple features. Safe to apply as guidance.

_none_

## Candidates (under observation - do NOT load as guidance yet)

Seen once or not yet corroborated. Tracked, not trusted.

### L-001 - When several actions share a pure rule, test the rule's effect through every action that calls it, not only the pure function
- signal: `surviving_mutant` · recurrence: 1 feature(s) · scope: `src/state` · harmful: 0
- features: v2-semana-calendario
- evidence: M10 src/state/useTaskActions.ts:136 (src/state)
- last seen: 2026-12-15T16:33:42Z

### L-002 - For a criterion that names several entry points (modal or drag), cover each entry point with its own test asserting the persisted value
- signal: `ac_gap` · recurrence: 1 feature(s) · scope: `src/state` · harmful: 0
- features: v2-semana-calendario
- evidence: ATR-05 (modal path) validation.md G1 (src/state)
- last seen: 2026-12-15T16:33:43Z

## Quarantined (failed when applied - ignore)

A confirmed lesson that recurred alongside failure. Kept for the maintainer to review.

_none_
