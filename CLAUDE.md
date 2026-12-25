# Judgment

A hard survivors-style action game for the browser. TypeScript, Vite, a custom WebGL2 renderer, no game engine. Everything is made from scratch by code in this repository. It was called Ashen Reliquary until pass 79: players' progress is still saved under `ashen.…`, so never rename those keys.

Read `LOOP.md` before changing the game (what the game is now, what the user wants next, how a pass runs, targets), `WORLD.md` before adding a foe, a place or anything on the map, `POWERS.md` before touching powers, `ITEMS.md` before items, `SPECS.md` before specializations, and `SOUND.md` before touching sound. `HISTORY.md` is old and describes heroes and screens that are gone.

## Never
- **Never push anything unfinished.** There is one branch, `main`, and every push goes live for the user and their friends. The user wants each finished pass pushed: `npm run check` and `npm run build` must pass, and you must have looked at the game. No other branches, no force pushes.
- Never commit keys, tokens or personal details. This repository is public.
- No splash art or painted scenes. The menu is the empty map with burning torches, the name, Play and Options. Everything else you do between runs is in the camp.
- No riddles on the screen. Headings, buttons, hints and rules use the simple words listed in `LOOP.md` ("Words on the screen").
- No hover sounds and no extra chimes. Only the Abbot has a bell. Base music is always audible; the one silence is the six seconds before the Abbot.
- No dot patterns or dithering standing in for transparency. Clean shapes, deliberate edges, flat colour.
- Leave the god portraits alone until the user brings them up.
- Do not change the look of heroes, foes or the world without showing the user options first.

## Commands
| | |
|---|---|
| `npm run dev` | the game, with the `dbg` tools in the page |
| `npm run check` | types, the knight, rules, items, paths, the newest foes and places, whole nights and music, side by side in 17 s. Run before every commit |
| `npm run playtest` | win rates of bots. One section at a time takes about a minute: `node tools/play/playtest.ts 140 skill` (or `patron`, `toll`, `tree`, `relic`, `kit`, `arms`, `books`, `path`, `law`, `flock`, `martyr`…), and `@average` for one kind of player. Targets are in `LOOP.md` |
| `node tools/play/worth.ts` | what each blessing is worth, or each virtue or candle: `worth.ts 130 5000 virtues` (or `tree`) |
| `node tools/play/soak.ts` | bots play far from the start while everything is drawn, to catch crashes and anything that steps back in a crowd and must not (hero, striking foes, the swing). Run after changing `view.ts`, about 45 s, and again with `other` after changing a path |
| `node tools/play/perf.ts` | how smooth a fight is, on the real graphics chip: the time of each frame, what it goes to, and how long the game stood still. `perf.ts "js to get there" 5 3024x1720 cpu` also lists the slowest functions. Run nothing else beside it |
| `npm run bake` | redraws the sprites (needs ffmpeg). `node tools/bake/main.ts S` does only this game's |
| `node tools/play/same.ts` | which sprites changed since the last commit, pixel by pixel. Run after every bake (needs ffmpeg) |
| `node tools/play/warnings.ts` | how often each foe's warning is heard over the mix. Run after changing sounds or music, about 80 s, or name a part: `night`, `late`, `abbot`. Add `g_hush` or `g_even` (or `g_pillar`, `g_swords`, `g_mercy`, `g_choir`, `g_coat`, `g_steps`) to hear it with that weapon, Libram, crown, coat or boots, `path`, `law` or `flock` to hear it as a Headsman, an Inquisitor or a Shepherd, `toll9` to hear a harder run, `candle` to fight the Abbot with his own candle |
| `npm run sound` | rebuilds effects and music from `tools/audio/raw` (needs ffmpeg) |
| `node tools/play/shot.ts out.png "js" 1280x720` | picture of the running game, in `.preview/` |

Node 22.18 or later runs the `.ts` files directly, so imports keep their `.ts` ending and there are no enums or parameter properties.

