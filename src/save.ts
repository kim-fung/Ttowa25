import { DECOR, FLAVOURS, LOCKED, UPGRADES, product, type DecorId, type ProductId, type UpgradeId } from './data'
import type { Shift } from './game'
import { keepsakes, type KeepsakeId } from './extras'
import { OPTIONS, PARTS, cleanName, newLook, option, ownedKey, type Look, type Part } from './looks'
import { REGULARS, perRegular, type RegularId } from './story'
import { TIPS, type TipId } from './tips'

/** Progress between nights. */
export interface Save {
  version: 2
  night: number
  money: number
  upgrades: UpgradeId[]
  scenes: Record<RegularId, number>
  warmth: Record<RegularId, number>
  cat: boolean
  best: number
  /** New products, decorations owned and on show, and flavours in the book. */
  goods: ProductId[]
  decor: DecorId[]
  shown: DecorId[]
  tasted: string[]
  /** Tips that have done their job. */
  learned: TipId[]
  /** What is up on the board by the till. */
  keepsakes: KeepsakeId[]
  /** How the store and the cat look, their names, and anything bought for them. */
  look: Look
  wardrobe: string[]
}

const KEY = 'ttowa25.save'

export const newSave = (): Save => ({
  version: 2, night: 1, money: 0, upgrades: [], scenes: perRegular(() => 0), warmth: perRegular(() => 0), cat: false, best: 0,
  goods: [], decor: [], shown: [], tasted: [], learned: [], keepsakes: [], look: newLook(), wardrobe: [],
})

const count = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? Math.floor(v) : 0)

/** Rebuilds the save field by field, so an edited or damaged one can't break the game. */
export function parseSave(raw: string | null): Save {
  const save = newSave()
  let data: Partial<Save> | null = null
  try { data = JSON.parse(raw ?? 'null') } catch { /* Damaged save: start again. */ }
  if (!data || typeof data !== 'object' || data.version !== 2) return save
  save.night = Math.max(1, count(data.night))
  save.money = typeof data.money === 'number' && Number.isFinite(data.money) ? Math.floor(data.money) : 0
  save.best = count(data.best)
  save.cat = data.cat === true
  const known = <T>(all: readonly T[], saved: unknown) => all.filter((id) => Array.isArray(saved) && saved.includes(id))
  save.upgrades = known(UPGRADES.map((u) => u.id), data.upgrades)
  save.goods = known(LOCKED as ProductId[], data.goods)
  save.decor = known(DECOR.map((d) => d.id), data.decor)
  save.shown = known(save.decor, data.shown)
  save.tasted = known(FLAVOURS.map((f) => f.id), data.tasted)
  save.learned = known(TIPS.map((t) => t.id), data.learned)
  for (const id of Object.keys(REGULARS) as RegularId[]) {
    save.scenes[id] = Math.min(REGULARS[id].scenes.length, count(data.scenes?.[id]))
    save.warmth[id] = count(data.warmth?.[id])
  }
  // Older saves have no tips, but their owners learned the basics on the first night
  if (!Array.isArray(data.learned) && save.night > 1) {
    save.learned = ['cash', 'walk', 'queue', 'stock', 'box', 'water', 'clean']
    if (Object.values(save.scenes).some(Boolean)) save.learned.push('talk')
    if (save.tasted.length) save.learned.push('suggest', 'book')
    if (save.cat) save.learned.push('cat')
  }
  save.wardrobe = known(PARTS.flatMap((part) => OPTIONS[part].map((o) => ownedKey(part, o.id))), data.wardrobe)
  for (const part of PARTS) {
    const id = data.look?.[part]
    if (typeof id === 'string' && OPTIONS[part].some((o) => o.id === id) && owns(save, part, id)) save.look[part] = id
  }
  save.look.you = cleanName(data.look?.you)
  save.look.cat = cleanName(data.look?.cat)
  // Worked out again from everything else, so older saves find their board already full
  save.keepsakes = keepsakes(save, Array.isArray(data.keepsakes) && data.keepsakes.includes('drawing'))
  return save
}

export function loadSave(): Save {
  try { return parseSave(localStorage.getItem(KEY)) } catch { return newSave() }
}

