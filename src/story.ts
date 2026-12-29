import { CUSTOMERS, TAXI, tx, type CustomerType, type Model, type ProductId, type Text } from './data'

export type RegularId = 'minjae' | 'park' | 'sora'

export interface Reply { text: Text; warmth: number; answer: Text }
export interface Scene { lines: Text[]; replies: [Reply, Reply] }

export interface Regular {
  id: RegularId
  name: Text
  about: Text
  model: Model
  type: CustomerType
  order: ProductId[]
  greetings: Text[]
  scenes: Scene[]
  /** Shown after the fifth night, warm or distant depending on the replies chosen. */
  ending: { warm: Text; cool: Text }
}

const reply = (en: string, ko: string, warmth: number, aEn: string, aKo: string): Reply => ({ text: tx(en, ko), warmth, answer: tx(aEn, aKo) })

export const REGULARS: Record<RegularId, Regular> = {
  minjae: {
    id: 'minjae', name: tx('Minjae', '민재'), about: tx('Civil service exam student', '공무원 시험 준비생'), model: 'minjae', type: CUSTOMERS[2], order: ['ramyeon', 'milk'],
    greetings: [
      tx('Hi. Can I sit for a bit if I buy something?', '안녕하세요. 뭐 사면 좀 앉아 있어도 돼요?'),
      tx('Me again. Same as last time.', '또 저예요. 지난번이랑 같은 걸로요.'),
      tx('You remembered the banana milk, right?', '바나나우유 기억하시죠?'),
      tx('Results come out at nine. I came here instead of sleeping.', '아홉 시에 결과가 나와요. 잠 대신 여기로 왔어요.'),
    ],
    scenes: [
      {
        lines: [tx("It's my third try at the civil service exam.", '공무원 시험, 이번이 세 번째예요.'), tx('My mum thinks it is my second.', '엄마는 두 번째인 줄 아세요.')],
        replies: [
          reply('Eat first. Worry after.', '일단 먹고, 걱정은 나중에요.', 2, "…That's the best advice I've had all month.", '…이번 달에 들은 말 중에 제일 좋네요.'),
          reply('Maybe you should tell her.', '어머니께 말씀드리는 게 어때요?', 1, 'Yeah. Maybe. After this bowl.', '네. 아마도요. 이것만 먹고요.'),
        ],
      },
      {
        lines: [tx('The exam is this weekend.', '시험이 이번 주말이에요.'), tx('I walked past the study room and my feet came here.', '독서실로 가려고 했는데 발이 이쪽으로 왔어요.')],
        replies: [
          reply('This seat is yours until six.', '여섯 시까지 이 자리는 민재 씨 거예요.', 2, 'Then I will read one more chapter. Here.', '그럼 여기서 한 단원만 더 볼게요.'),
          reply('Your feet are not taking the exam.', '시험은 발이 보는 게 아니잖아요.', 1, 'Ha. My feet might do better.', '하하. 발이 더 잘 볼지도 몰라요.'),
        ],
      },
      {
        lines: [tx('It is over. I left two questions blank.', '끝났어요. 두 문제는 못 풀었어요.'), tx('I told my mum everything. She just asked if I had eaten.', '엄마한테 다 말했어요. 밥은 먹었냐고만 하시더라고요.')],
        replies: [
          reply('She sounds like she knew.', '어머니는 이미 알고 계셨나 봐요.', 2, 'I think she did. The whole time.', '그런 것 같아요. 처음부터요.'),
          reply('Two questions is not many.', '두 문제면 별로 안 많네요.', 1, 'You say that like you are grading it.', '채점하시는 분처럼 말씀하시네요.'),
        ],
      },
      {
        lines: [tx('Whatever the list says at nine, I wanted to say this first.', '아홉 시에 결과가 어떻든, 이 말부터 하고 싶었어요.'), tx('I studied better in here than anywhere else.', '여기서 공부가 제일 잘됐어요.')],
        replies: [
          reply('Come back and tell me. Either way.', '어떻게 되든 와서 알려 줘요.', 2, 'Either way. I promise.', '어떻게 되든요. 약속해요.'),
          reply('Go home and sleep a little.', '집에 가서 눈 좀 붙여요.', 1, 'Okay. Just a little.', '네. 조금만요.'),
        ],
      },
    ],
    ending: {
      warm: tx('At 9:04 a photo arrives on the store phone: a pass list, one name circled. "See you tonight. Banana milk is on me."', '9시 4분, 가게 휴대폰으로 사진 한 장이 왔다. 합격자 명단, 동그라미 친 이름 하나. "오늘 밤에 봐요. 바나나우유는 제가 살게요."'),
      cool: tx('Minjae passed. You hear it from Mr. Park.', '민재는 합격했다. 소식은 박 기사님에게 들었다.'),
    },
  },
  park: {
    id: 'park', name: tx('Mr. Park', '박 기사님'), about: tx('Night taxi driver, 22 years', '22년째 밤을 달리는 택시 기사'), model: 'park', type: TAXI, order: ['coffee', 'kimbap'],
    greetings: [
      tx('Rain means fares. Coffee first, though.', '비 오면 손님이 많지. 그래도 커피가 먼저야.'),
      tx('Still standing? Good. Me too.', '아직 서 있네? 좋아. 나도 그래.'),
      tx('One coffee. For the road, as they say.', '커피 하나. 가는 길에 마시게.'),
    ],
    scenes: [
      {
        lines: [tx('Twenty-two years of nights.', '밤 운전만 22년이야.'), tx('My daughter wants me to stop. Stop and do what?', '딸은 그만두라는데, 그만두고 뭘 하나?')],
        replies: [
          reply('What did you want to do before?', '그전에는 뭐가 하고 싶으셨어요?', 2, '…Bake bread. Do not laugh.', '…빵 굽는 거. 웃지 마.'),
          reply('She worries about you.', '따님이 걱정하시는 거죠.', 1, 'She does. She gets that from her mother.', '그렇지. 엄마를 닮아서.'),
        ],
      },
      {
        lines: [tx('I bought flour today. First time in my life.', '오늘 밀가루를 샀어. 태어나서 처음으로.'), tx('The bread came out like a roof tile.', '빵이 기왓장처럼 나왔더라고.')],
        replies: [
          reply('Bring me the next one.', '다음 건 저한테 가져오세요.', 2, 'You are braver than my family.', '우리 가족보다 용감하구먼.'),
          reply('Every roof needs tiles.', '지붕에는 기왓장도 필요하죠.', 1, 'Ha! I will put it on the car.', '하하! 차 지붕에 올려야겠네.'),
        ],
      },
      {
        lines: [tx('Last fare tonight was my daughter. She did not know it was my cab.', '오늘 마지막 손님이 딸이었어. 내 차인 줄도 모르고 탔더라고.'), tx('We talked the whole way. I think I will drive days from spring.', '가는 내내 얘기했지. 봄부터는 낮에만 몰아 볼까 해.')],
        replies: [
          reply('And the mornings for bread?', '그럼 아침에는 빵을 굽고요?', 2, 'Mornings for bread. You said it, not me.', '아침엔 빵. 내가 아니라 자네가 한 말이야.'),
          reply('The night will miss you.', '밤이 허전하겠어요.', 1, 'The night has you.', '밤에는 자네가 있잖아.'),
        ],
      },
    ],
    ending: {
      warm: tx('A paper bag hangs on the door at six. Inside: a warm loaf, slightly crooked, and a note. "Not a roof tile."', '여섯 시, 문고리에 종이봉투가 걸려 있다. 안에는 따뜻하고 조금 삐뚤어진 빵과 쪽지 한 장. "이번엔 기왓장 아님."'),
      cool: tx('Mr. Park honks twice as he passes. Spring is close.', '박 기사님이 지나가며 경적을 두 번 울린다. 봄이 가깝다.'),
    },
  },
  sora: {
    id: 'sora', name: tx('Sora', '소라'), about: tx('Assistant manager, last to leave the office', '늘 마지막으로 퇴근하는 대리'), model: 'sora', type: CUSTOMERS[0], order: ['cup', 'tea'],
    greetings: [
      tx('Is anywhere else open? No? Then you are my favourite.', '다른 데는 다 닫았죠? 그럼 여기가 제 단골이에요.'),
      tx('Do not ask what time I left the office.', '몇 시에 퇴근했는지는 묻지 마세요.'),
      tx('I left at six today. Six! I came at midnight anyway.', '오늘 여섯 시에 퇴근했어요. 여섯 시요! 그런데도 이 시간에 왔네요.'),
    ],
    scenes: [
      {
        lines: [tx('I ate dinner at my desk four nights this week.', '이번 주에 나흘이나 자리에서 저녁을 먹었어요.'), tx('This is the first meal I have sat down for.', '제대로 앉아서 먹는 건 이게 처음이에요.')],
        replies: [
          reply('Take your time. No one is waiting.', '천천히 드세요. 아무도 안 기다려요.', 2, 'You have no idea how nice that sounds.', '그 말이 얼마나 좋은지 모르실 거예요.'),
          reply('What do you do there so late?', '그 시간까지 무슨 일을 하세요?', 1, 'I make slides about making fewer slides.', '발표 자료를 줄이자는 발표 자료를 만들어요.'),
        ],
      },
      {
        lines: [tx('I wrote a resignation letter on the back of a receipt.', '영수증 뒤에 사직서를 썼어요.'), tx('Your receipt, actually.', '사실 여기 영수증이에요.')],
        replies: [
          reply('Keep it. You will know when.', '갖고 계세요. 때가 되면 알 거예요.', 2, 'It fits in my phone case. Look.', '휴대폰 케이스에 딱 들어가요. 보세요.'),
          reply('Did it feel good to write?', '쓰니까 시원하던가요?', 1, 'Better than the ramyeon. Sorry.', '라면보다요. 죄송해요.'),
        ],
      },
      {
        lines: [tx('I handed it in. My boss asked for it in a slide.', '냈어요. 부장님이 발표 자료로 달래요.'), tx('I start somewhere smaller next month. It has windows.', '다음 달부터 작은 회사로 가요. 창문이 있대요.')],
        replies: [
          reply('Then this one is a celebration.', '그럼 오늘은 축하 자리네요.', 2, 'Cheers. With barley tea.', '건배해요. 보리차로.'),
          reply('We have windows too.', '여기도 창문은 있는데요.', 1, 'I know. That is where I got the idea.', '알아요. 여기서 생각한 거예요.'),
        ],
      },
    ],
    ending: {
      warm: tx('Sora leaves a receipt on the counter. On the back: "Resigned from cup noodles at my desk. Not from this seat."', '소라가 계산대에 영수증을 두고 갔다. 뒷면에는 "자리에서 먹는 컵라면은 그만둡니다. 이 자리는 안 그만둬요."'),
      cool: tx('Sora waves through the window on her way to the first train.', '소라가 첫차를 타러 가며 창밖에서 손을 흔든다.'),
    },
  },
}

