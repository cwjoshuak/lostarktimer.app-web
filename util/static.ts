import regions from '../data/regions.json'
import { RegionKey, ServerKey } from './types/types'

// IANA timezone names so Luxon handles DST automatically. The legacy
// fixed-offset values (UTC-7, UTC-4, ...) silently produced wrong times
// for half the year. NA West was folded into NA East on 2025-10-22 and its
// worlds moved to NA East timing, so North America runs on US Eastern.
export const RegionTimeZoneMapping: { [K in RegionKey]: string } = {
  'North America': 'America/New_York',
  'EU Central': 'Europe/Warsaw',
}

// Migration shim: localStorage may still hold a region name from before
// the 2024 server merges (US East / US West / EU West / South America) or
// before the October 2025 region merge (NA East / NA West). Map the dead
// names to the current region so the select doesn't render empty.
const LEGACY_REGION_MAP: Record<string, RegionKey> = {
  'NA East': 'North America',
  'NA West': 'North America',
  'US East': 'North America',
  'US West': 'North America',
  'EU West': 'EU Central',
  'South America': 'North America',
}

export const resolveRegion = (stored: string | undefined): RegionKey => {
  if (stored && stored in RegionTimeZoneMapping) {
    return stored as RegionKey
  }
  if (stored && stored in LEGACY_REGION_MAP) {
    return LEGACY_REGION_MAP[stored]
  }
  return 'North America'
}

// Worlds merged away in Aug–Sep 2026 → the world they now live in.
const MERGED_SERVERS: Record<string, ServerKey> = {
  Nineveh: 'Inanna',
  Balthorr: 'Inanna',
  Luterra: 'Vairgrys',
  Brelshaza: 'Thaemine',
  Ortuus: 'Arcturus',
  Gienah: 'Arcturus',
  Ratik: 'Elpon',
}

export const resolveServer = (
  region: RegionKey,
  stored: string | undefined
): ServerKey => {
  const servers: readonly string[] = regions[region]
  const current = stored ? (MERGED_SERVERS[stored] ?? stored) : undefined
  return (
    current && servers.includes(current) ? current : servers[0]
  ) as ServerKey
}
