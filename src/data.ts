/** Every line the player can read exists in both languages. */
export interface Text { en: string; ko: string }
export const tx = (en: string, ko: string): Text => ({ en, ko })

export type Pack = 'onigiri' | 'tray' | 'wedge' | 'milk' | 'can' | 'tallcan' | 'pet' | 'soju' | 'pouch' | 'cup' | 'carton' | 'bun' | 'flat' | 'steamed' | 'bucket' | 'bites' | 'skewer' | 'corndog'
export type Fixture = 'cooler' | 'fridge' | 'library' | 'gondolaA' | 'gondolaB' | 'gondolaC' | 'aisle' | 'rack' | 'steamer' | 'hot' | 'hotLow'
export type Art = 'noodles' | 'chips' | 'corn' | 'gummy' | 'seaweed' | 'bread' | 'cake' | 'coffee' | 'barley' | 'hops' | 'citrus' | 'root' | 'candy' | 'none'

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
  /** One-off cost of stocking it. Anything without one is on sale from the first night. */
  unlock?: number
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
  { id: 'yakgwa', name: 'Honey yakgwa', ko: '꿀약과', price: 2200, pack: 'carton', art: 'cake', fixture: 'gondolaC', unlock: 18000,
    variants: [v('꿀약과', 'Honey yakgwa', '#a8641f', '#fff0c9'), v('인삼약과', 'Ginseng yakgwa', '#7d1420', '#f3cf7a')] },
  { id: 'sweet', name: 'Sweet potato chips', ko: '고구마칩', price: 1900, pack: 'pouch', art: 'chips', fixture: 'gondolaC', unlock: 22000,
    variants: [v('고구마칩', 'Sweet potato', '#7a3d74', '#ffd98a'), v('자색칩', 'Purple potato', '#4b2f7f', '#f3d9ff')] },
  { id: 'warmer', name: 'Hand warmer', ko: '손난로', price: 1000, pack: 'flat', art: 'none', fixture: 'gondolaC', unlock: 15000,
    variants: [v('손난로', 'Hand warmer', '#e2532f', '#ffe9a8'), v('곰손난로', 'Bear warmer', '#8a5a34', '#ffe7b5')] },
  { id: 'figure', name: 'Mystery figure', ko: '랜덤피규어', price: 5900, pack: 'carton', art: 'none', fixture: 'gondolaC', unlock: 40000,
    variants: [v('밤고양이', 'Night cats', '#2f3f86', '#ffe45c'), v('라면친구들', 'Noodle pals', '#e4788e', '#fffbe6')] },
  { id: 'steamed', name: 'Steamed bun', ko: '찐빵', price: 1300, pack: 'steamed', art: 'none', fixture: 'steamer',
    variants: [v('단팥찐빵', 'Red bean', '#fbf6ea', '#6b2430'), v('야채찐빵', 'Vegetable', '#f0ecd2', '#5f8f3a'), v('피자찐빵', 'Pizza', '#f6d2a8', '#c8482a')] },
  { id: 'chicken', name: 'Fried chicken', ko: '치킨', price: 2500, pack: 'bucket', art: 'none', fixture: 'hot',
    variants: [v('후라이드', 'Crispy', '#c8322b', '#fff6e0'), v('양념치킨', 'Spicy glazed', '#f0b429', '#7d1a12')] },
  { id: 'skewer', name: 'Chicken skewer', ko: '닭꼬치', price: 2300, pack: 'skewer', art: 'none', fixture: 'hot',
    variants: [v('소금구이', 'Salted', '#2f6b52', '#fff3d0'), v('매운양념', 'Hot sauce', '#a3201a', '#ffd75a')] },
  { id: 'gangjeong', name: 'Sweet chicken bites', ko: '닭강정', price: 2900, pack: 'bites', art: 'none', fixture: 'hotLow',
    variants: [v('달콤강정', 'Sweet', '#e2532f', '#fff3d6'), v('간장마늘', 'Soy garlic', '#33363f', '#f3cf7a')] },
  { id: 'corndog', name: 'Corn dog', ko: '핫도그', price: 2000, pack: 'corndog', art: 'none', fixture: 'hotLow',
    variants: [v('모짜핫도그', 'Mozzarella', '#f2c230', '#8f1d18'), v('감자핫도그', 'Potato', '#2f6fb3', '#fff6d8')] },
  { id: 'vitamin', name: 'Vitamin C', ko: '비타민C', price: 2000, pack: 'carton', art: 'citrus', fixture: 'rack',
    variants: [v('비타민C', 'Vitamin C', '#f3a51f', '#ffffff')] },
  { id: 'ginseng', name: 'Red ginseng', ko: '홍삼스틱', price: 3500, pack: 'carton', art: 'root', fixture: 'rack',
    variants: [v('홍삼스틱', 'Red ginseng', '#7d1420', '#f3cf7a')] },
  { id: 'berry', name: 'Strawberry jelly', ko: '딸기젤리', price: 1500, pack: 'pouch', art: 'gummy', fixture: 'rack',
    variants: [v('딸기젤리', 'Strawberry', '#e0425c', '#fff0ee')] },
  { id: 'pumpkin', name: 'Pumpkin chips', ko: '단호박칩', price: 1900, pack: 'pouch', art: 'chips', fixture: 'rack',
    variants: [v('단호박칩', 'Pumpkin', '#c96a1c', '#fff0c2')] },
  { id: 'mint', name: 'Mint candy', ko: '박하사탕', price: 1200, pack: 'carton', art: 'candy', fixture: 'aisle',
    variants: [v('박하사탕', 'Mint candy', '#4fb3a5', '#ffffff')] },
  { id: 'onion', name: 'Onion rings', ko: '양파과자', price: 1500, pack: 'pouch', art: 'corn', fixture: 'aisle',
    variants: [v('양파과자', 'Onion', '#e7b43a', '#7a2f10')] },
  { id: 'potato', name: 'Potato chips', ko: '감자칩', price: 1700, pack: 'pouch', art: 'chips', fixture: 'aisle',
    variants: [v('감자칩', 'Salted', '#3f8f4a', '#fff3c2'), v('김감자칩', 'Seaweed', '#28594e', '#f6e3b0')] },
] as const satisfies readonly Product[]

