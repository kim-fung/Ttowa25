/** Every line the player can read exists in both languages. */
export interface Text { en: string; ko: string }
export const tx = (en: string, ko: string): Text => ({ en, ko })

export type Shape = 'triangle' | 'box' | 'can' | 'milk' | 'bottle' | 'bag'

export interface Product {
  id: string
  name: string
  ko: string
  price: number
  shape: Shape
  color: string
  accent: string
  fixture: 'cooler' | 'gondola'
}

export const PRODUCTS = [
  { id: 'kimbap', name: 'Triangle kimbap', ko: '삼각김밥', price: 1300, shape: 'triangle', color: '#f7f4ea', accent: '#1f3b2d', fixture: 'cooler' },
  { id: 'dosirak', name: 'Dosirak', ko: '도시락', price: 4800, shape: 'box', color: '#26211f', accent: '#e8a33d', fixture: 'cooler' },
  { id: 'milk', name: 'Banana milk', ko: '바나나우유', price: 1800, shape: 'milk', color: '#f6dc6b', accent: '#2f7d4a', fixture: 'cooler' },
  { id: 'coffee', name: 'Canned coffee', ko: '캔커피', price: 1500, shape: 'can', color: '#5a3826', accent: '#f0dcc0', fixture: 'cooler' },
  { id: 'ramyeon', name: 'Ramyeon', ko: '라면', price: 1700, shape: 'bag', color: '#d8322a', accent: '#ffd95a', fixture: 'gondola' },
  { id: 'chips', name: 'Shrimp chips', ko: '새우칩', price: 1700, shape: 'bag', color: '#f08a6c', accent: '#fff4e4', fixture: 'gondola' },
  { id: 'choco', name: 'Choco cake', ko: '초코케이크', price: 1200, shape: 'box', color: '#8c2f39', accent: '#fbe9c6', fixture: 'gondola' },
  { id: 'water', name: 'Barley tea', ko: '보리차', price: 1600, shape: 'bottle', color: '#b9793a', accent: '#fdf6e3', fixture: 'gondola' },
] as const satisfies readonly Product[]

export type ProductId = (typeof PRODUCTS)[number]['id']

export const product = (id: ProductId): Product => PRODUCTS.find((p) => p.id === id)!

export interface CustomerType {
  id: 'student' | 'taxi' | 'office'
  label: Text
  speed: number
  patience: number
  likes: ProductId[]
  staysChance: number
  cashChance: number
  hello: Text[]
  chat: Text[]
}

export const CUSTOMERS: CustomerType[] = [
  {
    id: 'student',
    label: tx('Exam student', '수험생'),
    speed: 1.5,
    patience: 1,
    likes: ['ramyeon', 'ramyeon', 'kimbap', 'milk', 'chips', 'coffee'],
    staysChance: 0.8,
    cashChance: 0.35,
    hello: [tx('Hi… is it still today?', '안녕하세요… 아직 오늘 맞죠?'), tx('One more chapter. After this.', '이것만 먹고 한 단원만 더 하려고요.')],
    chat: [
      tx("My mock exam's on Saturday. I've been reading the same page since nine.", '토요일이 모의고사인데 아홉 시부터 같은 페이지만 보고 있어요.'),
      tx('It is quieter here than the study room. Smells better too.', '독서실보다 여기가 더 조용해요. 냄새도 더 좋고요.'),
      tx('Do you ever sleep? I forgot what it feels like.', '잠은 주무세요? 전 자는 게 뭔지 까먹었어요.'),
      tx('Mum thinks I live at the library. I basically live here.', '엄마는 제가 도서관에 사는 줄 아세요. 사실 여기 사는데.'),
    ],
  },
  {
    id: 'taxi',
    label: tx('Taxi driver', '택시 기사님'),
    speed: 1.3,
    patience: 0.8,
    likes: ['coffee', 'coffee', 'kimbap', 'dosirak', 'water', 'ramyeon'],
    staysChance: 0.6,
    cashChance: 0.7,
    hello: [tx('Working hard tonight, eh?', '오늘도 고생이 많네.'), tx('Rain means fares. Coffee first.', '비 오면 손님이 많지. 그 전에 커피부터.')],
    chat: [
      tx('Drove a bride to the airport tonight. Still in the dress.', '오늘 신부를 공항까지 태워줬어. 드레스도 안 갈아입었더라고.'),
      tx('Twenty-two years of nights. The city is kinder at 3am.', '밤 운전만 22년이야. 새벽 세 시엔 이 도시도 좀 다정해.'),
      tx('My daughter says I should retire. Retire and do what?', '딸은 이제 그만두라는데, 그만두면 뭐 하나?'),
      tx('Best ramyeon is the one you eat while it rains.', '라면은 비 올 때 먹는 게 제일 맛있지.'),
    ],
  },
  {
    id: 'office',
    label: tx('Office worker', '직장인'),
    speed: 1.15,
    patience: 1.15,
    likes: ['ramyeon', 'water', 'choco', 'dosirak', 'milk', 'chips'],
    staysChance: 0.7,
    cashChance: 0.2,
    hello: [tx('Team dinner. Third round. I escaped.', '회식 3차에서 도망 나왔어요.'), tx('Do I look sober? Be honest.', '저 멀쩡해 보여요? 솔직하게요.')],
    chat: [
      tx('My boss sang four songs. Four. Nobody asked.', '부장님이 네 곡이나 부르셨어요. 아무도 안 시켰는데.'),
      tx('I missed the last train again. The first one is at 5:30.', '또 막차 놓쳤어요. 첫차는 다섯 시 반이래요.'),
      tx("Don't tell anyone, but I like it better here than the restaurant.", '비밀인데요, 회식 자리보다 여기가 더 좋아요.'),
      tx('Tomorrow I have a nine o’clock meeting. Today, I mean.', '내일 아홉 시에 회의 있어요. 아니, 오늘이네요.'),
    ],
  },
]

export const WON = (n: number) => `₩${n.toLocaleString('en-US')}`

export const CASH_KEYS = [5000, 1000, 500, 100] as const

export const RULES = {
  shiftSeconds: 360,
  shiftHours: 8,
  startHour: 22,
  lastEntryFraction: 0.9,
  overtimeSeconds: 40,
  shelfCapacity: 12,
  startStock: 6,
  boxSize: 6,
  wholesale: 0.55,
  waterMax: 4,
  cookSeconds: 9,
  eatSeconds: 20,
  startMood: 80,
}
