# Improvement loop: Ashen Reliquary

## The game now
- **One hero**: three-strike combo that ends in a slam, dash (a perfect one slows foes and starts Vigil), Judgement, Wrath. No classes.
- **Five gods**: Saint Cinder (burn), The Judge (lightning), Sister Rime (cold), The Red Martyr (bleed), Old Sexton (spirits). They are families of blessings, not characters. `ember storm pale martyr grave` in the playtests means "a player who favours that god".
- 50 blessings, up to four relics a run, nine tolls (harder runs), one boss: the Hollow Abbot at 5:30. First power at level 2, about 12 s in. A win takes about six minutes.
- **Virtues**: eight plain modifiers that belong to no god (Reach, Might, Zeal, Swiftness, Readiness, Endurance, Vigour, Calling), up to three ranks each. Four times a run (0:34, 1:48, 3:04, 4:18) two shrines rise on either side of you. Stand inside one circle for four seconds in all and you win its virtue; the other crumbles. The first candle wakes skeletons.
- **Everything has a size and a length.** Any new attack must use `S.area()` for its radius and `S.last()` for how long it stays, and must be drawn at that radius. Sweeps and blasts are painted at several sizes, listed in `src/slice/sizes.ts`.
- **HUD rule**: round things fill up (souls round the level, blows round Wrath), square things are ready or not, and metal is rarity. An ornament appears only when it says something. What you hold is on the pause screen, not in play.
- **The end** (`src/slice/recap.ts`): the HUD leaves, the light goes out around the fallen (or morning comes), the verdict is carved, then one page: what ended it, five numbers against your best, the night as a line, what you held, what did the work. Giving up shows it too. Bests live in `localStorage` as `ashen.best`, the toll as `ashen.toll`. A new kind of damage or foe needs a name there (`npm run check` fails without one).
- **The Ash Tree** (`src/slice/ashtree.ts`, `TREE` in `src/sim/data.ts`, shape in `src/slice/treemap.ts`): every run leaves ash, also a lost one, and ash lights candles on a tree. Three limbs of four: a basic boost near the ground, two or three ranks each, and at the tip a talent that changes how you fight (Surge, Holy Fury, Mercy). `new Sim(seed, toll, tree)`; `S.lit(id)` is what a candle adds. Saved as `ashen.tree`. An empty tree must change nothing. Candles mean progress everywhere in this game: lit is yours, flickering is next.
- **One branch: `main`.** Every push goes live at yasg-beryl.vercel.app, where the user and their friends play.

## What the user wants next (their notes, in order)
The bar: "always have a really high bar". Inspired by Vampire Survivors and Death Must Die, with a super high amount of polish. Art and effects are refined on every pass, not once.
1. ~~**Sword and kill feel.**~~ First version done in pass 12 ("it's really all about the feeling of destroying monster"). Keep refining it.
2. ~~**Calmer HUD.**~~ Done in pass 13. Waiting on how it feels to the user.
3. ~~**Modifiers.**~~ Done in pass 14 (area, damage, attack speed, move speed, recovery, duration, health, experience).
4. ~~**End screen.**~~ Done in pass 15.
5. ~~**Meta progression, early form.**~~ Done in pass 16 (basic boosts and a talent tree).
6. **Randomised items.**

Each one is its own pass, finished and polished before the next starts.

## How a pass runs
1. Pull `main`. Read this file, the last log entries and `git log --oneline -8`. A number measured before the rules last changed is a hint, not a fact: measure it again.
2. Take the top item above, unless something is broken: bugs first.
3. Before building, look at it in the running game, at speed and frame by frame, and write down what great would look like in a few lines that can be checked.
4. Build it, look again, name what is still weak, and do at least one more round. First versions are not shipped.
5. `npm run check` always. `npm run playtest` when rules changed. Pictures of every screen touched, wide and at 960x600. `dbg.grain().dots` under 1%.
6. Log it here in ten lines or fewer. Keep the last three passes, move older ones to `HISTORY.md`. Update "The game now" when it changes, and delete what is no longer true.
7. Commit, `npm run build`, push to `main`, check that Vercel succeeded. Never push half a pass.