export type ProductId = (typeof PRODUCTS)[number]['id']
const BY_ID = new Map<string, Product>(PRODUCTS.map((p) => [p.id, p]))
export const product = (id: ProductId): Product => BY_ID.get(id)!
export const LOCKED = PRODUCTS.filter((p) => 'unlock' in p).map((p) => p.id)
export const FRESH = PRODUCTS.filter((p) => 'fresh' in p).map((p) => p.id)

/* ---------- The ramyeon library ---------- */

export type Noodle = 'ramyeon' | 'cup'
export type Taste = 'creamy' | 'sea' | 'rich' | 'saucy'
/** `v` is the product's variant, so the flavour and its packaging always match. */
export interface Flavour { id: string; pid: Noodle; v: number; name: Text; spice: number; tastes: Taste[]; note: Text }

const NOODLES: Record<Noodle, [spice: number, tastes: Taste[], en: string, ko: string][]> = {
  ramyeon: [
    [3, [], 'The one everybody means when they say ramyeon.', '그냥 라면이라고 하면 다들 이걸 떠올린다.'],
    [1, [], 'Same comfort, no sweating.', '편안한 맛은 그대로, 땀은 없이.'],
    [2, ['sea'], 'Smells like a harbour at five in the morning.', '새벽 다섯 시 항구 냄새가 난다.'],
    [0, ['saucy'], 'Black bean sauce. Do not wear white.', '짜장 소스. 흰옷은 금물.'],
    [1, ['creamy'], 'Pink, creamy and proud of it.', '분홍색이고 크림 맛이다. 당당하다.'],
    [1, ['creamy'], 'The cheese melts exactly when you stop waiting.', '기다리기를 포기하면 치즈가 녹는다.'],
    [1, ['rich'], 'Toasted perilla. Tastes like a grandmother approves.', '볶은 들깨. 할머니가 고개를 끄덕일 맛.'],
    [0, ['rich'], 'Simmered for hours so you only need three minutes.', '몇 시간을 우려서 삼 분이면 된다.'],
    [2, ['saucy'], 'The smell leaves with your coat.', '냄새가 외투를 따라 집까지 간다.'],
    [0, ['sea'], 'Birthday soup, any day of the year.', '생일이 아니어도 괜찮은 미역국.'],
    [4, [], 'Comes with a free glass of regret.', '후회 한 잔이 따라 나온다.'],
    [2, ['rich'], 'Safe from vampires until morning.', '아침까지 흡혈귀 걱정은 없다.'],
  ],
  cup: [
    [2, [], 'Sour kimchi and a lid you should not lick.', '새콤한 김치. 뚜껑은 핥지 말 것.'],
    [0, ['sea'], 'Thick noodles in a quiet broth.', '조용한 국물에 굵은 면.'],
    [4, ['saucy'], 'The chicken is fictional. The fire is real.', '닭은 없지만 불은 진짜다.'],
    [2, ['sea'], 'Four tiny shrimp. Everyone counts them.', '작은 새우 네 마리. 다들 세어 본다.'],
    [2, ['rich'], 'What offices run on after nine.', '아홉 시 이후의 사무실을 움직이는 힘.'],
    [0, ['creamy'], 'A white soup with no secrets.', '숨기는 것 없는 하얀 국물.'],
  ],
}
export const TASTES: Record<Taste, Text> = { creamy: tx('creamy', '크림맛'), sea: tx('seafood', '해물맛'), rich: tx('rich broth', '진한 국물'), saucy: tx('saucy', '비빔면') }
/** How spicy something is, counted the way the shelf labels show it. */
export const heat = (spice: number): Text => tx(spice ? `${spice} ${spice > 1 ? 'peppers' : 'pepper'}` : 'no peppers', spice ? `고추 ${spice}개` : '고추 없음')
export const FLAVOURS: Flavour[] = (['ramyeon', 'cup'] as const).flatMap((pid) => NOODLES[pid].map(([spice, tastes, en, ko], i) => {
  const variant = PRODUCTS.find((p) => p.id === pid)!.variants[i]
  return { id: `${pid}${i}`, pid, v: i, name: tx(pid === 'ramyeon' ? `${variant.en} ramyeon` : variant.en, variant.ko), spice, tastes, note: tx(en, ko) }
}))
export const flavour = (pid: Noodle, v: number) => FLAVOURS.find((f) => f.pid === pid && f.v === v)!
export const isNoodle = (pid: ProductId): pid is Noodle => pid === 'ramyeon' || pid === 'cup'

