# Ttowa25: Night Shift · 또와25: 야간 근무

[한국어](#한국어)

A cozy first-person browser game about working the 10pm to 6am shift at a Korean convenience store. *Ttowa* (또와) means "come again".

Ring customers up, check IDs, take parcels, restock shelves from the storeroom, and look after the people who stay to cook ramyeon and eat by the window. Along the way there are friends who arrive together, somebody asleep at the window, a lost child, and people who cannot find the seaweed.

- **Four regulars, ten nights.** What you say to them changes how it ends, once after the fifth night and again a year later.
- **A flavour book.** Customers at the ramyeon library say what they feel like. Suggest one that fits and collect all 18 flavours.
- **A store that becomes yours.** Profit buys equipment, new products and decorations.
- **Six seasonal nights**, from cherry blossom to Christmas. They keep coming round after the story ends.

One night takes about six minutes, and progress is saved in your browser after each one. Play in English, Korean or both at once.

## Play locally

```
npm install
npm run dev
```

Open the address it prints. It plays with a keyboard and mouse, or on a phone or tablet.

| Key | Action |
| --- | --- |
| WASD or arrows | Walk |
| Mouse | Look |
| E or click | Do whatever you are looking at (hold for some jobs) |
| 1 to 4, Enter, Backspace | Count change, hand it over, start again |
| 1 to 3 | Answer an ID check, pick a reply or give directions |
| B | Flavour book |
| T | Skip the first-night lessons |
| Esc | Pause, sound, picture quality and language |

| Touch | Action |
| --- | --- |
| Left thumb | Walk |
| Drag anywhere else | Look |
| Tap something | Scan it, take it or talk |
| Press and hold something | Stock a shelf, clean or refill |

To try it on a phone on the same Wi-Fi, run `npm run dev -- --host` and open the network address it prints.

If it runs slowly, choose **Smoothest** under Picture in the pause menu. The game needs hardware acceleration turned on in the browser.

## Other commands

- `npm test`: game rules, including all ten story nights and every season played through by a simulated clerk
- `npm run build`: production files in `dist`, ready for any static host or an itch.io zip

## Where things are

- `src/data.ts`: products, flavours, customers, upgrades, decorations and balance numbers. Start here to change the game.
- `src/story.ts`: the regulars, the ten nights, seasons, events and first-night lessons. Every line needs both `en` and `ko`.
- `src/layout.ts`: floor plan, collisions and customer pathfinding
- `src/game.ts`: the rules, with no 3D code
- `src/save.ts`: saved progress, the shop and endings
- `src/world.ts`: everything that moves or changes in 3D
- `src/hands.ts`, `src/counter.ts`: your hands, and everything that slides, prints and drops at the till
- `src/decor.ts`: decorations and seasonal looks
- `src/store.ts`, `src/street.ts`: the fixed parts of the store and street
- `src/packs.ts`, `src/stock.ts`: product packaging and how it fills the shelves
- `src/people.ts`: customer models and animation
- `src/build.ts`, `src/materials.ts`, `src/paint.ts`: shared tools that keep drawing fast
- `src/audio.ts`: music, voices and every sound, all made in code
- `src/player.ts`, `src/touch.ts`: keyboard, mouse and touch controls
- `src/ui.ts`, `src/style.css`: on-screen display and menus

The store and its products are fictional. See [CREDITS.md](CREDITS.md) for third-party models, surfaces and fonts.

## 한국어

한국 편의점에서 밤 10시부터 아침 6시까지 야간 근무를 하는 아늑한 1인칭 브라우저 게임입니다. 상품을 계산하고, 신분증을 확인하고, 택배를 받고, 창고에서 물건을 가져와 진열대를 채우고, 라면을 끓여 먹고 가는 손님들을 챙겨 주세요. 함께 온 친구들, 창가에서 잠든 손님, 길 잃은 아이, 구운김을 못 찾는 손님도 만나게 됩니다.

- **단골 네 명, 열 번의 밤.** 어떤 말을 건네는지에 따라 다섯 번째 밤과 일 년 뒤의 결말이 달라집니다.
- **맛 도감.** 라면 도서관 앞에서 손님이 먹고 싶은 맛을 말합니다. 어울리는 라면을 추천해 18가지 맛을 모두 모아 보세요.
- **나만의 가게.** 번 돈으로 장비, 새 상품, 장식을 살 수 있습니다.
- **여섯 가지 계절의 밤.** 벚꽃부터 크리스마스까지, 이야기가 끝난 뒤에도 계속 찾아옵니다.

하룻밤은 약 6분이고, 근무가 끝날 때마다 브라우저에 저장됩니다.

### 실행 방법

```
npm install
npm run dev
```

화면에 나오는 주소를 브라우저에서 여세요. 키보드와 마우스, 또는 휴대폰과 태블릿으로 할 수 있습니다. 언어는 시작 화면이나 일시정지 메뉴에서 바꿀 수 있습니다.

| 키 | 동작 |
| --- | --- |
| WASD 또는 방향키 | 걷기 |
| 마우스 | 둘러보기 |
| E 또는 클릭 | 보고 있는 일 하기 (일부 작업은 길게 누르기) |
| 1–4, Enter, Backspace | 거스름돈 세기, 건네기, 다시 세기 |
| 1–3 | 신분증 확인, 대답 고르기, 길 안내 |
| B | 맛 도감 |
| T | 첫날 배우기 건너뛰기 |
| Esc | 일시정지, 소리, 화질, 언어 |

| 터치 | 동작 |
| --- | --- |
| 왼쪽 엄지 | 걷기 |
| 다른 곳 밀기 | 둘러보기 |
| 누르기 | 스캔, 집기, 말 걸기 |
| 길게 누르기 | 진열, 청소, 물 채우기 |

느리게 움직이면 일시정지 메뉴의 화질에서 **부드럽게**를 고르세요.

매장과 상품은 모두 가상입니다. 사용한 외부 자료는 [CREDITS.md](CREDITS.md)에 있습니다.