## Where things are
- `src/sim/`: the rules. Pure and seeded, shared by the game and the bots. No drawing or sound in here. `places.ts` says where the large places and their stones stand, `bodies.ts` keeps you and the dead out of each other, `ways.ts` holds the paths, `headsman.ts`, `inquisitor.ts` and `shepherd.ts` are the three there are. `librams.ts` is what Judgment becomes with each Libram, `choir.ts` what Wrath becomes with the first Hallowed item, `coat.ts` what a blow becomes with the second, `pilgrim.ts` what a dash leaves behind with the third. `miracles.ts` and `engines.ts` are the powers that fight by themselves, five each. `mourners.ts` holds the Pallbearer's lid and the Thurifer's ring, `haunts.ts` the places you walk to (the Sealed Vault and the Blood Font in it, `soul.ts` the Lost Soul, `tithe.ts` the Abbot's Tithe), `hearse.ts` the mini boss, `tolls.ts` what the harder runs add, `camp.ts` the yard between two runs: what stands in it and where, `tome.ts` what the book in the camp says (everything new has to be in it), `stage.ts` the small scenes that show it.
- `src/slice/`: `main.ts` screens and input, `view.ts` world, `knight.ts` the knight, painted while you play (`knight.worker.ts` does it beside the game), `hud.ts` cards and menus, `globe.ts` the globe of blood that shows your health, `notes.ts` which damage numbers are written and where, `blaze.ts` where the flames of burning ground stand, `places.ts` what burns and glows in the large places, `flail.ts` the Abbot's bell on its chain, `lesson.ts` what a new player is taught, `recap.ts` the end of a run, `pads.ts` what keys and gamepad buttons are called and which keyboard the player has, `ashtree.ts` the talent tree, `bag.ts` the inventory, `camp.ts` the camp between two runs, `tome.ts` the open book (`tomemap.ts` its measures), `path.ts` the page where you choose a path (`pathmap.ts` its measures), `headsman.ts`, `inquisitor.ts` and `shepherd.ts` what the paths look like in play, `librams.ts` the pillar, the swords and the lily, `choir.ts` the wave at the end of a Wrath, `coat.ts` the nails of the Coat, `pilgrim.ts` your likeness in ash, `miracles.ts` and `engines.ts` what the powers look like, `mourners.ts` what the Pallbearer and the Thurifer leave in the air, `haunts.ts` the vault and the font (`wicks.ts` where every place's candles stand), `soul.ts` the child and her gate, `tithe.ts` the Abbot's altar and the candles he plants, `hearse.ts` the Hearse, `tolls.ts` the standard and the bones of the harder runs, `chart.ts` the map in the corner (it, the globe and the skills are drawn in finer pixels: `Renderer.trim` in `src/gl.ts`, sizes in `TRIMS`), `spoils.ts` the chests you open after a run, `sound.ts` what plays when, `audio.ts` the mixer.
- `tools/bake/`: sprites. `slice/knight.ts` how the knight stands, walks, runs and strikes (the game uses it too, so nothing from Node in there, in `raster.ts`, `rig.ts`, `mesh.ts`, `math.ts` or `img.ts`; look at `dbg.v.knight`), `slice/frames.ts` interface metalwork, `slice/globe.ts` the globe and the frames of the skills, `slice/icons.ts` icons, `slice/items.ts` the chest, `slice/arms.ts` what the weapons leave in the air and on the floor, `slice/wardrobe.ts` the inventory's furniture, `slice/slab.ts` the stone of the paths, `slice/chalk.ts` lines, necks and the hanging blade, `slice/court.ts` nails and the hammer, `slice/fold.ts` the Shepherd's crook, stakes and lambs, `slice/coat.ts` the nails of the Coat, `slice/pilgrim.ts` the two cuts that meet, `slice/librams.ts` falling swords and petals, `slice/mourners.ts` the Pallbearer and the Thurifer, `slice/haunts.ts` the vault and the font, `slice/soul.ts` the child and her gate, `slice/tithe.ts` the altar and the great candles, `slice/hearse.ts` the Hearse, `slice/tolls.ts` the standard and the bones that rise again, `slice/chart.ts` the map and its signs, `slice/tome.ts` the book in the camp and `slice/leaves.ts` its pages, `slice/hound.ts` the hound that hunts for you, `slice/relief.ts` the painter that lights them, `slice/type.ts` the three typefaces, `cel.ts` the flat painter.
- `tools/audio/`: `foley.ts` effects, `score.ts` music, `raw.ts` fetches recordings from ElevenLabs. That costs the user credits, so ask first.
- `styles.html` holds the three early art directions. Keep them playable.

## Looking at the game
`window.dbg` in the dev build: `start()`, `teach()` (a run as a new player gets it), `sim(seconds)`, `S` (the run), `H` (interface), `T` (the Ash Tree), `L` (the inventory), `P` (the path), `O` (the chests at the end), `K` (the book), `camp('title')` (the camp, or `'run'` to come in by the gate), `homeward()` (ends the run there), `draw()`, `bot('expert', 'ember')` (the god is optional), `grain().dots` (share of the screen in dot patterns, keep under 1%), `await strip({ n, every, cols, w, h, zoom })` (frames side by side, for judging motion in one picture). Look at every visible change before calling it done. You cannot hear: measure sound, and say that only the user can judge it.

## In a cloud session
- `tools/cloud/setup.sh` has already installed packages and ffmpeg. Its line at the start says if something is missing.
- There is no Browser pane. Use `tools/play/shot.ts` and open the picture. Chrome draws in software there, so never judge frame rate from it.
- The machine is temporary: push finished work to `main`, or it is lost. Pull first.
- One session at a time on the same files. Ask the user whether the loop on their computer is running before starting game work.