/** Something a customer says they feel like. Any flavour that passes the test is a good answer. */
export interface Wish {
  line: Text
  /** The same wish in the words used on the shelf labels. */
  look: Text
  test: (f: Flavour) => boolean
  /** Says what was wrong with a flavour that does not pass. */
  miss: (f: Flavour) => Text
}
const spicy = (min: number, max: number, look: Text, line: Text): Wish => ({
  line, look, test: (f) => f.spice >= min && f.spice <= max,
  miss: (f) => (f.spice > max ? tx('Too many peppers for me.', '저한테는 고추가 너무 많아요.') : tx('Too mild. More peppers, please.', '그건 너무 순해요. 고추가 더 많은 걸로요.')),
})
const tasty = (taste: Taste, look: Text, line: Text, miss: Text): Wish => ({ line, look, test: (f) => f.tastes.includes(taste), miss: () => miss })
/** Asking for one flavour by name. */
export const named = (f: Flavour): Wish => ({
  line: tx(`Do you have ${f.name.en}?`, `혹시 ${f.name.ko} 있어요?`), look: f.name, test: (x) => x.id === f.id,
  miss: () => tx(`Not that one. ${f.name.en}, please.`, `그거 말고 ${f.name.ko}이요.`),
})
export const WISHES: Wish[] = [
  spicy(0, 0, tx('No peppers', '고추 표시 없음'), tx("Anything that isn't spicy at all?", '하나도 안 매운 거 있어요?')),
  spicy(1, 1, tx('1 pepper', '고추 1개'), tx('Just a tiny bit spicy. One pepper, no more.', '아주 살짝만 매운 거요. 고추 한 개까지만요.')),
  spicy(2, 3, tx('2 or 3 peppers', '고추 2~3개'), tx('Spicy, but I have work tomorrow.', '맵긴 한데 내일 출근은 할 수 있는 걸로요.')),
  spicy(4, 4, tx('4 peppers', '고추 4개'), tx('I want to cry. The hottest one you have.', '울고 싶어요. 제일 매운 걸로 주세요.')),
  tasty('creamy', tx('Creamy', '크림맛'), tx('Something creamy. It was that kind of day.', '크림 같은 맛이요. 그런 하루였거든요.'), tx("That one isn't creamy.", '그건 크림맛이 아니에요.')),
  tasty('sea', tx('Seafood', '해물맛'), tx('I feel like something from the sea.', '바다 맛이 나는 게 당기네요.'), tx("That one isn't seafood.", '그건 해물맛이 아니에요.')),
  tasty('rich', tx('Rich broth', '진한 국물'), tx('A deep, rich broth, please.', '국물이 진한 걸로 추천해 주세요.'), tx('I wanted a richer broth.', '국물이 더 진한 걸로요.')),
  tasty('saucy', tx('Saucy', '비빔면'), tx('Not soup. Something with sauce.', '국물 말고 비벼 먹는 거요.'), tx('That one is a soup.', '그건 국물 라면이잖아요.')),
]
/** Money for filling in the flavour book. */
export const BOOK_REWARDS: Record<number, number> = { 6: 10000, 12: 20000, 18: 50000 }

export type Model = 'minjae' | 'park' | 'sora' | 'okja' | 'child' | 'suit' | 'dress' | 'blazer' | 'knit' | 'tee' | 'nurse' | 'rider' | 'hiker' | 'idol' | 'pyjama' | 'busker' | 'parka' | 'visitor'

export interface CustomerType {
  id: 'office' | 'neighbour' | 'student' | 'taxi' | 'granny' | 'child' | 'pyjama' | 'nurse' | 'rider' | 'padded' | 'visitor' | 'hiker' | 'idol' | 'busker'
  label: Text
  models: Model[]
  speed: number
  patience: number
  /** Something listed twice is wanted twice as often. */
  likes: ProductId[]
  staysChance: number
  cashChance: number
  young: boolean
  hello: Text[]
  chat: Text[]
  /** The first night they turn up, and the earliest hour, counted on from 22. */
  from?: number
  after?: number
  /** Stays home in a heatwave. */
  cool?: boolean
  /** What two of them say to each other. */
  banter?: Text[][]
}

