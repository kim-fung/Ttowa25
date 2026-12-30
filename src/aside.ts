import { NEAR, blocked, type Point } from './layout'

/** How far someone has stepped out of the way, and to which side of the player. */
export interface Aside extends Point { side: number }

const NOTICE = 1.15
const CLOSE = 0.6
const ROOM = 0.2

/**
 * Moves someone standing at `home` out of the path of a player heading `way`, or back again once they have passed.
 * This is only for show. Nobody can block the player, so it is fine when there is nowhere to step, as there is not beside one of the `others`.
 */
export function stepAside(at: Aside, home: Point, player: Point, way: Point, most: number, dt: number, others: readonly Point[] = []) {
  const [dx, dz] = [home.x - player.x, home.z - player.z]
  const near = Math.min(1, Math.max(0, (NOTICE - Math.hypot(dx, dz)) / (NOTICE - CLOSE)))
  const reach = near * most
  const spot = (side: number, far: number): Point => ({ x: home.x - way.z * side * far, z: home.z + way.x * side * far })
  const fits = (p: Point) => !blocked(p.x, p.z, ROOM) && others.every((o) => Math.hypot(o.x - p.x, o.z - p.z) >= NEAR)
  const off = way.x * dz - way.z * dx
  if (!reach) at.side = 0
  // Whichever side they are already on is the short way. Keeping to it stops them dithering.
  // They only cross to the other side when that leaves more room than staying where they are.
  else at.side ||= [Math.sign(off) || 1].map((s) => (fits(spot(s, most)) || !fits(spot(-s, most)) || Math.abs(off) > most / 2 ? s : -s))[0]
  const goal = [reach, reach / 2].map((far) => spot(at.side, far)).find(fits) ?? home
  const k = 1 - Math.exp(-(reach ? 11 : 4) * dt)
  at.x += (goal.x - home.x - at.x) * k
  at.z += (goal.z - home.z - at.z) * k
}
