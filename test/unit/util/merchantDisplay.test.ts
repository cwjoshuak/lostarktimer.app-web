import { describe, it, expect } from 'vitest'
import {
  gradeClass,
  itemIconURL,
  locationImages,
  localizedName,
  groupItems,
} from '../../../util/merchantDisplay'
import merchantsFile from '../../../data/merchants.json'

describe('gradeClass', () => {
  it('maps game grades to the existing rarity colours', () => {
    // Game grade = old itemRarity.json value + 1.
    expect(gradeClass(1)).toBe('text-[#6fc300]')
    expect(gradeClass(2)).toBe('text-[#00b5ff]')
    expect(gradeClass(3)).toBe('text-[#bf00fe]')
    expect(gradeClass(4)).toBe('text-[#f39303]')
  })

  it('has no colour for normal and unknown grades', () => {
    expect(gradeClass(0)).toBe('')
    expect(gradeClass(9)).toBe('')
  })
})

describe('itemIconURL', () => {
  it('uses the lostarkcodex icon path', () => {
    expect(itemIconURL('use_2_13')).toBe(
      'https://lostarkcodex.com/icons/use_2_13.webp'
    )
  })
  it('returns empty for items without an icon', () => {
    expect(itemIconURL(null)).toBe('')
  })
})

describe('locationImages', () => {
  it('returns every screenshot for a zone', () => {
    expect(locationImages('Croconys Seashore')).toHaveLength(2)
  })
  it('returns nothing for zones without screenshots', () => {
    expect(locationImages("Yan's Path")).toEqual([])
    expect(locationImages(null)).toEqual([])
  })
})

describe('localizedName', () => {
  const t = (key: string, opts: { defaultValue: string }) =>
    key === 'locations.Loghill' ? '罗格希尔' : opts.defaultValue

  it('uses the game English name for EN', () => {
    expect(localizedName(t, 'en', 'locations.Loghill', 'Loghill')).toBe(
      'Loghill'
    )
  })
  it('uses the translation for other languages', () => {
    expect(localizedName(t, 'zh', 'locations.Loghill', 'Loghill')).toBe(
      '罗格希尔'
    )
  })
  it('falls back to English when a translation is missing', () => {
    expect(localizedName(t, 'zh', 'locations.Fang River', 'Fang River')).toBe(
      'Fang River'
    )
  })
})

describe('groupItems', () => {
  it('groups in display order and drops empty groups', () => {
    const groups = groupItems([
      { itemId: 1, name: 'a', grade: 1, category: 'other', icon: null },
      { itemId: 2, name: 'b', grade: 1, category: 'cards', icon: null },
      { itemId: 3, name: 'c', grade: 1, category: 'rapport', icon: null },
    ])
    expect(groups.map((g) => g.category)).toEqual(['rapport', 'cards', 'other'])
  })
})

describe('data/merchants.json', () => {
  const merchants = Object.values(merchantsFile.merchants)

  it('has all 22 wandering merchants with a schedule every day', () => {
    expect(merchants).toHaveLength(22)
    for (const m of merchants) {
      for (const times of Object.values(m.schedule)) {
        expect(times.length).toBeGreaterThan(0)
      }
    }
  })

  it('only uses known item categories', () => {
    const categories = new Set(
      merchants.flatMap((m) => m.items.map((i) => i.category))
    )
    for (const c of categories) {
      expect(['rapport', 'cards', 'cooking', 'other']).toContain(c)
    }
  })
})