## Rules
- Active first. The player aims, attacks, dodges. Nothing important happens on autopilot.
- Hard but fair. Every hit on the player was telegraphed and avoidable.
- Builds must change how you play, not only the numbers.
- Art is made from scratch, at one pixel scale, inside the Ashen Reliquary ramps. Clean shapes, deliberate edges, flat colour. Dithering only where it is placed on purpose.
- The three early art directions stay playable in `styles.html`.
- Offer the user options before a big change to the look of the hero, foes or world. God portraits are parked until they bring them up.
- Menus stay simple and use the map. No splash art.
- The user also wants independent improvements, not only their list: "You can also make independant changes based on what you think is best. Always making sure you apply a high bar and critical eye before making changes."

## Targets (bot playtests: `npm run playtest`)
| Measure | Target |
|---|---|
| Idle bot survives | under 60 s |
| Novice win rate / median life | 0-8% / 2-4 min |
| Average win rate | 12-35% |
| Expert win rate | 55-80% |
| Expert who never dashes | under 15% |
| Damage from active play (attack, cast, dash, wrath, lightning, blade-commanded spirits) | over 55% |
| Best patron win rate minus worst (expert) | under 25 points |
| Levels per full run | 13-18 |
| Expert boss fight length | 40-75 s |
| Expert hands, random picks | at least 25 points below expert |
| Average with the whole Ash Tree | 45-60%, and tolls 3 to 9 still bite |

## Lessons
- Bots run on an even clock and browsers do not. Anything that depends on exact numbers needs an uneven-clock check (the Abbot once jammed at 66% health for good).
- A bot only shows what it knows how to use. Before calling a blessing weak, check that the bot plays the way the blessing asks.
- With 48 runs a win rate is only good to about 7 points. Retest outliers with 100 or more, on new seeds, before acting.
- When numbers stop mattering, look for a rule. Test one change at a time in throwaway copies.
- A stronger set of blessings makes the whole game easier. Rebalance the Abbot at the end of the pass, not blessing by blessing.
- Never judge frame rate from the hidden browser pane or from `shot.ts`. Time the GPU.
- `x % n` is negative west and north of the start. Use `Math.abs` when a position picks a frame. Bots play near the start, so run `tools/play/soak.ts` after touching `view.ts`.
- Sound is measured, never heard. Offline renders miss screens they do not visit.

## Next, smaller things
- Button labels always name keyboard keys, also when a gamepad is in use.
- Boss music still uses synthesised strings. If the user likes the recorded instruments, rebuild it too.
- Quiet to loud range is 7 dB against a target of 10. Get it back from effects, not by lowering the base music.
- Cleave is thin when facing straight up or down.
- Saint Cinder's boss fight is still a little short (38 s).
- Random picks are only just 25 points below the expert. If builds matter less, look at what virtues give first.
- Four virtues, up to four relics and 15 levels is a lot of rewards in six minutes. Watch whether shrines feel like a choice or a chore.
- Weakest blessings after pass 11 (`worth.ts`, 48 runs each, so retest before acting): Wildfire and Immolation (-15), Conductor (-9), Blood Price (-8), Twin Judgement (-7). Saint Cinder's extras are the thinnest set. Strongest: Final Verdict (+28), Red Communion (+21), Ossuary (+20).
- Waiting on the user: mood, and how the new music and cards feel.

## Log

