import { describe, it, expect } from 'vitest'
import {
  RegionTimeZoneMapping,
  resolveRegion,
  resolveServer,
} from '../../../util/static'
import regions from '../../../data/regions.json'

describe('regions', () => {
  it('lists the regions and servers left after the 2025–26 merges', () => {
    expect(regions).toEqual({
      'North America': ['Inanna', 'Thaemine', 'Vairgrys'],
      'EU Central': ['Arcturus', 'Elpon'],
    })
  })

  it('runs North America on US Eastern time (NA West moved to NA East timing)', () => {
    expect(RegionTimeZoneMapping['North America']).toBe('America/New_York')
    expect(RegionTimeZoneMapping['EU Central']).toBe('Europe/Warsaw')
  })
})

describe('resolveRegion', () => {
  it.each([
    ['North America', 'North America'],
    ['EU Central', 'EU Central'],
    ['NA East', 'North America'],
    ['NA West', 'North America'],
    ['US East', 'North America'],
    ['US West', 'North America'],
    ['South America', 'North America'],
    ['EU West', 'EU Central'],
  ])('maps %s to %s', (stored, expected) => {
    expect(resolveRegion(stored)).toBe(expected)
  })

  it('defaults to North America', () => {
    expect(resolveRegion(undefined)).toBe('North America')
    expect(resolveRegion('Atlantis')).toBe('North America')
  })
})

describe('resolveServer', () => {
  it('keeps a current server', () => {
    expect(resolveServer('North America', 'Thaemine')).toBe('Thaemine')
  })

  it.each([
    ['Nineveh', 'North America', 'Inanna'],
    ['Balthorr', 'North America', 'Inanna'],
    ['Luterra', 'North America', 'Vairgrys'],
    ['Brelshaza', 'North America', 'Thaemine'],
    ['Ortuus', 'EU Central', 'Arcturus'],
    ['Gienah', 'EU Central', 'Arcturus'],
    ['Ratik', 'EU Central', 'Elpon'],
  ])('maps merged-away %s to its destination', (stored, region, expected) => {
    expect(resolveServer(region as 'North America', stored)).toBe(expected)
  })

  it("falls back to the region's first server", () => {
    expect(resolveServer('EU Central', 'Shandi')).toBe('Arcturus')
    expect(resolveServer('EU Central', undefined)).toBe('Arcturus')
    // A server from the other region isn't kept.
    expect(resolveServer('EU Central', 'Inanna')).toBe('Arcturus')
  })
})
