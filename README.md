# Ttowa25: Night Shift · 또와25: 야간 근무

**English** · [한국어](README.ko.md)

A cozy first-person game about working the 10pm to 6am shift at a Korean convenience store. *Ttowa* (또와) means "come again".

### [▶ Play in your browser](https://kim-fung.github.io/Ttowa25/)

Works with a keyboard and mouse, or on a phone or tablet. No download or account.

![The Ttowa25 storefront at night, with regulars eating at the window](docs/store.jpg)

## The job

Ring people up, count change, check IDs, take parcels, and keep the shelves and the hot chicken case full. Look after the ones who stay for ramyeon. A night takes about six minutes, and your progress is saved in your browser.

![A crowd of customers: a street musician, a nurse, a trainee, a hiking auntie, a neighbour in pyjamas, a traveller, a student in a padded coat, a delivery rider and a small child](docs/people.jpg)

The street fills up over your first few nights, with night nurses, delivery riders, neighbours in pyjamas and hikers who are up before the sun.

| | |
| --- | --- |
| ![Scanning snacks at the till](docs/till.jpg) | ![A student asking for the hottest ramyeon](docs/library.jpg) |
| **Work the till.** Scan, take payment, hand over the bag. | **Recommend a ramyeon.** People say what they feel like, and you find the flavour that fits. |
| ![A lost child in the jelly aisle](docs/child.jpg) | ![Two regulars at the window under a neon sign](docs/window.jpg) |
| **Help people out.** A lost child, a sleeper at the window, someone who can't find the seaweed. | **Get to know the regulars.** Four people, ten nights and two endings shaped by what you say. |
| ![The store in the first snow](docs/snow.jpg) | ![Choosing mint signs, sage walls and a terrazzo floor](docs/makeover.jpg) |
| **Stay for the seasons.** Six special nights, from cherry blossom to Christmas. | **Make it yours.** Choose the signs, walls and floor, put your name on the badge, and name and dress the cat. Your profit also buys equipment, new products and decorations. |
| ![A cork board with a receipt, a paw print and a child's drawing](docs/board.jpg) | ![Sunrise over the store at 6am](docs/morning.jpg) |
| **Fill the board.** Ten keepsakes from the people you've helped go up by the till and stay there. | **See the sun come up.** Every morning has a memory, a look at tomorrow and a postcard to send. |

Collect all 18 flavours in the flavour book:

![The flavour book with ten of eighteen flavours found](docs/book.jpg)

## Controls

| Keyboard and mouse | | Phone or tablet | |
| --- | --- | --- | --- |
| WASD | Walk | Left thumb | Walk |
| Mouse or arrows | Look | Drag anywhere else | Look |
| E or click | Use what you're looking at (hold for some jobs) | Tap it, or its label | Scan, take or talk |
| 1 to 4, Backspace | Count change, take one back | Press and hold | Stock, clean or refill |
| 1 to 3 | Answer, reply or give directions | On-screen buttons | Change, replies and pause |
| B | Flavour book | | |
| T | Skip the first lessons, or close a tip | | |
| Esc | Pause and settings | | |

You can play in English, Korean or both at once. **Graphics** starts on **Automatic**, which adjusts to your device in the first few seconds. If it still runs slowly, choose **Low** on the title screen or in the pause menu, and check that hardware acceleration is on in your browser.

## Touchpad not responding while you walk?

Windows pauses the touchpad for a moment after each key press. To turn that off, press **Windows + R**, enter `ms-settings:devices-touchpad`, open **Taps** and set **Touchpad sensitivity** to **Most sensitive**. You can also look around with the arrow keys or use a mouse.

## Run it yourself

```
npm install
npm run dev
```

- `npm run dev -- --host` also lets you open it on a phone on the same Wi-Fi
- `npm test` checks the game rules, with a simulated clerk playing all ten story nights and every season
- `npm run build` puts a ready-to-host copy in `dist`

Every push to `main` is tested, built and published to GitHub Pages.

## Found a problem?

[Open an issue](https://github.com/kim-fung/Ttowa25/issues/new/choose) in English or Korean. Corrections to the Korean text are very welcome.

## How it's made

TypeScript, [Vite](https://vite.dev) and [three.js](https://threejs.org). The store, characters, packaging, signs, music and voices are all made in code.

| File in `src` | What it holds |
| --- | --- |
| `data.ts`, `story.ts` | Products, flavours, prices, regulars, nights and seasons. Start here to change the game. |
| `game.ts`, `save.ts`, `layout.ts` | The rules, saved progress and floor plan, with no 3D code |
| `tips.ts` | The one-time tips that introduce each feature |
| `world.ts`, `cat.ts`, `counter.ts`, `people.ts`, `aside.ts` | Everything that moves |
| `extras.ts` | Keepsakes, the manager's nightly favour, things customers notice and tomorrow's forecast |
| `store.ts`, `street.ts`, `decor.ts`, `board.ts` | The store, the street, decorations, seasonal looks and the keepsake board |
| `packs.ts`, `stock.ts` | Packaging and how it fills the shelves |
| `build.ts`, `materials.ts`, `paint.ts` | Shared drawing tools |
| `pace.ts` | Automatic graphics quality |
| `postcard.ts` | The morning postcard |
| `audio.ts` | Music, voices and sounds |
| `main.ts`, `player.ts`, `touch.ts`, `ui.ts`, `style.css` | Start-up, controls, menus and on-screen display |

## Licence

The code is under the [MIT licence](LICENSE). See [CREDITS.md](CREDITS.md) for the fonts and surfaces, which have their own licences. The store, its brands and its products are fictional.
