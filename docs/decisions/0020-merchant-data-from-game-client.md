# 0020: Merchant schedules and stock come from the game client

**Status:** Accepted (partially supersedes 0011)
**Date:** 2026-12-10

## Context

ADR 0011 parked `/merchants` with hand-kept data from 2022–2023: 15 of
the 22 merchants, a "3 schedules × 12 spawns at :30 for 25 min" model
that contradicted the scraped calendar (`data.json` type 12), and item
lists keyed to old ids.

The Lost Ark client ships its own tables (EFTable_*.db inside
`data2.lpk`). `lostark-timers-scraper/clientdata` decrypts them and
builds `data/merchants.json`: per merchant (keyed by the 700xx calendar
id) the weekday spawn times, spawn zones and full shop stock, in
English. The schedule matches the scraped `data.json` type 12 exactly
and WanderLost's live schedule for all 22 merchants.

## Decision

- `data/merchants.json` is generated (copied from the scraper repo's
  `data/client/merchants.json` after each game patch). It replaces
  `merchants.json`, `merchantSchedules.json`, `itemMapping.json` and
  `itemRarity.json`.
- Spawn windows last 5h30m (not in the client data; WanderLost's value
  from live servers). Windows are built from yesterday onward so a 22:00
  spawn still shows as up after midnight.
- Weekdays follow the server-local calendar date in the region's IANA
  zone, derived from the region rather than the stored `regionTZ`.
- Item colour comes from the game grade (old rarity scale + 1); icons use
  the client's icon names, which match lostarkcodex's files.
- Names: the generated English is the source of truth; ZH overrides in
  `public/locales/zh/merchants.json` apply where they exist (ADR 0006).
- `data/merchantLocationImages.json` (zone name → imgur screenshots) is
  hand-kept and carried over; zones without screenshots render as text.
- The dead live-spawn plumbing (`merchantAPIData`, `setSpawn`, "good
  item" display) is removed. Live sightings remain the plan from 0011,
  on a new transport.
- Merchants stay off `/alarms`: 22 merchants × 2 spawns a day would
  flood "All" and ring alarms at 04/10/16/22 for everyone.

## Do not revert

- Don't hand-edit `data/merchants.json`; regenerate it.
- Don't go back to the 25-minute `:30` window; it was never right for
  the current game.
