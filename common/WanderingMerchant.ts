import { DateTime, Interval } from 'luxon'
import { v4 as uuidv4 } from 'uuid'

export const MERCHANT_DAYS = [
  'Mon',
  'Tue',
  'Wed',
  'Thu',
  'Fri',
  'Sat',
  'Sun',
] as const
export type MerchantDay = (typeof MERCHANT_DAYS)[number]

export interface MerchantItem {
  itemId: number
  name: string | null
  grade: number
  category: string
  icon: string | null
}

// Shape of one entry in data/merchants.json, generated from the game client
// by lostark-timers-scraper (`python -m clientdata build`).
export interface MerchantRecord {
  npcId: number
  name: string | null
  continent: string | null
  schedule: Record<MerchantDay, string[]>
  spawnZones: { zoneId: number; name: string | null }[]
  items: MerchantItem[]
}

// The client data has spawn times but no duration. WanderLost, which tracks
// live NA/EU merchants, keeps each spawn up for 5h30m.
export const MERCHANT_DURATION = { hours: 5, minutes: 30 }

class WanderingMerchant {
  id: string
  name: string
  continent: string
  schedule: Record<MerchantDay, string[]>
  spawnZones: { zoneId: number; name: string | null }[]
  items: MerchantItem[]
  uuid: string

  constructor(id: string, record: MerchantRecord) {
    this.id = id
    this.name = record.name ?? `Merchant ${id}`
    this.continent = record.continent ?? ''
    this.schedule = record.schedule
    this.spawnZones = record.spawnZones
    this.items = record.items
    this.uuid = uuidv4()
  }

  /**
   * Spawn windows from yesterday through a week ahead, in `now`'s zone.
   * Yesterday matters: a 22:00 spawn is still up until 03:30 the next day.
   * Weekdays follow the server-local calendar date, which matches both the
   * scraped data.json and WanderLost.
   */
  intervals(now: DateTime): Interval[] {
    const out: Interval[] = []
    const today = now.startOf('day')
    for (let offset = -1; offset <= 7; offset++) {
      const day = today.plus({ days: offset })
      const key = MERCHANT_DAYS[day.weekday - 1]
      for (const time of this.schedule[key] ?? []) {
        const [hour, minute] = time.split(':').map(Number)
        const start = day.set({ hour, minute })
        out.push(Interval.fromDateTimes(start, start.plus(MERCHANT_DURATION)))
      }
    }
    return out.sort(
      (a, b) => (a.start?.toMillis() ?? 0) - (b.start?.toMillis() ?? 0)
    )
  }

  inProgress(now: DateTime): Interval | null {
    return this.intervals(now).find((i) => i.contains(now)) ?? null
  }

  nextSpawnTime(now: DateTime): Interval | null {
    return (
      this.intervals(now).find((i) => (i.start?.toMillis() ?? 0) > now.toMillis()) ??
      null
    )
  }
}

export default WanderingMerchant
