# 0019: Weekly data PRs auto-merge after CI

**Status:** Accepted
**Date:** 2026-12-09

## Context

ADR 0015 had the pipeline open a PR each week for a human to merge.
In practice PRs went unmerged for weeks: by December seven superseded
data PRs were open, and the site served stale schedules in between.
Each run also used a new dated branch, so PRs accumulated and same-day
reruns collided.

## Decision

The pipeline force-pushes a single `data/auto-update` branch, opens (or
updates) one PR, waits for this repo's CI (`test` + `e2e`), and
squash-merges it. If CI fails, the PR stays open and the pipeline run
fails, which is the signal to look.

Merging deploys to production via Vercel with no human review, so the
pipeline validates before writing: all three payloads must be non-empty
JSON of the expected shape, and the number of time entries can't fall
below 25% of the previous snapshot.

## Alternatives considered

- **GitHub native auto-merge + required checks ruleset.** Same outcome,
  but required checks would also gate direct pushes to `main`.
- **Push straight to `main`.** No CI gate before deploy.

## Consequences

- PR titles are unchanged (`chore(data): weekly schedule update`).
- The pipeline's token needs merge rights and read access to checks
  on this repo, not just PR creation.
- A red e2e job on `main` blocks data updates, not just code changes.
