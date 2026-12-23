# Improvement loop: Ashen Reliquary

## The game now
- **One hero**: three-strike combo that ends in a slam, dash (a perfect one slows foes and starts Vigil), Judgement, Wrath. No classes.
- **Five gods**: Saint Cinder (burn), The Judge (lightning), Sister Rime (cold), The Red Martyr (bleed), Old Sexton (spirits). They are families of blessings, not characters. `ember storm pale martyr grave` in the playtests means "a player who favours that god".
- 50 blessings, up to four relics a run, nine tolls (harder runs), one boss: the Hollow Abbot at 5:30. First power at level 2, about 12 s in. A win takes about six minutes.
- **One branch: `main`.** Every push goes live at yasg-beryl.vercel.app, where the user and their friends play.

## What the user wants next (their notes, in order)
The bar: "always have a really high bar". Inspired by Vampire Survivors and Death Must Die, with a super high amount of polish. Art and effects are refined on every pass, not once.
1. ~~**Sword and kill feel.**~~ First version done in pass 12 ("it's really all about the feeling of destroying monster"). Keep refining it.
2. **Calmer HUD.** "The main icons feel too much. We want ornaments but that have a purpose. The UI should feel intentional." Powers taken move behind the pause screen, main skills sit on top of the health bar. Also: the empty experience bar looks like a black strip along the top of the screen.
3. **Modifiers.** Area of effect that applies to most things, move speed, and other standard ones.
4. **End screen.** Clean, recaps the whole run.
5. **Meta progression, early form.** Basic boosts and a talent tree.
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

## Lessons
- Bots run on an even clock and browsers do not. Anything that depends on exact numbers needs an uneven-clock check (the Abbot once jammed at 66% health for good).
- A bot only shows what it knows how to use. Before calling a blessing weak, check that the bot plays the way the blessing asks.
- With 48 runs a win rate is only good to about 7 points. Retest outliers with 100 or more, on new seeds, before acting.
- When numbers stop mattering, look for a rule. Test one change at a time in throwaway copies.
- A stronger set of blessings makes the whole game easier. Rebalance the Abbot at the end of the pass, not blessing by blessing.
- Never judge frame rate from the hidden browser pane or from `shot.ts`. Time the GPU.
- Sound is measured, never heard. Offline renders miss screens they do not visit.

## Next, smaller things
- Boss music still uses synthesised strings. If the user likes the recorded instruments, rebuild it too.
- Quiet to loud range is 7 dB against a target of 10. Get it back from effects, not by lowering the base music.
- Cleave is thin when facing straight up or down.
- Saint Cinder's boss fight is a little short (38 s).
- Weakest blessings after pass 11 (`worth.ts`, 48 runs each, so retest before acting): Wildfire and Immolation (-15), Conductor (-9), Blood Price (-8), Twin Judgement (-7). Saint Cinder's extras are the thinnest set. Strongest: Final Verdict (+28), Red Communion (+21), Ossuary (+20).
- Waiting on the user: mood, and how the new music and cards feel.

## Log

**Pass 10: one hero, carved cards, recorded instruments** (user feedback)
- One hero (the Blade) and one Abbot (the Mitre). The other oaths and looks are gone from rules, menus and art; they are in git at `482e5a0`. Play goes straight into the run.
- First power at level 2: a choice between three patrons' strike blessings after four kills, about 12 s in. The first foe rises after 1.6 s of calm. `npm run check` now covers this.
- Cards are small gothic shrines with shutters in the patron's enamel: they rise shut, then open. Nothing can be picked until they are open (.62 s, .32 s after a reroll), for keys and mouse alike. The metal is the rarity: iron common, steel rare, gold epic, ember legendary and duo. Devotion is a row of candles.
- One carved style for everything else: `tools/bake/slice/frames.ts` draws health and boss bars, ability slots, panel corners, heading rule, Play plate and the crest. `node tools/bake/framesheet.ts out.png 3` prints them all. Dots on screen: 0.1-0.4%.
- Dead foes shook because the killing blow also staggers them and a dead foe's clock stops, so the one-pixel stagger shake never ended. Bodies now fall, lie still, and sink into the ground.
- Music: title, base tune and pulse are played from recorded cello, basses, violins and drums (nine short recordings) instead of synthesised strings. The old opening drums sounded E and F sharp under music in D; every new one is tuned to D or A. The layers above (`r2`, `r3`), which the user likes, are untouched. The boss still uses the synthesised strings.
- Balance after all of it (100 runs each, same seeds as the tuning; a 160-run set agreed): average 15%, expert 77%, random picks 35%, patrons 61-81%, tolls 1/2/3/5/9 at 70/60/53/32/4%. Without a starting power average fell to 7%. Kinder needs per level and a gentler crowd ramp brought experts back but not average, who lose the boss fight itself, so the Abbot hits for 17 instead of 22. Healing before the boss was tried and changed nothing.
- Boss fight by patron is still uneven (35-91 s).