export type EventId = 'rush' | 'blackout' | 'cat' | 'expiry' | 'delivery'

export interface Night {
  title: Text
  intro: Text
  rain: boolean
  parcels: boolean
  alcohol: boolean
  events: { at: number; id: EventId }[]
  /** Each visit plays the next scene the player has not seen, so none are skipped. */
  visits: { at: number; who: RegularId }[]
}

export const NIGHTS: Night[] = [
  {
    title: tx('The keys', '열쇠'), intro: tx('The day manager leaves you the keys and a sticky note: "You will be fine."', '낮 근무 점장님이 열쇠와 쪽지를 남겼다. "잘할 수 있을 거예요."'),
    rain: false, parcels: false, alcohol: false, events: [], visits: [{ at: 0.3, who: 'minjae' }],
  },
  {
    title: tx('Rain', '비 오는 밤'), intro: tx('It will rain until morning. Watch the floor by the door, and take parcels at the till.', '아침까지 비가 온다. 문 앞 바닥을 조심하고, 계산대에서 택배도 받아 주세요.'),
    rain: true, parcels: true, alcohol: false, events: [{ at: 0.32, id: 'cat' }, { at: 0.5, id: 'expiry' }], visits: [{ at: 0.18, who: 'park' }, { at: 0.58, who: 'minjae' }],
  },
  {
    title: tx('Payday', '월급날'), intro: tx('Payday means dinners, and dinners end here. Check ID for soju and beer.', '월급날엔 회식이 많고, 회식은 여기서 끝난다. 소주와 맥주는 신분증을 확인하세요.'),
    rain: false, parcels: true, alcohol: true, events: [{ at: 0.2, id: 'rush' }, { at: 0.48, id: 'expiry' }, { at: 0.72, id: 'delivery' }], visits: [{ at: 0.36, who: 'sora' }, { at: 0.62, who: 'park' }],
  },
  {
    title: tx('Old wiring', '낡은 배선'), intro: tx('The lights flickered all day. The breaker is in the storeroom, by the door.', '낮부터 불이 깜빡였다. 차단기는 창고 문 옆에 있다.'),
    rain: true, parcels: true, alcohol: true, events: [{ at: 0.42, id: 'blackout' }, { at: 0.55, id: 'expiry' }, { at: 0.72, id: 'delivery' }], visits: [{ at: 0.2, who: 'minjae' }, { at: 0.6, who: 'sora' }],
  },
  {
    title: tx('Until six', '여섯 시까지'), intro: tx('Your fifth night. Everyone seems to be coming by.', '다섯 번째 밤. 다들 들를 모양이다.'),
    rain: false, parcels: true, alcohol: true, events: [{ at: 0.3, id: 'rush' }, { at: 0.5, id: 'expiry' }, { at: 0.72, id: 'delivery' }],
    visits: [{ at: 0.15, who: 'park' }, { at: 0.42, who: 'sora' }, { at: 0.64, who: 'minjae' }],
  },
]

