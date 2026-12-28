# Ttowa25: Night Shift

A cozy first-person browser game about working the 10pm to 6am shift at a Korean convenience store. *Ttowa* (또와) means "come again".

Ring customers up, restock shelves from the storeroom, and look after the people who stay to cook ramyeon and eat by the window. One shift takes about six minutes.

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

- `src/data.ts`: products, customers, dialogue and balance numbers. Start here to change the game.
- `src/layout.ts`: floor plan, collisions and customer pathfinding
- `src/game.ts`: the rules, with no 3D code
- `src/world.ts`, `src/models.ts`: the 3D store, products and people
- `src/ui.ts`, `src/style.css`: on-screen display and menus

All models, textures and sounds are generated in code. Fonts are Do Hyeon and IBM Plex Sans KR, both under the SIL Open Font License. The store and its products are fictional.
