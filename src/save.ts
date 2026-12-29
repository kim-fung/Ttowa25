import { UPGRADES, type UpgradeId } from './data'
import type { Shift } from './game'
import { REGULARS, type RegularId } from './story'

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
}

const KEY = 'ttowa25.save'

export const newSave = (): Save => ({
  version: 2, night: 1, money: 0, upgrades: [], scenes: { minjae: 0, park: 0, sora: 0 }, warmth: { minjae: 0, park: 0, sora: 0 }, cat: false, best: 0,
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
  save.upgrades = UPGRADES.map((u) => u.id).filter((id) => Array.isArray(data.upgrades) && data.upgrades.includes(id))
  for (const id of Object.keys(REGULARS) as RegularId[]) {
    save.scenes[id] = Math.min(REGULARS[id].scenes.length, count(data.scenes?.[id]))
    save.warmth[id] = count(data.warmth?.[id])
  }
  return save
}

export function loadSave(): Save {
  try { return parseSave(localStorage.getItem(KEY)) } catch { return newSave() }
}

export function storeSave(save: Save) {
  try { localStorage.setItem(KEY, JSON.stringify(save)) } catch { /* Private browsing: progress lasts until the page closes. */ }
}

export function afterShift(save: Save, s: Shift): Save {
  return {
    ...save,
    night: save.night + 1,
    money: save.money + s.profit,
    scenes: { ...s.scenes },
    warmth: {
      minjae: save.warmth.minjae + s.warmth.minjae,
      park: save.warmth.park + s.warmth.park,
      sora: save.warmth.sora + s.warmth.sora,
    },
    cat: save.cat || s.cat === 'friend',
    best: Math.max(save.best, s.profit),
  }
}

export function buy(save: Save, id: UpgradeId): Save {
  const u = UPGRADES.find((u) => u.id === id)!
  if (save.upgrades.includes(id) || save.money < u.price) return save
  return { ...save, money: save.money - u.price, upgrades: [...save.upgrades, id] }
}

/** Warm endings need every scene seen and mostly kind replies. */
export function ending(save: Save, id: RegularId) {
  const r = REGULARS[id]
  const warm = save.scenes[id] >= r.scenes.length && save.warmth[id] >= r.scenes.length * 1.5
  return warm ? r.ending.warm : r.ending.cool
}