export const CUSTOMERS: CustomerType[] = [
  {
    id: 'office', label: tx('Office worker', '직장인'), models: ['suit', 'blazer'], speed: 1.2, patience: 1.1, young: false,
    likes: ['ramyeon', 'ramyeon', 'tea', 'choco', 'dosirak', 'milk', 'beer', 'soju', 'coffee', 'yakgwa', 'warmer', 'steamed', 'ginseng', 'vitamin', 'mint', 'chicken', 'chicken', 'skewer'], staysChance: 0.7, cashChance: 0.14,
    hello: [tx('Team dinner. Third round. I escaped.', '회식 3차에서 도망 나왔어요.'), tx('Do I look sober? Be honest.', '저 멀쩡해 보여요? 솔직하게요.'), tx('Just these, please.', '이것만 주세요.')],
    chat: [
      tx('My boss sang four songs. Four. Nobody asked.', '부장님이 네 곡이나 부르셨어요. 아무도 안 시켰는데.'),
      tx('I missed the last train again. The first one is at 5:30.', '또 막차 놓쳤어요. 첫차는 다섯 시 반이래요.'),
      tx("Don't tell anyone, but I like it better here than the restaurant.", '비밀인데요, 회식 자리보다 여기가 더 좋아요.'),
    ],
  },
  {
    id: 'neighbour', label: tx('Neighbour', '동네 주민'), models: ['knit', 'dress'], speed: 1.15, patience: 1, young: true,
    likes: ['sandwich', 'milk', 'bread', 'seaweed', 'tea', 'cup', 'cup', 'jelly', 'beer', 'sweet', 'warmer', 'yakgwa', 'steamed', 'berry', 'pumpkin', 'ginseng', 'onion', 'chicken', 'gangjeong'], staysChance: 0.45, cashChance: 0.24,
    hello: [tx("Couldn't sleep. Is it always this bright in here?", '잠이 안 와서요. 여긴 항상 이렇게 밝아요?'), tx('Oh good, you are open.', '다행이다, 열려 있네요.')],
    chat: [
      tx('My upstairs neighbour is learning the drums. At midnight.', '윗집이 드럼을 배우나 봐요. 자정에요.'),
      tx('I tell myself I come for milk. I come for the light.', '우유 사러 온다고는 하는데, 사실 이 불빛이 좋아서 와요.'),
      tx('This corner used to be a stationery shop. I bought my first pen here.', '여기 예전엔 문방구였어요. 첫 볼펜을 여기서 샀는데.'),
    ],
  },
  {
    id: 'student', label: tx('Student', '대학생'), models: ['tee'], speed: 1.45, patience: 0.95, young: true,
    likes: ['cup', 'ramyeon', 'ramyeon', 'cup', 'kimbap', 'chips', 'corn', 'beer', 'soju', 'coffee', 'figure', 'sweet', 'potato', 'onion', 'vitamin', 'berry', 'steamed', 'chicken', 'corndog', 'corndog'], staysChance: 0.8, cashChance: 0.16,
    hello: [tx('Hi… is it still today?', '안녕하세요… 아직 오늘 맞죠?'), tx('Group project. Send help.', '조별 과제예요. 살려 주세요.')],
    chat: [
      tx("I've been reading the same page since nine.", '아홉 시부터 같은 페이지만 보고 있어요.'),
      tx('Do you ever sleep? I forgot what it feels like.', '잠은 주무세요? 전 자는 게 뭔지 까먹었어요.'),
      tx('Four people in the group. One is a bear emoji who never replies.', '조원이 네 명인데 한 명은 답장 없는 곰 이모티콘이에요.'),
    ],
  },
]

