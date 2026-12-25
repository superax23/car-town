# Car Town

[中文](README.md)

[在线试玩 · Play](https://superax23.github.io/car-town/) · [离线下载 · Download](https://github.com/superax23/car-town/releases/latest/download/car-town.html)

A Chinese-language vehicle game designed for children around age four. Tap and drag to paint a car, build a bridge, or help a lost animal get home. Built with TypeScript, Three.js and Vite. No game account or backend required.

![Six districts on the town map](docs/town.png)

## First drive

The map has six districts. Start with the red garage at the upper left. Pick a vehicle, drag to rotate it and tap the horn. Follow the hand cue to try a new action. The back arrow returns to the previous screen. The interface and most voice prompts are in Chinese.

## Garage and vehicle care

| Garage | Paint shop |
| --- | --- |
| ![Garage](docs/play.png) | ![Paint shop](docs/paint.png) |
| Check the gauges, switch vehicles and try the horn. | Pick a body color, add a sticker and take a test drive. |

| Service area | Car wash |
| --- | --- |
| ![Service area](docs/service.png) | ![Car wash](docs/wash.png) |
| Choose from six stops, including parking, charging and repairs. | Rub the car to spread the foam, then rinse it off. |

## Construction, city jobs and rescue

| Treasure mine | Harbor |
| --- | --- |
| ![Treasure mine](docs/mine.png) | ![Harbor](docs/port.png) |
| Uncover six treasures, load the truck and sort the haul. | Use the crane to load cargo, match colors or transport cars. |

| City bus | Fire station |
| --- | --- |
| ![City bus](docs/bus.png) | ![Fire station](docs/fire.png) |
| Choose a bus and pick up passengers at the stop. | Answer a call and choose a park, shop or high-rise rescue. |

In **建筑工地 → 快乐修路 → 拼小路**, drag straight or curved road pieces into gaps, or tap a piece and a gap. The car follows each connected stretch to the house you built. On the next run, try predicting the missing shape from the two road ends.

Beyond these scenes, build a house or bridge, repair a road, deliver parcels or help a lost animal get home.

## Driving park

Take a road trip, try a race or pick a kart color and weave through the pine forest.

![Karts on the pine forest track](docs/kart.png)

## Parent center and backups

On the home map, tap the gear at the top right and choose **家长中心** (Parent Center). Tap **完成** (Done) or press Esc to close it. The home settings menu also has **声音** (Sound) and **全屏** (Full Screen) switches. Choose **关于** (About) to check the game version.

- **使用时间 (Play time)** shows the last seven days in this browser. The timer excludes maps, the parent center, result screens, background time and inactivity beyond one minute. Break reminders default to every 15 minutes of play. Five minutes away resets the interval. Daily reminders are off by default. Both are adjustable and optional. They appear at the end of a round or on returning to the map and never block play.
- **探索记录 (Exploration)** shows vehicles seen, completed projects and jobs, the most recent interaction for each practice item, and ideas for playing together offline. Try asking your child to recognize a similar vehicle in another color. Play time and practice records cannot measure mastery.
- **存档备份 (Backups)** exports vehicle customizations and condition, town projects, completed tasks, practice records and preferences as JSON. Transfer the file to the new device and select it here. Check the date and vehicle before confirming. Restore replaces the current game save and reloads the page, so export the previous save first. Play time stays in the original browser. Unfinished rounds are excluded.

## How the game works

Three.js renders the vehicles and 3D scenes. TypeScript handles the activities and HTML/CSS provides touch controls. Vehicle colors and condition are stored in the current browser. Clearing site data can reset them. Progress does not sync across devices.

| Source | Responsibility |
| --- | --- |
| `src/main.ts`, `src/town.ts` | Startup, district map and navigation |
| `src/car.ts`, `src/fleet.ts` | Vehicle models, colors and accessories |
| `src/cityWorld.ts`, `src/cityJobs.ts` | City scenery and job sequences |
| `src/guidance.ts`, `src/sounds.ts` | Interaction hints and vehicle sounds |
| `src/family.ts`, `src/playTime.ts`, `src/backup.ts` | Parent center, play time and save transfer |
| `vite.config.ts` | Single-file build |

## Run locally

Use Node.js 22.x (22.12 or later), npm and a WebGL 2 browser. From the project root, run the following commands.

```sh
npm ci
npm run dev
```

Open the URL printed by Vite. To try the game on a phone over trusted Wi-Fi, run `npm run dev -- --host` and open the Network URL on the same network. Press Ctrl+C when finished.

## Build and deploy

Run `npm run build` to type-check and bundle the game. Preview with `npm run preview`, serve `dist/` on a static host or open a local copy of `dist/index.html` offline in a desktop browser. Bookmarking a URL on a phone does not guarantee offline access.

For a public GitHub repository, select **Settings → Pages → Source → GitHub Actions**. Run **Actions → Deploy GitHub Pages → Run workflow** on main. Later pushes to main deploy automatically. Private repositories skip deployment. Find the site URL in the deployment output.

## License

Released under [MIT](LICENSE). The page embeds a horn clip generated with Sound and uses Web Audio for other vehicle effects. The offline page includes the [Three.js license](THIRD_PARTY_NOTICES.md).

[Contributing](CONTRIBUTING.md) · [Changelog](CHANGELOG.md)