/** False when the browser won't keep it, as in some private windows. Progress then lasts until the page closes. */
export function storeSave(save: Save): boolean {
  try { localStorage.setItem(KEY, JSON.stringify(save)); return true } catch { return false }
}

export function afterShift(save: Save, s: Shift): Save {
  const next = {
    ...save,
    night: save.night + 1,
    money: save.money + s.profit,
    scenes: { ...s.scenes },
    warmth: perRegular((id) => save.warmth[id] + s.warmth[id]),
    tasted: [...s.tasted],
    learned: [...s.learned],
    cat: save.cat || s.cat === 'friend',
    best: Math.max(save.best, s.profit),
  }
  return { ...next, keepsakes: keepsakes(next, s.reunited) }
}

export type Purchase = UpgradeId | ProductId | DecorId

export function buy(save: Save, id: Purchase): Save {
  const add = (list: 'upgrades' | 'goods' | 'decor', price: number): Save =>
    (save[list] as Purchase[]).includes(id) || save.money < price ? save : { ...save, money: save.money - price, [list]: [...save[list], id] }
  const upgrade = UPGRADES.find((u) => u.id === id)
  if (upgrade) return add('upgrades', upgrade.price)
  const decor = DECOR.find((d) => d.id === id)
  if (!decor) return add('goods', product(id as ProductId).unlock!)
  const next = add('decor', decor.price)
  return next === save ? save : { ...next, shown: [...next.shown, decor.id] }
}

/** Puts a decoration you own out, or away again. */
export function arrange(save: Save, id: DecorId): Save {
  if (!save.decor.includes(id)) return save
  return { ...save, shown: save.shown.includes(id) ? save.shown.filter((x) => x !== id) : [...save.shown, id] }
}

/** Parts of a new look, before anything is paid for. */
export type Trying = Partial<Record<Part, string>>

export function owns(save: Pick<Save, 'night' | 'wardrobe'>, part: Part, id: string): boolean {
  const { price, after = 0 } = option(part, id)
  return save.night > after && (price === 0 || save.wardrobe.includes(ownedKey(part, id)))
}

/** What it would take to keep a look: money for the parts not yet owned, and how many nights any of them waits for. */
export function lookCost(save: Save, trying: Trying): { price: number; after: number } {
  const parts = (Object.keys(trying) as Part[]).filter((part) => !owns(save, part, trying[part]!)).map((part) => option(part, trying[part]!))
  return { price: parts.reduce((sum, o) => sum + o.price, 0), after: Math.max(0, ...parts.map((o) => (save.night > (o.after ?? 0) ? 0 : o.after!))) }
}

/** Puts on everything in `trying`, paying for whatever is not owned yet. Nothing changes unless all of it can be had. */
export function wear(save: Save, trying: Trying): Save {
  const { price, after } = lookCost(save, trying)
  if (after || save.money < price && price > 0) return save
  const bought = (Object.keys(trying) as Part[]).filter((part) => !owns(save, part, trying[part]!)).map((part) => ownedKey(part, trying[part]!))
  return { ...save, money: save.money - price, wardrobe: [...save.wardrobe, ...bought], look: { ...save.look, ...trying } }
}

export const rename = (save: Save, who: 'you' | 'cat', name: string): Save => ({ ...save, look: { ...save.look, [who]: cleanName(name) } })

/** What a shift needs to know about everything earned so far. */
export const perks = (save: Save) => ({
  night: save.night, upgrades: save.upgrades, scenes: save.scenes, cat: save.cat, goods: save.goods, tasted: save.tasted, decor: save.shown, keepsakes: save.keepsakes, learned: save.learned, you: save.look.you, catName: save.look.cat,
})

/** Warm endings need every scene so far seen and mostly kind replies. */
export function ending(save: Pick<Save, 'scenes' | 'warmth'>, id: RegularId, later = false) {
  const r = REGULARS[id]
  const scenes = later ? r.scenes.length : r.first
  const warm = save.scenes[id] >= scenes && save.warmth[id] >= scenes * 1.5
  const text = later ? r.later : r.ending
  return text && (warm ? text.warm : text.cool)
}
