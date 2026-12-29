/** Every line the player can read exists in both languages. */
export interface Text { en: string; ko: string }
export const tx = (en: string, ko: string): Text => ({ en, ko })

export type Pack = 'onigiri' | 'tray' | 'wedge' | 'milk' | 'can' | 'tallcan' | 'pet' | 'soju' | 'pouch' | 'cup' | 'carton' | 'bun' | 'flat'
export type Fixture = 'cooler' | 'fridge' | 'library' | 'gondolaA' | 'gondolaB'
export type Art = 'noodles' | 'chips' | 'corn' | 'gummy' | 'seaweed' | 'bread' | 'cake' | 'coffee' | 'barley' | 'hops' | 'none'

/** Variants only change the packaging. Rules, price and stock are per product. */
export interface Variant { ko: string; en: string; color: string; accent: string }

export interface Product {
  id: string
  name: string
  ko: string
  price: number
  pack: Pack
  art: Art
  fixture: Fixture
  variants: readonly Variant[]
  fresh?: boolean
  adult?: boolean
}

const v = (ko: string, en: string, color: string, accent: string): Variant => ({ ko, en, color, accent })

export const PRODUCTS = [
  { id: 'kimbap', name: 'Triangle kimbap', ko: '삼각김밥', price: 1300, pack: 'onigiri', art: 'none', fixture: 'cooler', fresh: true,
    variants: [v('참치마요', 'Tuna mayo', '#2f6fb3', '#ffffff'), v('전주비빔', 'Bibim', '#c8322b', '#ffe08a'), v('불고기', 'Bulgogi', '#7a4a24', '#ffe9c4')] },
  { id: 'dosirak', name: 'Dosirak', ko: '도시락', price: 4800, pack: 'tray', art: 'none', fixture: 'cooler', fresh: true,
    variants: [v('든든한상', 'Full table', '#b8322a', '#fff3dc'), v('제육정식', 'Spicy pork', '#2b2523', '#f0b64a')] },
  { id: 'sandwich', name: 'Sandwich', ko: '샌드위치', price: 2900, pack: 'wedge', art: 'none', fixture: 'cooler', fresh: true,
    variants: [v('햄에그', 'Ham & egg', '#3d8a4e', '#ffffff'), v('딸기크림', 'Strawberry', '#e4788e', '#ffffff')] },
  { id: 'milk', name: 'Banana milk', ko: '바나나우유', price: 1800, pack: 'milk', art: 'none', fixture: 'cooler',
    variants: [v('바나나우유', 'Banana milk', '#f3e6a4', '#2c7a45'), v('딸기우유', 'Strawberry milk', '#f3c3c8', '#c0303c'), v('멜론우유', 'Melon milk', '#d3e6b8', '#3b8a3e')] },
  { id: 'coffee', name: 'Canned coffee', ko: '캔커피', price: 1500, pack: 'can', art: 'coffee', fixture: 'fridge',
    variants: [v('블랙', 'Black', '#1d1a19', '#d9b26a'), v('라떼', 'Latte', '#b98c5e', '#fff6e6')] },
  { id: 'tea', name: 'Barley tea', ko: '보리차', price: 1600, pack: 'pet', art: 'barley', fixture: 'fridge',
    variants: [v('보리차', 'Barley tea', '#8a4d1c', '#f7e3b5'), v('옥수수차', 'Corn tea', '#c08a24', '#fff4cf')] },
  { id: 'soju', name: 'Soju', ko: '소주', price: 1900, pack: 'soju', art: 'none', fixture: 'fridge', adult: true,
    variants: [v('새벽이슬', 'Dawn dew', '#1f6b3a', '#eef6e4')] },
  { id: 'beer', name: 'Beer', ko: '맥주', price: 2800, pack: 'tallcan', art: 'hops', fixture: 'fridge', adult: true,
    variants: [v('한강라거', 'Hangang lager', '#d9dde0', '#1f4c8f'), v('골목에일', 'Alley ale', '#c9862b', '#2a1a0e')] },
  { id: 'ramyeon', name: 'Ramyeon', ko: '라면', price: 1700, pack: 'pouch', art: 'noodles', fixture: 'library',
    variants: [v('매운라면', 'Hot', '#c81f1f', '#ffd84d'), v('순한라면', 'Mild', '#e8801c', '#fff1c9'), v('해물라면', 'Seafood', '#1d5fa8', '#ffe27a'), v('짜장라면', 'Jjajang', '#2a211d', '#f0c23c'),
      v('로제라면', 'Rosé', '#ee8fa6', '#fff4ee'), v('치즈라면', 'Cheese', '#f5c521', '#a3271a'), v('들깨라면', 'Perilla', '#5f8f3a', '#fff6d8'), v('사골라면', 'Beef bone', '#ece6d8', '#8a2a1c'),
      v('카레라면', 'Curry', '#d99a12', '#4a1f08'), v('미역라면', 'Seaweed', '#1f7f78', '#fdf3cf'), v('불라면', 'Fire', '#17120f', '#ff4a2a'), v('마늘라면', 'Garlic', '#6b3f96', '#ffe9a8')] },
  { id: 'cup', name: 'Cup noodles', ko: '컵라면', price: 1500, pack: 'cup', art: 'noodles', fixture: 'library',
    variants: [v('김치사발', 'Kimchi bowl', '#d23a26', '#fff0d0'), v('우동컵', 'Udon cup', '#e9e2cf', '#1f4f8a'), v('불닭컵', 'Fire chicken', '#191513', '#ff5a2a'), v('새우탕', 'Shrimp cup', '#2f7fb8', '#fff3c4'), v('육개장컵', 'Beef cup', '#8f1d18', '#ffd98a'), v('크림컵', 'Cream cup', '#f0c9d0', '#8a2440')] },
  { id: 'choco', name: 'Choco cake', ko: '초코케이크', price: 1200, pack: 'carton', art: 'cake', fixture: 'gondolaA',
    variants: [v('초코케이크', 'Choco cake', '#a3202b', '#ffe9b8'), v('말차케이크', 'Matcha cake', '#3e6b34', '#fff3cf')] },
  { id: 'bread', name: 'Cream bread', ko: '크림빵', price: 1600, pack: 'bun', art: 'bread', fixture: 'gondolaA',
    variants: [v('크림빵', 'Cream bread', '#f4ead2', '#b5542a'), v('단팥빵', 'Red bean', '#e9d2b4', '#6b2430')] },
  { id: 'chips', name: 'Shrimp chips', ko: '새우칩', price: 1700, pack: 'pouch', art: 'chips', fixture: 'gondolaB',
    variants: [v('새우칩', 'Shrimp', '#e2532f', '#fff1dd'), v('매운새우', 'Hot shrimp', '#8f1622', '#ffcf4a')] },
  { id: 'corn', name: 'Corn snack', ko: '콘스낵', price: 1500, pack: 'pouch', art: 'corn', fixture: 'gondolaB',
    variants: [v('군옥수수', 'Roast corn', '#f2b01e', '#7a2a12'), v('허니버터', 'Honey butter', '#f6d24a', '#6b3a12'), v('치즈콘', 'Cheese corn', '#2f7fb8', '#ffe066')] },
  { id: 'jelly', name: 'Fruit jelly', ko: '과일젤리', price: 1200, pack: 'pouch', art: 'gummy', fixture: 'gondolaB',
    variants: [v('포도젤리', 'Grape', '#5b3a86', '#e9f7c9'), v('복숭아젤리', 'Peach', '#f08f8a', '#fff6ea'), v('청사과젤리', 'Green apple', '#4f9e3a', '#fbffe0')] },
  { id: 'seaweed', name: 'Roasted seaweed', ko: '구운김', price: 1400, pack: 'flat', art: 'seaweed', fixture: 'gondolaB',
    variants: [v('구운김', 'Roasted', '#1f4a33', '#f2dfa0'), v('김치김', 'Kimchi', '#9c2a22', '#ffe6a8')] },
] as const satisfies readonly Product[]

