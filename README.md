# Ttowa25: Night Shift · 또와25: 야간 근무

[한국어](#한국어)

A cozy first-person browser game about working the 10pm to 6am shift at a Korean convenience store. *Ttowa* (또와) means "come again".

Ring customers up, check IDs, take parcels, restock shelves from the storeroom, and look after the people who stay to cook ramyeon and eat by the window. Three regulars have a story that unfolds over five nights, and what you say to them changes how it ends. Profit buys upgrades for the store. After the fifth night you can keep working for as long as you like.

One night takes about six minutes, and progress is saved in your browser after each one. Play in English, Korean or both at once.

## Play locally

```
npm install
npm run dev
```

Open the address it prints. You need a keyboard and mouse.

| Key | Action |
| --- | --- |
| WASD or arrows | Walk |
| Mouse | Look |
| E or click | Do whatever you are looking at (hold for some jobs) |
| 1 to 4, Enter, Backspace | Count change, hand it over, start again |
| 1 and 2 | Answer an ID check or pick a reply |
| T | Skip the first-night lessons |
| Esc | Pause, sound, picture quality and language |

If it runs slowly, choose **Smoothest** under Picture in the pause menu. The game needs hardware acceleration turned on in the browser.

## Other commands

- `npm test`: game rules, including all five nights played through by a simulated clerk
- `npm run build`: production files in `dist`, ready for any static host or an itch.io zip

## Where things are

- `src/data.ts`: products, customers, upgrades and balance numbers. Start here to change the game.
- `src/story.ts`: the regulars, the five nights, events and first-night lessons. Every line needs both `en` and `ko`.
- `src/layout.ts`: floor plan, collisions and customer pathfinding
- `src/game.ts`: the rules, with no 3D code
- `src/save.ts`: saved progress, upgrades and endings
- `src/world.ts`: everything that moves or changes in 3D
- `src/store.ts`, `src/street.ts`: the fixed parts of the store and street
- `src/packs.ts`, `src/stock.ts`: product packaging and how it fills the shelves
- `src/people.ts`: customer models and animation
- `src/build.ts`, `src/materials.ts`, `src/paint.ts`: shared tools that keep drawing fast
- `src/ui.ts`, `src/style.css`: on-screen display and menus

The store and its products are fictional. See [CREDITS.md](CREDITS.md) for third-party models, surfaces and fonts.

## 한국어

한국 편의점에서 밤 10시부터 아침 6시까지 야간 근무를 하는 아늑한 1인칭 브라우저 게임입니다. 상품을 계산하고, 신분증을 확인하고, 택배를 받고, 창고에서 물건을 가져와 진열대를 채우고, 라면을 끓여 먹고 가는 손님들을 챙겨 주세요. 단골 세 명의 이야기가 다섯 밤에 걸쳐 이어지고, 어떤 말을 건네는지에 따라 결말이 달라집니다. 번 돈으로 가게를 업그레이드할 수 있고, 다섯 번째 밤 이후에도 계속 근무할 수 있습니다.

하룻밤은 약 6분이고, 근무가 끝날 때마다 브라우저에 저장됩니다.

### 실행 방법

```
npm install
npm run dev
```

화면에 나오는 주소를 브라우저에서 여세요. 키보드와 마우스가 필요합니다. 언어는 시작 화면이나 일시정지 메뉴에서 바꿀 수 있습니다.

| 키 | 동작 |
| --- | --- |
| WASD 또는 방향키 | 걷기 |
| 마우스 | 둘러보기 |
| E 또는 클릭 | 보고 있는 일 하기 (일부 작업은 길게 누르기) |
| 1–4, Enter, Backspace | 거스름돈 세기, 건네기, 다시 세기 |
| 1, 2 | 신분증 확인, 대답 고르기 |
| T | 첫날 배우기 건너뛰기 |
| Esc | 일시정지, 소리, 화질, 언어 |

느리게 움직이면 일시정지 메뉴의 화질에서 **부드럽게**를 고르세요.

매장과 상품은 모두 가상입니다. 사용한 외부 자료는 [CREDITS.md](CREDITS.md)에 있습니다.