/** People with a reason to be up. They turn up over the first few nights, and never more than one group of each at a time. */
export const NIGHT_OWLS: CustomerType[] = [
  {
    id: 'pyjama', label: tx('Neighbour in pyjamas', '잠옷 입은 이웃'), models: ['pyjama'], from: 1, speed: 1, patience: 1.15, young: true,
    likes: ['milk', 'milk', 'bread', 'choco', 'cup', 'jelly', 'steamed', 'sweet', 'seaweed', 'berry', 'potato', 'chicken', 'gangjeong'], staysChance: 0.5, cashChance: 0.3,
    hello: [tx("Don't tell my bed.", '침대엔 비밀이에요.'), tx('I dressed up for this.', '나름 차려입고 나왔어요.'), tx('The bear wanted a snack.', '곰이 간식 먹고 싶대요.')],
    chat: [
      tx('I counted sheep. One of them looked hungry.', '양을 세는데 한 마리가 배고파 보이더라고요.'),
      tx('I live thirty steps away. It felt silly to look for my shoes.', '집이 서른 걸음 거리예요. 신발 찾기도 애매해서요.'),
      tx('I was in bed by nine. The bed was very proud.', '아홉 시에 누웠어요. 침대가 뿌듯해했죠.'),
    ],
    banter: [[tx('Is it still a sleepover if nobody sleeps?', '아무도 안 자는데 잠옷 파티 맞아?'), tx("We're wearing the clothes.", '옷은 입었잖아.'), tx("That's half of it.", '그럼 반은 한 거네.')]],
  },
  {
    id: 'nurse', label: tx('Night nurse', '야간 간호사'), models: ['nurse'], from: 1, speed: 1.4, patience: 1, young: false,
    likes: ['kimbap', 'kimbap', 'coffee', 'coffee', 'sandwich', 'cup', 'dosirak', 'vitamin', 'ginseng', 'choco', 'warmer', 'mint', 'steamed', 'gangjeong'], staysChance: 0.65, cashChance: 0.08,
    hello: [tx('Lunch, finally.', '이제야 점심 먹어요.'), tx('My feet clocked out first.', '발은 벌써 퇴근했어요.'), tx('If my phone rings, I was never here.', '전화 오면 저 여기 없는 거예요.')],
    chat: [
      tx('Everyone on the ward is asleep. I left on tiptoe, just in case.', '병동은 다들 주무세요. 혹시 몰라서 발끝으로 나왔어요.'),
      tx('A patient told me to get some rest. He rings for me every ten minutes.', '환자분이 저보고 좀 쉬래요. 십 분마다 부르시면서요.'),
      tx("Never say it's a quiet night. I said it once.", "'오늘 조용하다'는 말은 하면 안 돼요. 저 한 번 해 봤거든요."),
    ],
    banter: [[tx('How long do we have?', '우리 몇 분 남았어?'), tx('Eleven minutes.', '십일 분.'), tx("That's a feast.", '그 정도면 잔치지.')]],
  },
  {
    id: 'rider', label: tx('Delivery rider', '배달 기사'), models: ['rider'], from: 2, speed: 1.5, patience: 0.9, young: false,
    likes: ['ramyeon', 'ramyeon', 'kimbap', 'coffee', 'dosirak', 'steamed', 'ginseng', 'vitamin', 'warmer', 'tea', 'corn', 'onion', 'chicken', 'chicken', 'skewer'], staysChance: 0.7, cashChance: 0.14,
    hello: [tx("This one's for me.", '이건 제가 먹을 거예요.'), tx("I'm on my break. All six minutes of it.", '지금 쉬는 시간이에요. 육 분이나요.'), tx("I've been smelling fried chicken all night.", '밤새 남의 치킨 냄새만 맡았어요.')],
    chat: [
      tx('Even the lift knows me.', '이젠 엘리베이터도 절 알아봐요.'),
      tx('Someone at the top of the hill ordered one ice cream. We both knew it was a race.', '언덕 꼭대기에서 아이스크림 하나를 시키셨어요. 서로 시합인 걸 알았죠.'),
      tx("There's a dog in Building 3 who waits for me. I don't think it's about the food.", '3동에 절 기다리는 강아지가 있어요. 음식 때문은 아닌 것 같아요.'),
    ],
    banter: [[tx('How many hills tonight?', '오늘 언덕 몇 개 탔어?'), tx('One. Nine times.', '하나. 아홉 번.')]],
  },
  {
    id: 'padded', label: tx('Student in a long padded coat', '롱패딩 입은 학생'), models: ['parka'], from: 2, cool: true, speed: 1.1, patience: 1.05, young: true,
    likes: ['steamed', 'steamed', 'cup', 'ramyeon', 'warmer', 'tea', 'sweet', 'choco', 'pumpkin', 'coffee', 'berry', 'chips', 'corndog', 'skewer'], staysChance: 0.75, cashChance: 0.16,
    hello: [tx("I'm wearing my blanket.", '이불을 입고 왔어요.'), tx("My wallet's in here somewhere.", '지갑이 여기 어딘가에 있어요.'), tx('Is it warm in here, or is it the coat?', '여기가 따뜻한 거예요, 패딩이 따뜻한 거예요?')],
    chat: [
      tx("I found last year's bus card in this pocket. And a tangerine. Let's not talk about the tangerine.", '주머니에서 작년 교통카드가 나왔어요. 귤도요. 귤 얘긴 안 할래요.'),
      tx('The library turns its heating off at eleven. This coat never does.', '도서관은 열한 시면 난방을 꺼요. 이 패딩은 안 꺼요.'),
      tx("My mum bought it big so I'd grow into it. I'm twenty-three.", '크면 맞을 거라고 엄마가 큰 걸 사 주셨어요. 저 스물세 살이에요.'),
    ],
    banter: [[tx("Which one's you?", '누가 너야?'), tx('The one with cold hands.', '손 시린 쪽.'), tx("That doesn't help.", '그걸론 모르겠는데.')]],
  },
  {
    id: 'visitor', label: tx('Traveller', '여행자'), models: ['visitor'], from: 3, speed: 1.05, patience: 1.2, young: false,
    likes: ['milk', 'milk', 'kimbap', 'ramyeon', 'cup', 'yakgwa', 'seaweed', 'soju', 'onion', 'pumpkin', 'figure', 'steamed', 'berry', 'chicken', 'corndog', 'gangjeong'], staysChance: 0.75, cashChance: 0.45,
    hello: [tx('I said hello to your door. It said hello back.', '문에 인사했더니 문도 인사하네요.'), tx("My body thinks it's lunchtime.", '제 몸은 지금 점심시간이래요.'), tx('I came in for one photo. Now I have a basket.', '사진 한 장만 찍으려고 했는데 바구니를 들고 있네요.')],
    chat: [
      tx("I've seen two palaces and a mountain. I've stayed here the longest.", '궁 두 곳이랑 산 하나를 봤는데, 여기 제일 오래 있었어요.'),
      tx('My guidebook gives this street half a sentence. It deserves a whole one.', '여행 책에 이 골목이 반 줄 나와요. 한 줄은 돼야 하는데.'),
      tx("I told my family I'm eating well. I didn't say where.", '가족한테 잘 먹고 있다고 했어요. 어디서인지는 말 안 했고요.'),
    ],
    banter: [[tx('Where are we on the map?', '우리 지도에서 어디야?'), tx('Under the noodle stain.', '라면 국물 자국 밑에.'), tx('Good. Somewhere warm.', '좋네. 따뜻한 데네.')]],
  },
  {
    id: 'hiker', label: tx('Hiking auntie', '등산 이모님'), models: ['hiker'], from: 3, after: 27.5, speed: 1.3, patience: 1.1, young: false,
    likes: ['kimbap', 'kimbap', 'kimbap', 'tea', 'ginseng', 'choco', 'mint', 'yakgwa', 'vitamin', 'warmer', 'coffee', 'steamed'], staysChance: 0.35, cashChance: 0.5,
    hello: [tx('Just a little hill today.', '오늘은 동네 뒷산만 가요.'), tx("We're a bit early. The mountain's still asleep.", '좀 일찍 나왔어요. 산도 아직 자네요.'), tx('Have a tangerine. I brought eleven.', '귤 하나 드세요. 열한 개 가져왔어요.')],
    chat: [
      tx('We packed more food than usual.', '오늘은 간식을 좀 많이 챙겼어요.'),
      tx("It's two hours up and four hours of lunch.", '올라가는 데 두 시간, 점심 먹는 데 네 시간이에요.'),
      tx('My knees complain on the stairs. On a mountain, not a word.', '계단에선 아프다던 무릎이 산에선 한마디도 안 해요.'),
    ],
    banter: [[tx('Did you bring the cucumbers?', '오이 챙겼어?'), tx('Twelve.', '열두 개.'), tx('There are two of us.', '우리 둘이잖아.'), tx("We'll make friends.", '가서 사귀면 되지.')]],
  },
  {
    id: 'idol', label: tx('Trainee', '연습생'), models: ['idol'], from: 4, speed: 1.35, patience: 1, young: true,
    likes: ['tea', 'vitamin', 'jelly', 'berry', 'kimbap', 'ramyeon', 'ramyeon', 'sweet', 'mint', 'figure', 'milk', 'steamed', 'gangjeong'], staysChance: 0.6, cashChance: 0.1,
    hello: [tx('My knees know the choreography.', '무릎은 안무를 다 외웠어요.'), tx("Is there sugar in this? No, don't tell me.", '여기 설탕 들어갔어요? 아니, 말하지 마세요.'), tx('I only came out for some air. Honestly.', '바람만 쐬러 나온 거예요. 진짜로요.')],
    chat: [
      tx("The mirror's seen enough of me today.", '거울도 오늘은 저한테 지쳤을 거예요.'),
      tx("I practised smiling for two hours. This one's real, though.", '웃는 연습을 두 시간 했어요. 근데 지금은 진짜예요.'),
      tx("If I debut, I'll sign something for you. If I don't, I'll still come for the ramyeon.", '데뷔하면 사인해 드릴게요. 못 해도 라면 먹으러 올게요.'),
    ],
    banter: [[tx('Five, six, seven…', '다섯, 여섯, 일곱…'), tx("We're on a break.", '우리 쉬는 시간이야.'), tx("My legs didn't hear.", '다리가 못 들었나 봐.')]],
  },
  {
    id: 'busker', label: tx('Street musician', '거리 가수'), models: ['busker'], from: 4, speed: 1.1, patience: 1.2, young: true,
    likes: ['ramyeon', 'cup', 'coffee', 'beer', 'steamed', 'mint', 'mint', 'tea', 'warmer', 'bread', 'corn', 'potato', 'skewer', 'chicken'], staysChance: 0.8, cashChance: 0.75,
    hello: [tx('My audience was mostly pigeons.', '관객은 거의 비둘기였어요.'), tx("Don't mind the guitar. He's with me.", '기타는 신경 쓰지 마세요. 일행이에요.'), tx('My fingers are asking for something warm.', '손가락이 따뜻한 걸 찾네요.')],
    chat: [
      tx("They stayed for three songs, the pigeons. That's my record.", '비둘기들이 세 곡이나 듣고 갔어요. 최고 기록이에요.'),
      tx("Someone asked for the song that goes 'la la la'. I knew four of them.", "'라라라' 하는 노래를 신청하셨는데, 아는 게 네 곡이나 되더라고요."),
      tx("I wrote a song about this shop. It's mostly the door chime.", '이 가게 노래를 만들었어요. 거의 출입문 소리예요.'),
    ],
    banter: [[tx('We made enough for one ramyeon.', '오늘 라면 한 그릇 값 벌었다.'), tx('Two pairs of chopsticks, then.', '그럼 젓가락은 두 개.')]],
  },
]

