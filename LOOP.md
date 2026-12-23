# Improvement loop: Ashen Reliquary

## The game now
- **One hero**: three-strike combo that ends in a slam, dash (a perfect one slows foes and starts Vigil), Judgement, Wrath. No classes.
- **Five gods**: Saint Cinder (burn), The Judge (lightning), Sister Rime (cold), The Red Martyr (bleed), Old Sexton (spirits). They are families of blessings, not characters. `ember storm pale martyr grave` in the playtests means "a player who favours that god".
- 50 blessings, up to four rolled relics a run, nine tolls (harder runs), one boss: the Hollow Abbot at 5:30. First power at level 2, about 12 s in. A win takes about six minutes.
- **Virtues**: eight plain modifiers that belong to no god (Reach, Might, Zeal, Swiftness, Readiness, Endurance, Vigour, Calling), up to three ranks each. Four times a run (0:34, 1:48, 3:04, 4:18) two shrines rise on either side of you. Stand inside one circle for four seconds in all and you win its virtue; the other crumbles. The first candle wakes skeletons.
- **Everything has a size and a length.** Any new attack must use `S.area()` for its radius and `S.last()` for how long it stays, and must be drawn at that radius. Sweeps and blasts are painted at several sizes, listed in `src/slice/sizes.ts`.
- **HUD rule**: round things fill up (souls round the level, blows round Wrath), square things are ready or not, and metal is rarity. An ornament appears only when it says something. What you hold is on the pause screen, not in play.
- **The end** (`src/slice/recap.ts`): the HUD leaves, the light goes out around the fallen (or morning comes), the verdict is carved, then one page: what ended it, five numbers against your best, the night as a line, what you held, what did the work. Giving up shows it too. Bests live in `localStorage` as `ashen.best`, the toll as `ashen.toll`. A new kind of damage or foe needs a name there (`npm run check` fails without one).
- **The Ash Tree** (`src/slice/ashtree.ts`, `TREE` in `src/sim/data.ts`, shape in `src/slice/treemap.ts`): every run leaves ash, also a lost one, and ash lights candles on a tree. Three limbs of four: a basic boost near the ground, two or three ranks each, and at the tip a talent that changes how you fight (Surge, Holy Fury, Mercy). `new Sim(seed, toll, tree)`; `S.lit(id)` is what a candle adds. Saved as `ashen.tree`. An empty tree must change nothing. Candles mean progress everywhere in this game: lit is yours, flickering is next.
- **Relics are rolled** (`rollItem` in `src/sim/data.ts`): one of 14 rules, a quality (Worn, Blessed, Holy = iron, steel, gold), and no, one or two marks that also name it ("Cruel Glass Eye of the Ox"). Marks before the name are general and small, most marks after it belong to a god and are large, so they reward a build. A casket's light shows its best relic. `S.relics` is a Map of items, `S.mark(id)` is what all marks add.
- **The Reliquary** (`src/slice/shelf.ts`, measures in `shelfmap.ts`): relics you find come home, also when you fall. Twelve niches, one relic hangs in the sunburst and starts the next run with you as one of the four. The Abbot always leaves a Holy one. Any can be burned for ash. Saved as `ashen.relics`.
- **One branch: `main`.** Every push goes live at yasg-beryl.vercel.app, where the user and their friends play.

## What the user wants next (their notes, in order)
The bar: "always have a really high bar". Inspired by Vampire Survivors and Death Must Die, with a super high amount of polish. Art and effects are refined on every pass, not once.
1. ~~**Sword and kill feel.**~~ First version done in pass 12 ("it's really all about the feeling of destroying monster"). Keep refining it.
2. ~~**Calmer HUD.**~~ Done in pass 13. Waiting on how it feels to the user.
3. ~~**Modifiers.**~~ Done in pass 14 (area, damage, attack speed, move speed, recovery, duration, health, experience).
4. ~~**End screen.**~~ Done in pass 15.
5. ~~**Meta progression, early form.**~~ Done in pass 16 (basic boosts and a talent tree).
6. ~~**Randomised items.**~~ Done in pass 17 (rolled relics and the Reliquary).

Their list is done, so passes are now independent improvements, one at a time, in this order unless they say otherwise:
7. **A bigger world to fight in.** The foes and the ground are the same from the first minute to the last. Look at waves with a shape, one or two new foes with their own telegraph, and places on the map worth walking to. New foes are new art: show the user options first.
8. **Blessings that change how you play.** The weakest set (Wildfire, Immolation, Conductor, Blood Price, Twin Judgement), and more duos.
9. **Art and effects, again.** Judgement, the giant's fall, Cleave straight up and down, the slam that hides the hero.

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
| Average with the whole Ash Tree | 45-60% (up to 65% with a Holy relic too), and tolls 3 to 9 still bite |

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
- Saint Cinder's boss fight is short (34 s, the others 40 to 63).
- Four virtues, up to four relics and 15 levels is a lot of rewards in six minutes. Watch whether shrines feel like a choice or a chore.
- Weakest blessings after pass 11 (`worth.ts`, 48 runs each, so retest before acting): Wildfire and Immolation (-15), Conductor (-9), Blood Price (-8), Twin Judgement (-7). Saint Cinder's extras are the thinnest set. Strongest: Final Verdict (+28), Red Communion (+21), Ossuary (+20).
- Waiting on the user: mood, and how the new music and cards feel.

## Log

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

**Pass 17: rolled relics and the Reliquary**
- Before: fourteen fixed relics, the same card every time, gone when the run ended.
- Now each one is rolled. The card's metal is its quality, its name is its marks, and the empty half of the card holds them. In the world the casket sends up light: none, a thin blue shaft, or a tall golden one.
- They come home to a gilded cabinet with velvet niches, reached from the end of a run (with a count of new ones), the title and the Ash Tree (E switches between the two). Choosing one makes it fly up into the sunburst, which lights. When the shelf is full, the plainest and oldest makes room and turns to ash.
- The Abbot always leaves a Holy relic, named on the victory page.
- Balance: with the first numbers random picks won 68% against the expert's 76%, so builds stopped mattering. General marks were cut by a third, god marks raised, foes grow a little faster, late blows hurt slightly more, the Abbot has 41,000 health (was 38,000).
- Final (100 runs each): novice 0%, average 23%, expert 77%, random picks 41%, no dash 0%. Gods 69 / 88 / 77 / 85 / 69%. Tolls 1/2/3/5/9 at 82/70/69/43/7%. With a Holy relic from home: average 26%, expert 87%. With the whole tree as well: average 63%, expert 78% at toll 5 and 40% at toll 9.
- 1,366 new checks: rolls, names, every mark does something, broken saves, no relic offered twice, the Abbot always pays.
- Also fixed: in small windows the chains of the choice screen ran through its heading.
- No new sounds: the seal when a relic is hung, fire when one is burned.