export type ProductId = (typeof PRODUCTS)[number]['id']
const BY_ID = new Map<string, Product>(PRODUCTS.map((p) => [p.id, p]))
export const product = (id: ProductId): Product => BY_ID.get(id)!
export const FRESH = PRODUCTS.filter((p) => 'fresh' in p).map((p) => p.id)

export type Model = 'minjae' | 'park' | 'sora' | 'suit' | 'dress' | 'blazer' | 'knit' | 'tee'

export interface CustomerType {
  id: 'office' | 'neighbour' | 'student' | 'taxi'
  label: Text
  models: Model[]
  speed: number
  patience: number
  likes: ProductId[]
  staysChance: number
  cashChance: number
  young: boolean
  hello: Text[]
  chat: Text[]
}

export const CUSTOMERS: CustomerType[] = [
  {
    id: 'office', label: tx('Office worker', '직장인'), models: ['suit', 'blazer'], speed: 1.2, patience: 1.1, young: false,
    likes: ['ramyeon', 'tea', 'choco', 'dosirak', 'milk', 'beer', 'soju', 'coffee'], staysChance: 0.7, cashChance: 0.2,
    hello: [tx('Team dinner. Third round. I escaped.', '회식 3차에서 도망 나왔어요.'), tx('Do I look sober? Be honest.', '저 멀쩡해 보여요? 솔직하게요.'), tx('Just these, please.', '이것만 주세요.')],
    chat: [
      tx('My boss sang four songs. Four. Nobody asked.', '부장님이 네 곡이나 부르셨어요. 아무도 안 시켰는데.'),
      tx('I missed the last train again. The first one is at 5:30.', '또 막차 놓쳤어요. 첫차는 다섯 시 반이래요.'),
      tx("Don't tell anyone, but I like it better here than the restaurant.", '비밀인데요, 회식 자리보다 여기가 더 좋아요.'),
    ],
  },
  {
    id: 'neighbour', label: tx('Neighbour', '동네 주민'), models: ['knit', 'dress'], speed: 1.15, patience: 1, young: true,
    likes: ['sandwich', 'milk', 'bread', 'seaweed', 'tea', 'cup', 'jelly', 'beer'], staysChance: 0.45, cashChance: 0.35,
    hello: [tx("Couldn't sleep. Is it always this bright in here?", '잠이 안 와서요. 여긴 항상 이렇게 밝아요?'), tx('Oh good, you are open.', '다행이다, 열려 있네요.')],
    chat: [
      tx('My upstairs neighbour is learning the drums. At midnight.', '윗집이 드럼을 배우나 봐요. 자정에요.'),
      tx('I tell myself I come for milk. I come for the light.', '우유 사러 온다고는 하는데, 사실 이 불빛이 좋아서 와요.'),
      tx('This corner used to be a stationery shop. I bought my first pen here.', '여기 예전엔 문방구였어요. 첫 볼펜을 여기서 샀는데.'),
    ],
  },
  {
    id: 'student', label: tx('Student', '대학생'), models: ['tee'], speed: 1.45, patience: 0.95, young: true,
    likes: ['cup', 'ramyeon', 'kimbap', 'chips', 'corn', 'beer', 'soju', 'coffee'], staysChance: 0.8, cashChance: 0.3,
    hello: [tx('Hi… is it still today?', '안녕하세요… 아직 오늘 맞죠?'), tx('Group project. Send help.', '조별 과제예요. 살려 주세요.')],
    chat: [
      tx("I've been reading the same page since nine.", '아홉 시부터 같은 페이지만 보고 있어요.'),
      tx('Do you ever sleep? I forgot what it feels like.', '잠은 주무세요? 전 자는 게 뭔지 까먹었어요.'),
      tx('Four people in the group. One is a bear emoji who never replies.', '조원이 네 명인데 한 명은 답장 없는 곰 이모티콘이에요.'),
    ],
  },
]