export const TAXI: CustomerType = {
  id: 'taxi', label: tx('Taxi driver', '택시 기사님'), models: ['park'], speed: 1.15, patience: 0.9, young: false,
  likes: ['coffee', 'kimbap', 'dosirak', 'tea', 'ramyeon', 'ginseng', 'mint'], staysChance: 1, cashChance: 0.4,
  hello: [tx('Working hard tonight, eh?', '오늘도 고생이 많네.')], chat: [],
}

export const GRANNY: CustomerType = {
  id: 'granny', label: tx('Laundry owner', '빨래방 할머니'), models: ['okja'], speed: 0.95, patience: 1.3, young: false,
  likes: ['tea', 'bread', 'milk'], staysChance: 1, cashChance: 0.6,
  hello: [tx('Just a little something.', '조금만 살게.')], chat: [],
}
export const CHILD: CustomerType = {
  id: 'child', label: tx('Child', '아이'), models: ['child'], speed: 1.3, patience: 1, young: true,
  likes: ['jelly'], staysChance: 0, cashChance: 0, hello: [tx('Hello.', '안녕하세요.')], chat: [],
}

/** Both sides of the snack aisle count as one place when someone asks the way, and so do both shelves of the hot case. */
export type Area = Exclude<Fixture, 'aisle' | 'hotLow'>
export const areaOf = (pid: ProductId): Area => { const { fixture } = product(pid); return fixture === 'aisle' ? 'gondolaB' : fixture === 'hotLow' ? 'hot' : fixture }

