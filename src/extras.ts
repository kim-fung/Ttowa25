import { FLAVOURS, tx, type DecorId, type ProductId, type Text } from './data'
import type { Shift } from './game'
import { ending, type Save } from './save'
import { NIGHTS, REGULARS, SEASONS, seasonOf } from './story'

/* ---------- The keepsake board ---------- */

export type KeepsakeId = 'first' | 'bowl' | 'paw' | 'drawing' | 'minjae' | 'park' | 'sora' | 'badge' | 'book' | 'everyone'
/** Things people leave behind. They go up on the wall by the till the morning after they are earned, and stay there. */
export const KEEPSAKES: { id: KeepsakeId; name: Text; note: Text }[] = [
  { id: 'first', name: tx('Your first receipt', '첫 영수증'), note: tx('From your very first night. The day manager kept it.', '첫 근무 날의 영수증. 점장님이 챙겨 두셨다.') },
  { id: 'bowl', name: tx('A photo of a bowl', '라면 사진'), note: tx('The first ramyeon you ever picked for someone.', '처음으로 골라 드린 라면.') },
  { id: 'paw', name: tx('A paw print', '발 도장'), note: tx('Signed by the newest member of staff.', '새 직원이 직접 찍은 서명.') },
  { id: 'drawing', name: tx("Dana's drawing", '다나의 그림'), note: tx('Dana, her granny, and you. You are the tall one.', '다나와 할머니, 그리고 당신. 제일 큰 사람이 당신.') },
  { id: 'minjae', name: tx('A pass list', '합격자 명단'), note: tx("One name is circled. Minjae's.", '동그라미 친 이름 하나. 민재.') },
  { id: 'park', name: tx('A bread bag', '빵 봉투'), note: tx('Mr. Park baked it himself. "Not a roof tile."', '박 기사님이 직접 구운 빵. "기왓장 아님."') },
  { id: 'sora', name: tx('The back of a receipt', '영수증 뒷면'), note: tx('Sora resigned from a lot of things. Not from her seat here.', '소라는 많은 걸 그만뒀다. 이 자리만 빼고.') },
  { id: 'badge', name: tx('A hand-drawn badge', '손으로 그린 명찰'), note: tx('It says MANAGER. There is a cat on it.', '"점장님"이라고 쓰여 있다. 고양이도 있다.') },
  { id: 'book', name: tx('Doctor of Ramyeon', '라면 박사 상장'), note: tx('All eighteen flavours, matched to the right person.', '열여덟 가지 맛을 모두 알맞은 사람에게.') },
  { id: 'everyone', name: tx('Everyone, together', '다 같이 찍은 사진'), note: tx('One year of nights, in one picture.', '일 년의 밤이 사진 한 장에.') },
]

/** Everything earned so far. `reunited` is whether Dana was helped tonight. */
export function keepsakes(save: Omit<Save, 'keepsakes'> & { keepsakes?: KeepsakeId[] }, reunited = false): KeepsakeId[] {
  const warm = (id: 'minjae' | 'park' | 'sora' | 'okja') => (save.night > 5 && !!REGULARS[id].ending && ending(save, id) === REGULARS[id].ending?.warm) || (save.night > NIGHTS.length && ending(save, id, true) === REGULARS[id].later.warm)
  const earned: Record<KeepsakeId, boolean> = {
    first: save.night > 1, bowl: save.tasted.length > 0, paw: save.cat, drawing: reunited, minjae: warm('minjae'), park: warm('park'), sora: warm('sora'), badge: warm('okja'),
    book: save.tasted.length >= FLAVOURS.length, everyone: save.night > NIGHTS.length,
  }
  return KEEPSAKES.map((k) => k.id).filter((id) => earned[id] || save.keepsakes?.includes(id))
}

/* ---------- The manager's request ---------- */

export type RequestId = 'tidy' | 'deal' | 'taste' | 'delivery' | 'regulars'
export interface Request { id: RequestId; text: Text; goal: number; done: number }