**Pass 14: virtues and shrines**
- Before: only sword swings had a size, and it was drawn the same whatever the number said. Blasts from 34 to 100 across all used one picture. Nothing in a run gave you a reason to go somewhere.
- Size now reaches every swing, blast, flame, lightning jump, spirit, Judgement and Wrath. Duration reaches burning, frost, ground fire, spirits, wards, Vigil and Wrath. Sweeps are painted at four sizes and blasts at two to four, so nothing is stretched.
- Won in the world, not on another card screen: two shrines with the virtue in the niche, six candles that light as you hold the ground, a marker at the edge of the screen when a shrine or a dropped relic is out of view.
- Bleed bursts had no picture at all. They do now.
- Pause and end screens: a row of virtues with pips for rank, and three new numbers (damage, duration, recovery).
- Virtues made everyone stronger, random pickers most of all (20% to 57% wins), so: foes gain health faster, late blows hurt more, the Abbot has 38,000 health (was 26,000), Devotion gives 18% per blessing (was 16%), spirits hit for 13 (was 12).
- Result (100 runs each): novice 0%, average 23%, expert 75%, random picks 50%, no dash 0%. Gods (90 runs) 68 / 89 / 71 / 87 / 79%, 21 points apart. Boss fight 38 to 66 s. Tolls 1/2/3/5/9 at 78/77/65/38/8%.
- Two ranks of any virtue help an expert at toll 5 (`worth.ts 200 3300 virtues`): Reach most (+18 points of wins), Swiftness and Endurance least (+6, +7). Bots do not use speed well, so do not raise Swiftness on that alone.

**Pass 15: the end of a run**
- Before: the pause menu with another title. It never said what killed you or what your build did, the HUD sat on top of your death for two seconds, and everything in the world froze, arrows in mid-air included.
- The moment itself: the HUD goes, the light closes in on the hero, arrows fly on, fires burn out and the dead shuffle closer. Killing the Abbot turns the blue night into a warm morning and the hero straightens up. The verdict is carved letter by letter, in red for a death.
- The page: "Slain by an archer, 2:50 before the Abbot". Time, slain, slain in one blow, perfect dodges and level count up, each with your best under it. The night is a line of columns, one per five seconds, dark from where you fell to his bell. Point at anything you held (mouse, arrows) to read it and see when you took it.
- A victory names the toll it unlocked.
- Everything has arrived after two seconds. A click or key shows it at once, and nothing can be skipped by mashing in the first half second. Space no longer restarts, because it is the dash key.
- Also fixed: a gamepad could play but press nothing in a menu. It now can (stick or cross, A, B, Y to reroll, Start to pause).
- The rules only gained a memory (`log`, `m.pace`, `m.most`, `killer`): 48 seeded runs are identical to pass 14. 204 new checks compare the page with the run.
- One sound: the existing seal, lower, when the verdict starts.
- A crash found on the way, live since pass 12: a burning piece thrown to the west of the start asked for a negative animation frame, and nothing was drawn until it landed. Fixed. The live game now skips a missing picture instead of losing the frame, and the dev build still throws. `node tools/play/soak.ts` plays bots in four corners of the map while drawing.

**Pass 16: the Ash Tree**
- Before: nothing carried over but records and tolls. A lost run left you where you started.
- Now every run leaves ash: a pinch for every four slain, 10 for each virtue, up to 60 for the Abbot's health, 100 for killing him, 15% more per toll. Average runs leave about 180, so the first candle comes after one run and the whole tree (2,820 ash) after about fifteen.
- A bare old tree on a heap of ash. Buying the first candle of a limb sends fire up the wood, then the candle catches. Limbs you do not own stay cold. Twelve new hand-placed icons; six were redrawn after a first look.
- Reached from the page at the end of a run (the button glows when something can be lit) and from a small line on the title, which only appears once you have ash. Mouse, keys and gamepad. All ash can be taken back for free, after asking once.
- Balance: the first version took the average player from 22% to 70% wins, so every boost was cut by about a third. Final (100 runs each): novice 1%, average 34% with half a tree and 58% with all of it; expert 86%, and 91 / 78 / 38% at tolls 3 / 5 / 9 (65% at toll 3 and 8% at toll 9 without a tree). The tree is what opens the high tolls.
- Without a tree nothing changed: 48 seeded runs identical to pass 15. 95 new checks (costs, order, broken saves, every candle does what it says).
- `worth.ts 120 7700 tree` measures each candle; `playtest.ts` has a `tree` section.
- The baker packs better (`tools/bake/fit.ts`): the tree went in and the sheet is still a little shorter than before.
- Two sounds, both existing recordings: fire and the seal when a candle is lit.