/** Parts of the store, named as they are on the signs. */
export const AREAS: Record<Area, Text> = {
  cooler: tx('Fresh food, along the back', '안쪽 신선식품'),
  fridge: tx('Drinks, back right', '오른쪽 안쪽 음료 냉장고'),
  library: tx('Ramyeon Library, left wall', '왼쪽 벽 라면 도서관'),
  gondolaA: tx('Household and bakery aisle', '생활용품 · 빵 통로'),
  gondolaB: tx('Snacks and seaweed aisle', '과자 · 김 통로'),
  gondolaC: tx('Treats aisle, by the window', '창가 쪽 간식 · 젤리 통로'),
  rack: tx('Health and snack rack, right wall', '오른쪽 벽 건강 · 간식 선반'),
  steamer: tx('The steamer on the counter', '계산대 위 찜기'),
  hot: tx('The hot case on the counter, by the window', '계산대 위 창가 쪽 치킨 진열대'),
}

/** Things two friends say to each other. Lines take turns, starting with whoever is paying. */
export const BANTER: Text[][] = [
  [tx('You said you had money.', '너 돈 있다며.'), tx('I said I had a card.', '카드 있다고 했지.'), tx('Is there money on it?', '거기 돈은 있어?'), tx("Let's find out together.", '같이 알아보자.')],
  [tx("I'm only getting one thing.", '나 진짜 하나만 살 거야.'), tx('You said that at the last store.', '아까 그 가게에서도 그랬어.'), tx('And I got one thing. Three times.', '그래서 하나씩 세 번 샀잖아.')],
  [tx('Is it a date if we eat ramyeon here?', '여기서 라면 먹으면 데이트야?'), tx('You brought a coupon.', '너 쿠폰 가져왔잖아.'), tx('So… a good date.', '그럼… 알뜰한 데이트네.')],
  [tx('Should we wake the others?', '다른 애들도 깨울까?'), tx('Then we have to share.', '그럼 나눠 먹어야 돼.'), tx('Let them sleep.', '푹 자게 두자.')],
  [tx('Smell that. Somebody made ramyeon.', '이 냄새. 누가 라면 끓였어.'), tx('We just had dinner.', '우리 방금 저녁 먹었어.'), tx('That was an hour ago. I was younger then.', '한 시간 전이잖아. 그땐 어렸지.')],
  [tx('The clerk looks tired.', '알바님 피곤해 보인다.'), tx('Be nice. Bring the basket back.', '착하게 굴자. 바구니도 갖다 놓고.')],
]

