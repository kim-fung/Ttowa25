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
  label: string
  speed: number
  patience: number
  likes: ProductId[]
  staysChance: number
  cashChance: number
  hello: string[]
  chat: string[]
}

export const CUSTOMERS: CustomerType[] = [
  {
    id: 'student',
    label: 'Exam student',
    speed: 1.5,
    patience: 1,
    likes: ['ramyeon', 'ramyeon', 'kimbap', 'milk', 'chips', 'coffee'],
    staysChance: 0.8,
    cashChance: 0.35,
    hello: ['Hi… is it still today?', 'One more chapter. After this.'],
    chat: [
      "My mock exam's on Saturday. I've been reading the same page since nine.",
      'It is quieter here than the study room. Smells better too.',
      'Do you ever sleep? I forgot what it feels like.',
      'Mum thinks I live at the library. I basically live here.',
    ],
  },
  {
    id: 'taxi',
    label: 'Taxi driver',
    speed: 1.3,
    patience: 0.8,
    likes: ['coffee', 'coffee', 'kimbap', 'dosirak', 'water', 'ramyeon'],
    staysChance: 0.6,
    cashChance: 0.7,
    hello: ['Working hard tonight, eh?', 'Rain means fares. Coffee first.'],
    chat: [
      'Drove a bride to the airport tonight. Still in the dress.',
      'Twenty-two years of nights. The city is kinder at 3am.',
      'My daughter says I should retire. Retire and do what?',
      'Best ramyeon is the one you eat while it rains.',
    ],
  },
  {
    id: 'office',
    label: 'Office worker',
    speed: 1.15,
    patience: 1.15,
    likes: ['ramyeon', 'water', 'choco', 'dosirak', 'milk', 'chips'],
    staysChance: 0.7,
    cashChance: 0.2,
    hello: ['Team dinner. Third round. I escaped.', 'Do I look sober? Be honest.'],
    chat: [
      'My boss sang four songs. Four. Nobody asked.',
      'I missed the last train again. The first one is at 5:30.',
      "Don't tell anyone, but I like it better here than the restaurant.",
      'Tomorrow I have a nine o’clock meeting. Today, I mean.',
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