/** One small favour a night. Ignoring it costs nothing. */
export function requestFor(s: Shift): Request | null {
  if (s.night < 2) return null
  const stories = s.plan.visits.filter((v) => REGULARS[v.who].scenes[s.scenes[v.who]]).length
  const all: [RequestId, boolean, number, Text][] = [
    ['taste', true, 2, tx('Help two people pick a ramyeon.', '손님 두 분께 라면을 골라 드리세요.')],
    ['delivery', s.plan.events.some((e) => e.id === 'delivery'), 3, tx('Get all three delivery crates inside.', '배송 상자 세 개를 모두 들여놔 주세요.')],
    ['tidy', true, 3, tx('Please clean up three messes for me.', '어질러진 곳 세 군데만 치워 주세요.')],
    ['regulars', stories > 0, stories, tx('Regulars are coming. Have a chat with each of them.', '단골들이 와요. 한 분씩 꼭 얘기 나눠 주세요.')],
    ['deal', true, 2, tx('Make sure two people get their free 1+1.', '두 분은 1+1을 꼭 챙겨 드리세요.')],
  ]
  // Two steps a night, and one more past anything that doesn't fit, never lands on yesterday's favour
  const start = s.night * 2
  const [id, , goal, text] = all[start % 5][1] ? all[start % 5] : all[(start + 1) % 5]
  return { id, goal, text, done: 0 }
}

/* ---------- Things people notice ---------- */