/** After the story, nights are drawn at random and the regulars drop in to eat. */
export function freeNight(n: number, rng: () => number): Night {
  const extra: EventId = rng() < 0.5 ? 'rush' : 'blackout'
  return {
    title: tx(`Night ${n}`, `${n}번째 밤`), intro: tx('No story tonight. Just the store, the street and you.', '오늘은 별일 없는 밤. 가게와 거리, 그리고 당신뿐.'),
    rain: rng() < 0.4, parcels: true, alcohol: true,
    events: [{ at: 0.2 + rng() * 0.2, id: extra }, { at: 0.5, id: 'expiry' }, { at: 0.72, id: 'delivery' }], visits: [],
  }
}

export const nightPlan = (n: number, rng: () => number) => NIGHTS[n - 1] ?? freeNight(n, rng)

export type StepId = 'scan' | 'pay' | 'box' | 'stock' | 'water' | 'wipe'
export const TUTORIAL: { id: StepId; text: Text }[] = [
  { id: 'scan', text: tx('Someone is coming to the till. Look at each item on the counter and press E to scan it.', '손님이 계산대로 와요. 계산대 위 상품을 하나씩 보고 E를 눌러 스캔하세요.') },
  { id: 'pay', text: tx('Take the payment. For cards, look at the card reader and press E. For cash, count the change with keys 1–4, then Enter.', '결제를 받으세요. 카드는 단말기를 보고 E, 현금은 1–4로 거스름돈을 세고 Enter를 누르세요.') },
  { id: 'box', text: tx('Choco cake is almost gone. The storeroom is through the back-left doorway. Take a box of it.', '초코케이크가 거의 다 떨어졌어요. 왼쪽 뒤 창고에서 초코케이크 상자를 가져오세요.') },
  { id: 'stock', text: tx('Carry it to the choco cake shelf and hold E to fill it.', '초코케이크 진열대로 가서 E를 길게 눌러 채우세요.') },
  { id: 'water', text: tx('The ramyeon cooker is low on water. Hold E on the white tank to refill it.', '라면 조리기 물이 부족해요. 하얀 물통을 보고 E를 길게 눌러 채우세요.') },
  { id: 'wipe', text: tx('Someone left a mess at the window seats. Hold E to clear it.', '창가 자리에 치울 것이 있어요. E를 길게 눌러 치우세요.') },
]
