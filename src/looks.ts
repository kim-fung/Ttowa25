import { tx, type Text } from './data'

/** One thing to pick. `price` is paid once, and `after` keeps it back until that many nights are done. */
interface Option { id: string; name: Text; price: number; swatch: string[]; after?: number }

export interface Colours extends Option { main: string; deep: string; stripe: string; dark: string }
/** The stripes, signs, shelf trims and awnings. `deep` is for lettering on cream. */
export const COLOURS = [
  { id: 'persimmon', name: tx('Persimmon', '감빛'), price: 0, main: '#e8552b', deep: '#b93c17', stripe: '#f4a259', dark: '#27406e' },
  { id: 'berry', name: tx('Strawberry milk', '딸기우유'), price: 0, main: '#e0628a', deep: '#b03660', stripe: '#f8b8c8', dark: '#6b3350' },
  { id: 'mint', name: tx('Mint choco', '민트초코'), price: 0, main: '#1f9b86', deep: '#14705f', stripe: '#a5dcc0', dark: '#4a2f27' },
  { id: 'retro', name: tx('Retro', '레트로'), price: 20000, main: '#c8402f', deep: '#9a2a1d', stripe: '#f0b63a', dark: '#1f5c57' },
  { id: 'hanok', name: tx('Hanok', '한옥'), price: 25000, main: '#a5452f', deep: '#7f2f1d', stripe: '#4f9478', dark: '#35302c' },
  { id: 'night', name: tx('Midnight neon', '심야 네온'), price: 30000, main: '#6b55d8', deep: '#4a37ab', stripe: '#3fc6d8', dark: '#231f4d' },
  { id: 'gold', name: tx('Anniversary gold', '1주년 골드'), price: 0, after: 10, main: '#a8781c', deep: '#7d5711', stripe: '#f0d48a', dark: '#2b3350' },
].map((c) => ({ ...c, swatch: [c.main, c.stripe, c.dark] })) as readonly Colours[]

export interface Wall extends Option { wall: string; tile: string }
export const WALL_COLOURS = [
  { id: 'cream', name: tx('Cream', '크림'), price: 0, wall: '#f6f3ec', tile: '#ffffff' },
  { id: 'butter', name: tx('Butter', '버터'), price: 0, wall: '#f8e3a8', tile: '#fff0c4' },
  { id: 'sky', name: tx('Morning sky', '아침 하늘'), price: 0, wall: '#c3dcec', tile: '#d9ecf8' },
  { id: 'blossom', name: tx('Blossom', '벚꽃'), price: 8000, wall: '#f6c8ce', tile: '#ffdfe3' },
  { id: 'sage', name: tx('Sage', '쑥색'), price: 12000, wall: '#c2d6b6', tile: '#dcecd3' },
  { id: 'hanji', name: tx('Hanji paper', '한지'), price: 15000, wall: '#e6d0a8', tile: '#f0dcb6' },
  { id: 'night', name: tx('Night sky', '밤하늘'), price: 20000, wall: '#454c78', tile: '#8e97cc' },
].map((w) => ({ ...w, swatch: [w.wall] })) as readonly Wall[]

export const FLOORS = [
  { id: 'tiles', name: tx('Shop tiles', '매장 타일'), price: 0, swatch: ['#e9e6de'] },
  { id: 'pastel', name: tx('Pink check', '분홍 체크'), price: 0, swatch: ['#f3c3cc', '#fbf1e4'] },
  { id: 'checker', name: tx('Diner check', '흑백 체크'), price: 20000, swatch: ['#4b4a4c', '#efe6d2'] },
  { id: 'terrazzo', name: tx('Terrazzo', '테라조'), price: 22000, swatch: ['#efeae0', '#7fb39c', '#d98a6a'] },
  { id: 'oak', name: tx('Wooden boards', '나무 마루'), price: 25000, swatch: ['#c9975f', '#b07f4a'] },
  { id: 'night', name: tx('Midnight tiles', '한밤 타일'), price: 25000, swatch: ['#3b4160', '#2f3450'] },
  { id: 'paws', name: tx('Paw prints', '고양이 발자국'), price: 30000, swatch: ['#efe9dc', '#d59a6a'] },
] as const satisfies readonly Option[]
export type FloorId = (typeof FLOORS)[number]['id']

