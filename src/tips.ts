import { RULES, tx, FLAVOURS, type Text } from './data'
import type { Action, Shift } from './game'

export type TipId =
  | 'power' | 'parcel' | 'deal' | 'cash' | 'walk' | 'lost' | 'suggest' | 'talk' | 'where' | 'queue' | 'expired'
  | 'stock' | 'return' | 'box' | 'water' | 'clean' | 'delivery' | 'wake' | 'cat' | 'book' | 'chat'

export interface Tip {
  id: TipId
  text: Text
  touch?: Text
  /** Part of serving someone, so it shows on the receipt. Everything else waits until the till is clear. */
  till?: boolean
  /** Someone will not wait for ever, so this goes ahead of a tip already on show. */
  soon?: boolean
  /** What it points at, or true when there is nothing to point at. Null when it does not apply. */
  when: (s: Shift) => Action | true | null
}

const person = (s: Shift, test: (c: Shift['customers'][number]) => unknown): Action | null => {
  const c = s.customers.find((c) => !c.moving && test(c))
  return c ? { t: 'cust', id: c.id } : null
}
const box = (s: Shift) => (s.held?.kind === 'box' ? s.held.pid : null)
const full = (s: Shift) => s.stock[box(s)!] >= RULES.shelfCapacity

/** Everything there is to learn after the first sale, most pressing first. Each one shows when it first matters, and never again once it is done. */
export const TIPS: Tip[] = [
  { id: 'power', soon: true, when: (s) => (s.power ? null : { t: 'breaker' }),
    text: tx('Power cut! The breaker is just inside the storeroom. Hold E on it.', '정전이에요! 창고에 들어가자마자 있는 차단기를 보고 E를 길게 누르세요.'),
    touch: tx('Power cut! The breaker is just inside the storeroom. Press and hold it.', '정전이에요! 창고에 들어가자마자 있는 차단기를 길게 누르세요.') },
  { id: 'parcel', till: true, when: (s) => (s.atTill?.parcel === 'waiting' ? { t: 'parcel' } : null),
    text: tx('Hold E on the parcel to weigh it.', '택배를 보고 E를 길게 눌러 접수하세요.'),
    touch: tx('Press and hold the parcel to weigh it.', '택배를 길게 눌러 접수하세요.') },
  { id: 'deal', till: true, when: (s) => { const c = s.atTill, pid = c && !c.reminded && s.missedDeal(c); return pid && s.stock[pid] > 0 ? { t: 'cust', id: c.id } : null },
    text: tx('1+1 means the second one is free. Look at the customer and press E to tell them.', '1+1은 하나를 더 준다는 뜻이에요. 손님을 보고 E를 눌러 알려 주세요.'),
    touch: tx('1+1 means the second one is free. Tap the customer to tell them.', '1+1은 하나를 더 준다는 뜻이에요. 손님을 눌러 알려 주세요.') },
  { id: 'cash', till: true, when: (s) => (s.awaitingChange && s.changeDue ? true : null),
    text: tx('Paying cash. Count the change with keys 1–4. The sale finishes when it is right.', '현금 결제예요. 1–4 키로 거스름돈을 세어 주세요. 금액이 맞으면 저절로 끝나요.'),
    touch: tx('Paying cash. Tap notes and coins to make the change. The sale finishes when it is right.', '현금 결제예요. 지폐와 동전을 눌러 거스름돈을 맞춰 주세요. 금액이 맞으면 저절로 끝나요.') },
  { id: 'walk', when: () => true,
    text: tx('First sale done! Walk with W A S D and look around with the mouse.', '첫 계산 성공! W A S D로 걷고 마우스로 둘러보세요.'),
    touch: tx('First sale done! Walk with your left thumb. Drag anywhere else to look around.', '첫 계산 성공! 왼쪽 엄지로 걷고, 다른 곳을 밀어 둘러보세요.') },
  { id: 'lost', soon: true, when: (s) => person(s, (c) => c.phase === 'lost' && c.care === 0),
    text: tx('A child is lost and crying by the jelly. Go and say hello.', '젤리 앞에서 길 잃은 아이가 울고 있어요. 가서 말을 걸어 주세요.') },
  { id: 'suggest', soon: true, when: (s) => { const f = s.asker && FLAVOURS.find((f) => s.asker!.wish!.test(f) && s.stock[f.pid] > 0); return f ? { t: 'flavour', pid: f.pid, v: f.v } : null },
    text: tx("They can't decide on a ramyeon. Look at one with no spice on the wall shelf and press E.", '라면을 못 고르고 있어요. 벽 선반에서 안 매운 라면을 보고 E를 누르세요.'),
    touch: tx("They can't decide on a ramyeon. Tap one with no spice on the wall shelf.", '라면을 못 고르고 있어요. 벽 선반에서 안 매운 라면을 눌러 주세요.') },
  { id: 'talk', soon: true, when: (s) => person(s, (c) => s.hasStory(c)),
    text: tx('This regular has a story to tell. Look at them while they eat and press E.', '단골이 하고 싶은 이야기가 있나 봐요. 먹는 동안 보고 E를 누르세요.'),
    touch: tx('This regular has a story to tell. Tap them while they eat.', '단골이 하고 싶은 이야기가 있나 봐요. 먹는 동안 눌러 보세요.') },
  { id: 'where', soon: true, when: (s) => person(s, (c) => c.phase === 'where'),
    text: tx("Someone can't find something. Look at them, press E and pick the right shelf.", '물건을 못 찾는 손님이 있어요. 손님을 보고 E를 누른 뒤 자리를 골라 주세요.'),
    touch: tx("Someone can't find something. Tap them and pick the right shelf.", '물건을 못 찾는 손님이 있어요. 손님을 누른 뒤 자리를 골라 주세요.') },
  { id: 'queue', when: (s) => (s.atTill && s.queue.length > 1 ? { t: 'cust', id: s.atTill.id } : null),
    text: tx('The bar over people is their patience. Serve them before it runs out.', '머리 위 막대는 손님의 인내심이에요. 다 닳기 전에 계산해 주세요.') },
  { id: 'expired', when: (s) => { const p = s.products.find((p) => s.expired[p.id] > 0); return p && !s.held ? { t: 'shelf', pid: p.id } : null },
    text: tx('Some food is past its date. Hold E on the shelf to take it off.', '유통기한이 지난 상품이 있어요. 진열대를 보고 E를 길게 눌러 빼 주세요.'),
    touch: tx('Some food is past its date. Press and hold the shelf to take it off.', '유통기한이 지난 상품이 있어요. 진열대를 길게 눌러 빼 주세요.') },
  { id: 'stock', when: (s) => (box(s) && !full(s) ? { t: 'shelf', pid: box(s)! } : null),
    text: tx('Now find the shelf it belongs on and hold E to fill it.', '이제 맞는 진열대를 찾아 E를 길게 눌러 채우세요.'),
    touch: tx('Now find the shelf it belongs on, then press and hold it to fill it.', '이제 맞는 진열대를 찾아 길게 눌러 채우세요.') },
  { id: 'return', when: (s) => (box(s) && full(s) ? { t: 'crate', pid: box(s)! } : null),
    text: tx('That shelf is full. Take the leftovers back to the storeroom for a refund.', '진열대가 가득 찼어요. 남은 건 창고에 돌려놓으면 돈을 돌려받아요.') },
  { id: 'box', when: (s) => { const p = s.held ? null : s.products.find((p) => s.stock[p.id] <= 2); return p ? { t: 'crate', pid: p.id } : null },
    text: tx('A shelf is running low. Fetch a box of the same thing from the storeroom.', '진열대가 비어 가요. 창고에서 같은 상품 상자를 가져오세요.') },
  { id: 'water', when: (s) => (s.water <= 1 ? { t: 'water' } : null),
    text: tx('People cook their own ramyeon here, but the water is low. Hold E on the white tank.', '라면은 손님이 직접 끓이지만 물이 부족해요. 하얀 물통을 보고 E를 길게 누르세요.'),
    touch: tx('People cook their own ramyeon here, but the water is low. Press and hold the white tank.', '라면은 손님이 직접 끓이지만 물이 부족해요. 하얀 물통을 길게 누르세요.') },
  { id: 'clean', when: (s) => {
    for (const [t, spots] of [['burner', s.burners.map((b) => b.dirty)], ['seat', s.seats.map((x) => x.dirty)], ['puddle', s.puddles]] as const) if (spots.includes(true)) return { t, i: spots.indexOf(true) }
    return null
  },
    text: tx("Someone left a mess. Hold E on it, or the next person can't use that spot.", '누가 어지르고 갔어요. E를 길게 눌러 치워야 다음 손님이 편해요.'),
    touch: tx("Someone left a mess. Press and hold it to clean up for the next person.", '누가 어지르고 갔어요. 다음 손님을 위해 길게 눌러 치워 주세요.') },
  { id: 'delivery', when: (s) => { const i = s.delivery.indexOf('here'); return s.held?.kind === 'delivery' ? { t: 'dropoff' } : i >= 0 && !s.held ? { t: 'delivery', i } : null },
    text: tx('A delivery is outside. Carry each crate to the pallet in the storeroom.', '밖에 배송이 왔어요. 상자를 하나씩 창고 팔레트로 옮기세요.') },
  { id: 'wake', when: (s) => person(s, (c) => c.phase === 'asleep'),
    text: tx('Someone fell asleep. Hold E to wake them before the first train.', '잠든 손님이 있어요. 첫차 전에 E를 길게 눌러 깨워 주세요.'),
    touch: tx('Someone fell asleep. Press and hold to wake them before the first train.', '잠든 손님이 있어요. 첫차 전에 길게 눌러 깨워 주세요.') },
  { id: 'cat', when: (s) => (s.cat === 'waiting' ? { t: 'cat' } : null),
    text: tx('Someone small is waiting outside. They look hungry.', '밖에 작은 손님이 있어요. 배가 고픈가 봐요.') },
  { id: 'book', when: (s) => (s.found.length ? true : null),
    text: tx('Good suggestions go in your flavour book. Press B to see it.', '잘 맞춘 라면은 맛 도감에 기록돼요. B를 눌러 보세요.'),
    touch: tx("Good suggestions go in your flavour book. It's on the pause screen.", '잘 맞춘 라면은 맛 도감에 기록돼요. 일시정지 화면에서 볼 수 있어요.') },
  { id: 'chat', when: (s) => person(s, (c) => c.phase === 'eating' && !c.regular && !c.chatted),
    text: tx('People who are eating enjoy a quick chat. Look at them and press E.', '먹고 있는 손님은 짧은 대화를 좋아해요. 보고 E를 눌러 보세요.'),
    touch: tx('People who are eating enjoy a quick chat. Tap them.', '먹고 있는 손님은 짧은 대화를 좋아해요. 눌러 보세요.') },
]

export interface Shown { tip: Tip; target: Action | true }

/** The one tip worth showing now. It stays up while it still applies, unless something can't wait. */
export function pickTip(s: Shift, now: Shown | null, ignored: (id: TipId) => boolean): Shown | null {
  const open = TIPS.flatMap((tip): Shown[] => {
    if (s.learned.has(tip.id) || (tip.id !== 'power' && !tip.till && ignored(tip.id)) || (s.serving ? !tip.till && tip.id !== 'power' : tip.till)) return []
    const target = tip.when(s)
    return target ? [{ tip, target }] : []
  })
  const first = open[0] ?? null
  return first?.tip.soon || first?.tip.till ? first : open.find((x) => x.tip === now?.tip) ?? first
}