export type UpgradeId = 'tank' | 'burner' | 'table' | 'trolley' | 'speaker' | 'sign'
export const UPGRADES: { id: UpgradeId; name: Text; note: Text; price: number }[] = [
  { id: 'tank', name: tx('Bigger water tank', '대용량 물통'), note: tx('The cooker holds 8 servings instead of 4.', '조리기 물이 4인분에서 8인분으로 늘어나요.'), price: 20000 },
  { id: 'trolley', name: tx('Double boxes', '두 배 상자'), note: tx('Each stock box holds 10 items instead of 6.', '상자 하나에 6개 대신 10개가 들어 있어요.'), price: 25000 },
  { id: 'speaker', name: tx('Proper speakers', '좋은 스피커'), note: tx('Fuller music. People wait 25% longer before losing patience.', '음악이 풍성해져요. 손님들이 25% 더 오래 기다려 줘요.'), price: 25000 },
  { id: 'burner', name: tx('Induction burners', '인덕션 화구'), note: tx('Ramyeon cooks in 6 seconds instead of 9.', '라면이 9초 대신 6초 만에 끓어요.'), price: 30000 },
  { id: 'table', name: tx('Second outdoor table', '야외 테이블 추가'), note: tx('Two more seats under a parasol.', '파라솔 아래 두 자리가 더 생겨요.'), price: 35000 },
  { id: 'sign', name: tx('Brighter sign', '더 밝은 간판'), note: tx('About a quarter more customers.', '손님이 4분의 1쯤 늘어나요.'), price: 40000 },
]

export type DecorId = 'lights' | 'plants' | 'lanterns' | 'neon' | 'bear' | 'fish' | 'photos' | 'catbed'
/** Decorations can be shown or put away. Each one on show makes people arrive a little happier. */
export const DECOR: { id: DecorId; name: Text; note: Text; price: number }[] = [
  { id: 'plants', name: tx('Potted plants', '화분'), note: tx('Something green by the window and the door.', '창가와 문 옆에 초록색을 조금.'), price: 8000 },
  { id: 'lights', name: tx('String lights', '전구 장식'), note: tx('Warm bulbs along the front window.', '앞 유리창을 따라 켜지는 따뜻한 전구.'), price: 12000 },
  { id: 'photos', name: tx('Photo wall', '사진 벽'), note: tx('Snapshots of the people who stay.', '머물다 간 사람들의 사진.'), price: 12000 },
  { id: 'catbed', name: tx('Cat cushion', '고양이 방석'), note: tx('For whoever has decided to live here.', '여기 살기로 한 누군가를 위해.'), price: 15000 },
  { id: 'bear', name: tx('Giant bear', '커다란 곰인형'), note: tx('Takes a corner of the window. Never buys anything.', '창가 한쪽을 차지한다. 아무것도 사지 않는다.'), price: 18000 },
  { id: 'lanterns', name: tx('Paper lanterns', '한지 등'), note: tx('Soft round lights above the seats.', '자리 위에 걸린 은은한 등.'), price: 22000 },
  { id: 'neon', name: tx('Neon sign', '네온사인'), note: tx('"One more bowl" in pink light.', '분홍빛 "한 그릇 더".'), price: 28000 },
  { id: 'fish', name: tx('Goldfish tank', '금붕어 어항'), note: tx('Two goldfish: Soup and Noodle.', '금붕어 두 마리, 국물이와 면발이.'), price: 32000 },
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
  startStock: 7,
  boxSize: 6,
  wholesale: 0.5,
  waterMax: 4,
  cookSeconds: 9,
  eatSeconds: 22,
  startMood: 80,
  /** Extra starting mood for each decoration on show. */
  decorMood: 1.5,
  askSeconds: 40,
  /** Suggestions someone will turn down before choosing for themselves. */
  askTries: 3,
  /** A breather between one tip and the next. */
  tipRest: 3,
  /** How long a tip can be ignored in one night. */
  tipSeconds: 40,
  napSeconds: 80,
  tip: 500,
  parcelFee: 3500,
  /** Alcohol may be sold from 1 January of the year someone turns 19. */
  gameYear: 2026,
  adultAge: 19,
  underageFine: 20000,
  deliveryBonus: 12000,
  requestBonus: 3000,
}
export const BORN_BY = RULES.gameYear - RULES.adultAge