export interface Fur extends Option { base: string; light: string; stripes?: boolean; /** Ears, paws and tail, when they are another colour. */ points?: string; patches?: [string, string]; eyes?: string }
export const FURS: readonly Fur[] = [
  { id: 'cheese', name: tx('Ginger tabby', '치즈냥'), price: 0, swatch: ['#d98a3d', '#f7efe2'], base: '#d98a3d', light: '#f7efe2', stripes: true },
  { id: 'mackerel', name: tx('Mackerel tabby', '고등어냥'), price: 0, swatch: ['#8b8781', '#f1ece2'], base: '#8b8781', light: '#f1ece2', stripes: true },
  { id: 'tuxedo', name: tx('Tuxedo', '턱시도냥'), price: 0, swatch: ['#2f2f35', '#ffffff'], base: '#2f2f35', light: '#fbf9f4' },
  { id: 'black', name: tx('Black cat', '까만 고양이'), price: 0, swatch: ['#232329', '#e8b93c'], base: '#232329', light: '#33333b', eyes: '#e8b93c' },
  { id: 'calico', name: tx('Calico', '삼색냥'), price: 0, swatch: ['#f8f2e6', '#dc8f42', '#3b3330'], base: '#f8f2e6', light: '#fffaf0', patches: ['#dc8f42', '#3b3330'] },
  { id: 'snow', name: tx('Snow white', '흰냥이'), price: 0, swatch: ['#faf6ee'], base: '#faf6ee', light: '#fffdf8' },
  { id: 'siamese', name: tx('Siamese', '샴냥이'), price: 0, swatch: ['#eedfc6', '#6b4a3a'], base: '#eedfc6', light: '#f6ead6', points: '#6b4a3a', eyes: '#6fb4e8' },
]

export const OUTFITS = [
  { id: 'none', name: tx('None', '없음'), price: 0, swatch: [] },
  { id: 'collar', name: tx('Collar and bell', '방울 목걸이'), price: 0, swatch: ['#c8322b', '#f2c14a'] },
  { id: 'bow', name: tx('Bow tie', '나비넥타이'), price: 5000, swatch: ['#3a6fb0'] },
  { id: 'scarf', name: tx('Knitted scarf', '손뜨개 목도리'), price: 8000, swatch: ['#c9433a', '#fff3dc'] },
  { id: 'cap', name: tx('Staff cap', '알바 모자'), price: 12000, swatch: ['main', 'dark'] },
  { id: 'vest', name: tx('Staff vest', '알바 조끼'), price: 15000, swatch: ['main', 'stripe', 'dark'] },
  { id: 'kimbap', name: tx('Triangle kimbap', '삼각김밥 옷'), price: 20000, swatch: ['#fdfcf7', '#20261f'] },
] as const satisfies readonly Option[]
export type OutfitId = (typeof OUTFITS)[number]['id']

/** Everything the player chose: ids of options, and two names. */
export interface Look {
  colours: string; wall: string; floor: string
  fur: string; outfit: string
  /** The name on the player's badge, and the cat's. */
  you: string; cat: string
}
export const OPTIONS = { colours: COLOURS, wall: WALL_COLOURS, floor: FLOORS, fur: FURS, outfit: OUTFITS } as const
export type Part = keyof typeof OPTIONS
export const PARTS = Object.keys(OPTIONS) as Part[]

export const newLook = (): Look => ({
  colours: 'persimmon', wall: 'cream', floor: 'tiles', fur: 'cheese', outfit: 'none', you: '', cat: '',
})

/** Colours, walls and floors that belong together. */
export const SETS: readonly { id: string; name: Text; look: Pick<Look, 'colours' | 'wall' | 'floor'> }[] = [
  { id: 'classic', name: tx('Classic', '기본'), look: { colours: 'persimmon', wall: 'cream', floor: 'tiles' } },
  { id: 'berry', name: tx('Strawberry milk', '딸기우유'), look: { colours: 'berry', wall: 'blossom', floor: 'pastel' } },
  { id: 'mint', name: tx('Mint choco', '민트초코'), look: { colours: 'mint', wall: 'sage', floor: 'terrazzo' } },
  { id: 'retro', name: tx('Retro diner', '레트로 분식'), look: { colours: 'retro', wall: 'butter', floor: 'checker' } },
  { id: 'hanok', name: tx('Hanok', '한옥'), look: { colours: 'hanok', wall: 'hanji', floor: 'oak' } },
  { id: 'night', name: tx('Midnight neon', '심야 네온'), look: { colours: 'night', wall: 'night', floor: 'night' } },
]

export const option = (part: Part, id: string): Option => { const list: readonly Option[] = OPTIONS[part]; return list.find((o) => o.id === id) ?? list[0] }
export const coloursOf = (id: string) => option('colours', id) as Colours
export const wallOf = (id: string) => option('wall', id) as Wall
export const furOf = (id: string) => option('fur', id) as Fur

/** Worth saying on the morning screen, when there is something new to try. */
export function lookNews({ night, cat, look }: { night: number; cat: boolean; look: Look }): Text | null {
  if (night === 2) return tx("Pick the store's colours and the name on your badge.", '가게 색깔과 명찰에 쓸 이름을 골라 보세요.')
  if (cat && !look.cat) return tx('The cat still needs a name.', '고양이에게 아직 이름이 없어요.')
  if (night === 11) return tx('Anniversary gold is ready for the signs.', '간판에 1주년 골드를 쓸 수 있어요.')
  return null
}

/** Something owned is written down as its part and id, because the same id can turn up in two parts. */
export const ownedKey = (part: Part, id: string) => `${part}:${id}`

/** Letters, numbers and a little punctuation, so a name is safe to show anywhere. */
export const cleanName = (raw: unknown): string => typeof raw !== 'string' ? '' : [...raw.normalize('NFC').replace(/[^\p{L}\p{M}\p{N} .'-]/gu, '').replace(/\s+/g, ' ').trim()].slice(0, 12).join('').trim()