export const TAXI: CustomerType = {
  id: 'taxi', label: tx('Taxi driver', '택시 기사님'), models: ['park'], speed: 1.15, patience: 0.9, young: false,
  likes: ['coffee', 'kimbap', 'dosirak', 'tea', 'ramyeon'], staysChance: 1, cashChance: 0.7,
  hello: [tx('Working hard tonight, eh?', '오늘도 고생이 많네.')], chat: [],
}

export type UpgradeId = 'tank' | 'burner' | 'table' | 'trolley' | 'speaker' | 'sign'
export const UPGRADES: { id: UpgradeId; name: Text; note: Text; price: number }[] = [
  { id: 'tank', name: tx('Bigger water tank', '대용량 물통'), note: tx('The cooker holds 8 servings instead of 4.', '조리기 물이 4인분에서 8인분으로 늘어나요.'), price: 20000 },
  { id: 'trolley', name: tx('Double boxes', '두 배 상자'), note: tx('Each stock box holds 10 items instead of 6.', '상자 하나에 6개 대신 10개가 들어 있어요.'), price: 25000 },
  { id: 'speaker', name: tx('Soft music', '잔잔한 음악'), note: tx('People wait 25% longer before losing patience.', '손님들이 25% 더 오래 기다려 줘요.'), price: 25000 },
  { id: 'burner', name: tx('Induction burners', '인덕션 화구'), note: tx('Ramyeon cooks in 6 seconds instead of 9.', '라면이 9초 대신 6초 만에 끓어요.'), price: 30000 },
  { id: 'table', name: tx('Second outdoor table', '야외 테이블 추가'), note: tx('Two more seats under a parasol.', '파라솔 아래 두 자리가 더 생겨요.'), price: 35000 },
  { id: 'sign', name: tx('Brighter sign', '더 밝은 간판'), note: tx('About a quarter more customers.', '손님이 4분의 1쯤 늘어나요.'), price: 40000 },
]

export const WON = (n: number) => `${n < 0 ? '−' : ''}₩${Math.abs(n).toLocaleString('en-US')}`

export const CASH_KEYS = [5000, 1000, 500, 100] as const

export const RULES = {
  shiftSeconds: 360,
  shiftHours: 8,
  startHour: 22,
  lastEntryFraction: 0.9,
  overtimeSeconds: 40,
  shelfCapacity: 12,
  startStock: 8,
  boxSize: 6,
  wholesale: 0.5,
  waterMax: 4,
  cookSeconds: 9,
  eatSeconds: 22,
  startMood: 80,
  parcelFee: 3500,
  /** Alcohol may be sold from 1 January of the year someone turns 19. */
  gameYear: 2026,
  adultAge: 19,
  underageFine: 20000,
  deliveryBonus: 12000,
}
export const BORN_BY = RULES.gameYear - RULES.adultAge
