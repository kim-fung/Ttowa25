# Ttowa25: Night Shift · 또와25: 야간 근무

[한국어](#한국어)

A cozy first-person browser game about working the 10pm to 6am shift at a Korean convenience store. *Ttowa* (또와) means "come again".

Ring customers up, restock shelves from the storeroom, and look after the people who stay to cook ramyeon and eat by the window. One shift takes about six minutes. Play in English, Korean or both at once.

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
| E or click | Scan, stock, wipe, chat (hold for some jobs) |
| 1 to 4, Enter, Backspace | Count change, hand it over, start again |
| Esc | Pause |

## Other commands

- `npm test`: game rules, including full simulated shifts
- `npm run build`: production files in `dist`, ready for any static host or an itch.io zip

## Where things are

- `src/data.ts`: products, customers, dialogue and balance numbers. Every line needs both `en` and `ko`. Start here to change the game.
- `src/layout.ts`: floor plan, collisions and customer pathfinding
- `src/game.ts`: the rules, with no 3D code
- `src/world.ts`, `src/models.ts`: the 3D store, products and people
- `src/ui.ts`, `src/style.css`: on-screen display and menus

All models, textures and sounds are generated in code. Fonts are Do Hyeon and IBM Plex Sans KR, both under the SIL Open Font License. The store and its products are fictional.

## 한국어

한국 편의점에서 밤 10시부터 아침 6시까지 야간 근무를 하는 아늑한 1인칭 브라우저 게임입니다. 상품을 계산하고, 창고에서 물건을 가져와 진열대를 채우고, 라면을 끓여 먹고 가는 손님들을 챙겨 주세요. 한 번 근무하는 데 약 6분이 걸립니다.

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
| E 또는 클릭 | 스캔, 진열, 청소, 대화 (일부 작업은 길게 누르기) |
| 1–4, Enter, Backspace | 거스름돈 세기, 건네기, 다시 세기 |
| Esc | 일시정지 |

매장과 상품은 모두 가상입니다.
