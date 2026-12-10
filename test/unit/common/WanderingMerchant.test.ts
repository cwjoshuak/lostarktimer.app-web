import { describe, it, expect } from 'vitest'
import { DateTime } from 'luxon'
import WanderingMerchant, {
  MerchantRecord,
  MERCHANT_DURATION,
} from '../../../common/WanderingMerchant'

const tz = 'America/New_York'
const at = (iso: string) => DateTime.fromISO(iso, { zone: tz })

// Same shape as Ben in data/merchants.json: 04:00 + 16:00 on Mon/Wed/Fri/Sun,
// 10:00 + 22:00 on Tue/Thu/Sat.
const record: MerchantRecord = {
  npcId: 80002,
  name: 'Ben',
  continent: 'Rethramis',
  schedule: {
    Mon: ['04:00', '16:00'],
    Tue: ['10:00', '22:00'],
    Wed: ['04:00', '16:00'],
    Thu: ['10:00', '22:00'],
    Fri: ['04:00', '16:00'],
    Sat: ['10:00', '22:00'],
    Sun: ['04:00', '16:00'],
  },
  spawnZones: [{ zoneId: 10211, name: 'Loghill' }],
  items: [],
}
const ben = () => new WanderingMerchant('70001', record)

describe('WanderingMerchant', () => {
  it('lasts 5h30m per spawn', () => {
    expect(MERCHANT_DURATION).toEqual({ hours: 5, minutes: 30 })
  })

  it('uses the weekday of the server-local date', () => {
    // 2026-12-08 is a Tuesday → 10:00 and 22:00 only.
    const starts = ben()
      .intervals(at('2026-12-08T00:00'))
      .map((i) => i.start!.toISO())
      .filter((s) => s!.startsWith('2026-12-08'))
    expect(starts).toEqual([
      at('2026-12-08T10:00').toISO(),
      at('2026-12-08T22:00').toISO(),
    ])
  })

  it('is in progress during a spawn window', () => {
    const window = ben().inProgress(at('2026-12-08T12:00'))
    expect(window?.start?.toISO()).toBe(at('2026-12-08T10:00').toISO())
    expect(window?.end?.toISO()).toBe(at('2026-12-08T15:30').toISO())
  })

  it('is not in progress between windows', () => {
    expect(ben().inProgress(at('2026-12-08T16:00'))).toBeNull()
  })

  it("carries yesterday's 22:00 spawn past midnight", () => {
    // Sat 2026-12-12 22:00 is still up at 01:00 on Sunday.
    const window = ben().inProgress(at('2026-12-13T01:00'))
    expect(window?.start?.toISO()).toBe(at('2026-12-12T22:00').toISO())
  })

  it('finds the next spawn across midnight', () => {
    // Tue 23:00 → next is Wed 04:00.
    const next = ben().nextSpawnTime(at('2026-12-08T23:00'))
    expect(next?.start?.toISO()).toBe(at('2026-12-09T04:00').toISO())
  })

  it('finds the next spawn across the week boundary', () => {
    // Sun 2026-12-13 17:00 → Mon 2026-12-14 04:00.
    const next = ben().nextSpawnTime(at('2026-12-13T17:00'))
    expect(next?.start?.toISO()).toBe(at('2026-12-14T04:00').toISO())
  })

  it('keeps wall-clock times across a DST change', () => {
    // US spring-forward is 2026-03-08 (a Sunday) at 02:00.
    const window = ben().inProgress(at('2026-03-08T05:00'))
    expect(window?.start?.hour).toBe(4)
    expect(window?.toDuration('minutes').minutes).toBe(330)
  })

  it('returns no spawns for a merchant with an empty schedule', () => {
    const empty = new WanderingMerchant('1', {
      ...record,
      schedule: { Mon: [], Tue: [], Wed: [], Thu: [], Fri: [], Sat: [], Sun: [] },
    })
    expect(empty.nextSpawnTime(at('2026-12-08T00:00'))).toBeNull()
    expect(empty.inProgress(at('2026-12-08T00:00'))).toBeNull()
  })
})