**Pass 11: blessings worth taking, and a fair boss fight for every god**
- Measured first (3,120 runs): most Judge extras and Stillness made the player *worse*, Absolute Zero was a legendary worth nothing, and the boss took 35 to 91 s depending on the god.
- Causes were rules, not numbers. Static Charge boosted the first strike after a dash, but a dash resets the combo, so it always boosted the weakest one. Execution raised critical damage for players who crit 5% of the time. Bleed did a flat 50 to a 24,000-health boss.
- Reworked: Static Charge makes the strike after a dash the slam. Thunderstep blasts at both ends. Twin Judgement is real lightning. Execution always crits foes under 20% health. Stillness freezes everyone around a perfect dash. Absolute Zero passes the freeze on when a frozen foe dies. Bleed bursts add 0.8% of the foe's health. Leech and Vitality heal less, Ossuary raises one spirit fewer.
- Lightning loses more per jump and wastes more on a lone target. The Abbot has 26,000 health and hits for 21 (was 24,000 and 17), because better blessings made everything easier.
- Bots dash into the fight when their build pays for dashing.
- Result (120 runs each): novice 0%, average 23%, expert 78%, random picks 25%, no dash 0%. Gods 56 / 75 / 64 / 78 / 57% (Cinder, Judge, Rime, Martyr, Sexton), 22 points apart. Boss fight 38 / 40 / 63 / 57 / 55 s. Tolls 1/2/3/5/9 at 75/67/53/28/4%.
- On small windows the card icon covered the first letters of the text. It now sits in the empty top corner.
- Housekeeping: one branch (`main`), history split out, the two retired heroes removed from the sprite code (all 2,018 frames redrawn identical).

**Pass 12: foes break, and fire is fire**
- Before: every foe sagged into the same heap on the spot, and the dash fire was three dim red discs that looked like an enemy warning.
- A killing blow now breaks the body into its real pieces (24 painted ones: skulls, ribs, bones, swords, bows, hoods, halos, ice), thrown the way the blow went. They bounce, lie dimmed, then sink. A slam throws them up and outward.
- Death shows its cause: burned foes char and scatter burning bones, lightning flashes them black and white, frozen ones shatter, spirits go up in wisps, giants fall and shake the ground.
- Hits leave a sharp gash across the line of the swing, at most two per swing. The camera is pushed along the blow. Pauses grow with the number killed but come out of a budget: 7-12% of the time in bot fights.
- Dash fire and Pyre are tongues of flame standing on exactly the ground that burns, over scorched stone that cools and outlasts them. No outline.
- Sounds come from existing recordings only: ice shatter, fire, a low knock for three or more kills.
- Drawing costs 0.1 ms of script a frame in a fight, dots 0.3-0.4%. No rule changed: 40 runs each gave average 18%, expert 80%, no dash 0%, in line with pass 11.
- New tools: `dbg.strip()` lays frames side by side over the page (options in `src/slice/strip.ts`), `node tools/bake/tumblesheet.ts out.png 4` prints the pieces.
- Still weak: the giant falls stiffly, and a big slam hides the hero for about a tenth of a second.
