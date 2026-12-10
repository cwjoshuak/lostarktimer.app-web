import locationImageMap from '../data/merchantLocationImages.json'
import type { MerchantItem } from '../common/WanderingMerchant'

// Colours carried over from the old itemRarity.json scale. The game's item
// grade is that scale + 1 (uncommon = 1 … legendary = 4); normal (0) and
// special grades (e.g. 9) stay uncoloured.
const GRADE_TEXT: Record<number, string> = {
  1: 'text-[#6fc300]',
  2: 'text-[#00b5ff]',
  3: 'text-[#bf00fe]',
  4: 'text-[#f39303]',
  5: 'text-[#fa5d00]',
  6: 'text-[#e3c7a1]',
}

export const gradeClass = (grade: number): string => GRADE_TEXT[grade] ?? ''

// Icon names from the client (Icon + IconIndex) match lostarkcodex's files.
export const itemIconURL = (icon: string | null): string =>
  icon ? `https://lostarkcodex.com/icons/${icon}.webp` : ''

const images = locationImageMap as Record<string, string[]>
export const locationImages = (zone: string | null): string[] =>
  (zone && images[zone]) || []

type Translate = (key: string, opts: { defaultValue: string }) => string

/**
 * ADR 0006 pattern: the generated game data is the English source of truth;
 * other languages use public/locales overrides when one exists.
 */
export const localizedName = (
  t: Translate,
  language: string,
  key: string,
  english: string
): string => (language.startsWith('en') ? english : t(key, { defaultValue: english }))

const CATEGORY_ORDER = ['rapport', 'cards', 'cooking', 'other'] as const
export type ItemCategory = (typeof CATEGORY_ORDER)[number]

export const groupItems = (
  items: MerchantItem[]
): { category: ItemCategory; items: MerchantItem[] }[] =>
  CATEGORY_ORDER.map((category) => ({
    category,
    items: items.filter((i) => i.category === category),
  })).filter((g) => g.items.length > 0)