interface Scene { rain: boolean; snow: boolean; heat: boolean; cat: boolean; hour: number; buys: (...pids: ProductId[]) => boolean; shown: (id: DecorId) => boolean }
/** Remarks that only fit the moment. `hour` counts from 22, so 24 is midnight. */
export const REMARKS: { line: Text; when: (s: Scene) => boolean }[] = [
  { when: (s) => s.rain, line: tx("I brought an umbrella. It's keeping my desk dry.", '우산 챙겼는데요. 지금 회사 책상을 지키고 있어요.') },
  { when: (s) => s.rain, line: tx('I took the long way round to avoid a puddle. Found a bigger one.', '물웅덩이 피하려고 돌아왔는데 더 큰 게 있더라고요.') },
  { when: (s) => s.snow, line: tx('I was the first one to walk down that alley.', '저 골목에 제가 첫 발자국을 찍었어요.') },
  { when: (s) => s.snow, line: tx("I brushed the snow off my coat. It's in my shoes now.", '코트에 묻은 눈을 털었더니 다 신발 안에 들어갔어요.') },
  { when: (s) => s.heat, line: tx("I washed my hair half an hour ago. You'd never know.", '삼십 분 전에 머리 감았는데 티가 하나도 안 나죠?') },
  { when: (s) => s.heat, line: tx('I came in for the air conditioning. The shopping is my excuse.', '에어컨 쐬러 왔어요. 장보기는 핑계고요.') },
  { when: (s) => s.hour >= 27, line: tx("The bakery's lights are on already.", '벌써 빵집에 불이 켜졌네요.') },
  { when: (s) => s.hour >= 27, line: tx('If I go to bed now, is it still a nap?', '지금 자면 낮잠이라고 해도 될까요?') },
  { when: (s) => s.hour >= 27, line: tx('I just said good morning to someone. Felt a bit early.', '방금 아침 인사를 했는데 좀 이른 것 같아요.') },
  { when: (s) => s.hour < 23, line: tx("I said I'd be home by eleven. I didn't say which day.", '열한 시까지 들어간다고 했어요. 무슨 요일인지는 안 정했고요.') },
  { when: (s) => s.hour < 24, line: tx("I'm buying tomorrow's breakfast. We'll see if it lasts.", '내일 아침으로 먹을 건데요. 그때까지 남아 있을지 모르겠어요.') },
  { when: (s) => s.buys('kimbap'), line: tx('I finally learned to open these without tearing the seaweed.', '이제야 김 안 찢고 삼각김밥을 뜯을 줄 알아요.') },
  { when: (s) => s.buys('milk'), line: tx('I still shake this before I drink it. My mum told me to once.', '아직도 이건 흔들어 마셔요. 어릴 때 엄마가 한 번 그러셨거든요.') },
  { when: (s) => s.buys('coffee') && s.hour >= 24, line: tx("This coffee's for the morning. That's getting awfully close.", '아침에 마실 커피인데 벌써 아침이 다 돼 가네요.') },
  { when: (s) => s.buys('dosirak'), line: tx('I always save the best side dish for last.', '전 제일 맛있는 반찬은 꼭 마지막에 먹어요.') },
  { when: (s) => s.buys('ramyeon', 'cup'), line: tx('I was going to cook tonight. This counts, right?', '오늘은 직접 해 먹으려고 했어요. 이것도 요리 맞죠?') },
  { when: (s) => s.buys('chicken') && s.buys('beer'), line: tx('Chicken and beer. My two oldest friends.', '치킨에 맥주. 제일 오래된 친구 둘이에요.') },
  { when: (s) => s.buys('chicken'), line: tx('Just one drumstick, I said. There are three in here.', '닭다리 하나만 먹으려고 했는데 세 개나 들었네요.') },
  { when: (s) => s.buys('skewer', 'gangjeong'), line: tx('I burn my tongue on the first bite every time. Worth it.', '첫입에 매번 혀를 데어요. 그래도 못 참죠.') },
  { when: (s) => s.buys('corndog'), line: tx("There's already ketchup on my sleeve, and I haven't taken a bite.", '아직 한 입도 안 먹었는데 소매에 케첩이 묻었어요.') },
  { when: (s) => s.shown('plants'), line: tx("That plant's grown a new leaf since I was here.", '저 화분에 그새 새잎이 하나 났네요.') },
  { when: (s) => s.shown('lights'), line: tx("I know I'm nearly home when I see those lights.", '저 불빛이 보이면 집에 다 왔구나 싶어요.') },
  { when: (s) => s.shown('photos'), line: tx('I know someone in those photos. We always miss the same bus.', '저 사진 속 분 알아요. 저랑 늘 같은 버스를 놓치거든요.') },
  { when: (s) => s.shown('catbed'), line: tx('That cat cushion looks better than my pillow.', '저 고양이 방석이 제 베개보다 좋아 보여요.') },
  { when: (s) => s.shown('bear'), line: tx('I bowed to that bear on my way in.', '들어오면서 저 곰한테 인사했어요.') },
  { when: (s) => s.shown('lanterns'), line: tx('Those lanterns make the window seats feel like a little restaurant.', '저 등이 있으니까 창가 자리가 작은 식당 같아요.') },
  { when: (s) => s.shown('neon'), line: tx('That neon sign talked me into another bowl yesterday.', '어제 저 네온사인 보고 진짜 한 그릇 더 먹었어요.') },
  { when: (s) => s.shown('fish'), line: tx('Which goldfish is Soup again?', '금붕어 중에 어느 쪽이 국물이었죠? 자꾸 헷갈려요.') },
  { when: (s) => s.cat, line: tx('I think the cat knows what time I get off work.', '저 고양이가 제 퇴근 시간을 아는 것 같아요.') },
]

/* ---------- Tomorrow ---------- */

/** What the morning paper would say about the next night. */
export function forecast(night: number): { title: Text; note: Text } {
  const plan = NIGHTS[night - 1]
  const season = plan ? undefined : seasonOf(night)
  if (season) return { title: SEASONS[season].title, note: SEASONS[season].intro }
  if (!plan) return { title: tx('An ordinary night', '평범한 밤'), note: tx('Nothing on the calendar. Those are often the good ones.', '달력에는 아무것도 없다. 그런 밤이 좋을 때가 많다.') }
  const who = [...new Set(plan.visits.map((v) => v.who))].map((id) => REGULARS[id].name)
  const rain = plan.rain ? tx('Rain is coming. ', '비 소식이 있어요. ') : tx('', '')
  return { title: plan.title, note: tx(`${rain.en}Likely to drop by: ${who.map((n) => n.en).join(', ')}.`, `${rain.ko}들를 것 같은 사람: ${who.map((n) => n.ko).join(', ')}`) }
}
