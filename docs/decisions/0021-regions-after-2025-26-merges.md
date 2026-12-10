# 0021: Regions after the 2025 NA merge and the 2026 server merges

**Status:** Accepted
**Date:** 2026-12-10

## Context

- 2025-10-22: NA West was folded into NA East. Brelshaza and Thaemine kept
  their names and moved to NA East timing ("Region Merge Update", 2025-10-21).
- 2026-08-26 / 09-02: twelve western worlds became five
  ("2026 Server Merge Details", 2026-08-03).
- The official server-status page now lists "North America" and
  "Europe Central".

`data/regions.json` still had the 2024 topology (3 regions, 12 servers).
The game client can't confirm the server list (it's sent at login), so
this follows the official posts.

## Decision

- Regions: `North America` (Inanna, Thaemine, Vairgrys) on
  `America/New_York`, and `EU Central` (Arcturus, Elpon) on `Europe/Warsaw`.
  The region is named after what the game calls it now.
- `resolveRegion` maps `NA East` / `NA West` (and the 2022 names) to the
  current regions; `resolveServer` maps merged-away worlds to the world
  they joined, falling back to the region's first server.
- Both pages derive the timezone from the region instead of trusting the
  stored `regionTZ`: former NA West users have `America/Los_Angeles`
  saved, which would put every time 3 hours off. `regionTZ` is still
  written for compatibility.
