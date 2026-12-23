# Improvement loop: Slice 1, Ashen Reliquary

Every pass: read the scorecard, take the weakest item, change it, playtest it, commit, log it here.

## Rules
- Active first. The player aims, attacks, dodges. Nothing important happens on autopilot.
- Hard but fair. Every hit on the player was telegraphed and avoidable.
- Builds must change how you play, not only the numbers.
- Art is made from scratch, at one pixel scale, and stays inside the Ashen Reliquary ramps.
- Directions 2 and 3 stay playable in `styles.html` and tagged in git. Never delete them.
- Art direction belongs to the user. Offer options at checkpoints instead of deciding big look changes alone.
- Measurement scripts finish within about a minute. Commit locally on the slice branch. Push only when the user asks: `main` on GitHub is what friends play.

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

## Log

**Pass 1: rules and difficulty** (headless sim, 5 bot skill levels, 312 runs in about 14 s)
- Start: expert won 96%, boss died in 11 s, wraiths dealt 60-90% of all damage, skeletons dealt almost none.
- Slower wraith tell that stops tracking earlier, tougher and faster skeletons, more simultaneous attackers, steeper scaling, 24,000 HP boss.
- Builds were cosmetic: random picks won 93% against 97% for good picks. Added a chosen first blessing, one patron per card, Devotion, and stronger effects.
- Grave played itself (28% active damage). Spirits now hunt the foe you last struck.

**Pass 2: the boss and builds that decide runs** (60 runs per row)
- First browser playthrough: a Saint Cinder build killed the Abbot in 9 s. The scorecard had never measured fight length, so it was added.
- The Abbot now kneels behind a ward at 66% and 33%. Bell-bearers at the arena edge hold the ward; killing them staggers him. Bursts can no longer skip a phase. Bearers drop a flask.
- Spirits only fight for 1.5 s after the player lands a strike. They now count as active damage (this is partly a change of definition, not only of play).
- Lightning with no second target strikes the same foe again. Fever up; Bone Ward and Bone Choir down; Oath of Ash starts at 80 health; enemy damage ramps from 170 s.
- Result: expert 70%, random picks 27%, average 10%, novice 0%, no dash 0%. Patrons 68-73%. Oaths: Vigil 75%, Ash 60%. Boss fight 45 s.
- Still short: average wins 10% (target 12), Saint Cinder active damage 51% (target 55).
- Fixed: drawing crashed whenever a soul or spirit was west of the start point.
- Opening 18 seconds eased: a new player died in 7 s while still reading the controls hint. Average wins now 12-18%.

**Pass 3: art direction and readability** (Checkpoint 2)
- Three moods for the same slice, switched with M: Candlelit, Blood Moon (light of direction 2), Witchlight (light of direction 3).
- Three fully animated Abbots: Mitre, Antlers, Candle Crown. Chosen from the title screen, used in the fight.
- Slice has its own ground with quiet litter, so souls and flasks stand out. Characters are brighter than the stone.
- The boss was a white silhouette for most of the fight because every hit flashed him. Flash is now rate-limited (17% of frames).
- HUD hides behind menus. Afterimages draw behind the hero. Bots no longer save progress.
- Measured: 120 fps with 13 foes, 0.4 ms of script per frame. Production build works.

**Pass 4: the unkillable Abbot, Saint Cinder, and real tolls**
- **Serious bug, introduced in pass 2 and present in checkpoint 2:** the Abbot's health stopped exactly at 66% but the next phase needed it to be *below* 66%. With uneven browser timing about 75% of toll 0 fights would have jammed there for good. Bots never saw it because their clock is perfectly even. Both rules now use one number (`gateHp`).
- Added `npm run check`: every phase, ward and win at every toll, plus 400 fights with uneven clocks. The old rules fail it 263 times. The playtest table also flags jammed fights.
- Kindling reworked: striking a Burning foe flares it. Saint Cinder's active damage 48% to 58% (first time over target).
- Tolls were only bigger numbers. Each of the nine now adds a named rule, and the first relic comes early from toll 1 on. Expert wins (90 runs each): toll 1 69%, 2 67%, 3 58%, 5 26%, 9 3%.
- Skill (120 runs each): expert 66%, random picks 33%, average 13%, novice 2%.
- Saint Cinder, The Judge and Sister Rime have shaded crowns instead of flat ones.

**Pass 5: art that looks drawn** (user feedback: too much dithering, art does not look intentional. Their examples: god portraits, the start of Wrath, enemy attack warnings)
- Cause: every see-through thing was faked by deleting pixels in a dot grid, and portraits were tiny 3D renders. Dots covered 64% of the screen on the frame Wrath begins and about 7% of a normal fight.
- Renderer now blends for real. Light bands end where the painting changes (stones, cracks, folds) instead of in dots. The three original art directions keep the old look on purpose.
- Gods redrawn by hand as flat shapes at 142x100 with their own halo and a looping animation (`tools/bake/cel.ts` is the painter, `tools/bake/slice/gods.ts` the paintings). Relics get an altar in the same set.
- Attack warnings: solid rim, ink line, flat fill, a line that shows how far the blow has charged, arrowheads on charges.
- Wrath: ink impact frame, wings of light, then a ring of blades that spreads to its true reach. A halo stays while it lasts. All of it takes the colours of the patron who blessed Wrath.
- Blasts are a hard star that snaps into shards, with no noise.
- Measured: dots 0.1% on the Wrath frame, 0.1% on cards, 0.3-0.4% in fights. 4.4 ms per frame at 1280x720 on a 2x screen.

**Pass 6: sound rebuilt around tension** (user feedback: effects feel AI generated, too many chimes, no hover sound, music must create real tension. Direction and rules in `SOUND.md`)
- Cause: every effect was one prompt for a finished "epic" sound, in one take, with its own fake room. A chime detector found ringing in the old soul pickup, level-up, menu confirm and even the sword hit. Souls chimed 82 times a minute. The bell was used for six things.
- ElevenLabs now supplies only plain raw foley (22 short recordings: bones, canvas, chain, rope, gravel). `tools/audio/foley.ts` cuts them into takes and layers them with modelled weight: 55 sounds, 173 takes, one shared crypt reverb.
- The bell belongs to the Abbot. He tolls nine times during the run, closer each time.
- Music is ten layers on one harmony. A director reads the danger (foes near, blows charging, health, time) and fades layers. Heartbeat near death, a monks' procession from about 3:45, silence, then him.
- Pacing changed with it: deeper lulls between waves, 3.5 s of calm after an elite falls, and six seconds before the Abbot every foe drops dead and nothing rises.
- Hover sound removed. Cooldown-ready sparkle removed.
- New tools: `npm run tension` (music against danger, no audio), `dbg.ship()` renders a whole bot run offline, `tools/play/listen.ts` reports on it.
- Measured on an expert run: warnings heard over the mix 100% of 570, no clipping, fight -19 dB, silence before the Abbot -32 dB, chimes 0. Quiet to loud range 8-9 dB (target 10, still short).
- Balance after the pacing change: patrons 68-70% (160 runs each), expert 77%, random picks 20%, average 8% (60 runs, target 12-35, short), novice 0%.

**Pass 7: hand-drawn icons** (user feedback: skill icons feel bad, wants carefully handcrafted ones)
- Cause: 26 tiny 3D renders were recoloured and shared by 67 powers. Every attack blessing had the same sword.
- 71 new 24x24 tiles in `tools/bake/slice/icons.ts`, one for every blessing, relic, oath and starting move, each showing what it does. Sheet: `node tools/bake/iconsheet.ts`.
- Ability bar, cards, build strip and pause list resized so tiles are never cropped or scaled.
- Upgraded blessings that count foes or spirits no longer offer half a foe.
- 150 runs each: novice 0%, average 13%, expert 73%, random picks 23%, no dash 0%. Dots on screen 0.1% on cards, 0.3% in fights.

**Pass 8: a title screen for friends, and a Wrath you can feel** (user requests)
- Title: the empty map with five burning torches, the name, Play, and a small Options. A painted splash scene was tried and rejected by the user. **Keep menus simple and use the map; no splash art.**
- Options hold sound, music, screen shake, full screen, light, the Abbot and the early art directions. Also reachable from the pause menu. The M key is gone.
- Fire wipes the screen when you press Play, start, retry or quit. It is one shader step in `gl.ts` (`uBurn`).
- First visit: loading bar, 18.5 MB in all, clear message on phones. Slice textures ship as lossless WebP.
- Wrath rebuilt alone; the other 172 takes are bit for bit the same. The old one was -28 dB on laptop speakers and over in half a second. Now a thunder crack, then a choir, monks and organ tuned to D major that build for a second and lock with a second blow. In a fight it lands 9 dB over what is around it and holds for two seconds.

**Pass 9: music you always hear** (user request)
- The title and end-of-run music had been silent since pass 6: nothing ever turned that layer up. Offline renders only covered the run and the boss, so it was missed. `tools/play/music.ts` now runs the real mixer in `npm run check`; it fails on the old version.
- The run's bottom layer was a drone that laptop speakers barely carry (-34 dB above 200 Hz). It is now a tune: low cello, soft strings holding the chord, violas answering. With no foes, music is about 10 dB louder on laptop speakers than before.
- Danger adds to it sooner: full pulse at heat .26 (was .36), drums from .24 (was .40), strings and brass from .52 (was .62). From calm to near death the music still rises 9 dB.
- Opening boss layer has an upper voice, so it carries on small speakers. Default music volume 60% (was 50%).
- Menus take input as soon as the fire uncovers them; before, quick key presses were lost.
- Cost: quiet to loud range over a run is 8 dB (target 10). Warnings still heard 97% of the time.
- Never judge frame rate from the hidden browser pane. Any page that draws is held to about 33 fps there, then drops to 2-3: a page with one colour-changing box does the same. An empty page shows 120, which proves nothing. Time the GPU instead (oath screen: 3.4 ms a frame at 2048x1536, no long tasks).

**Pass 10: one hero, carved cards, recorded instruments** (user feedback)
- One hero (the Blade) and one Abbot (the Mitre). The other oaths and looks are gone from rules, menus and art; they are in git at `482e5a0`. Play goes straight into the run.
- First power at level 2: a choice between three patrons' strike blessings after four kills, about 12 s in. The first foe rises after 1.6 s of calm. `npm run check` now covers this.
- Cards are small gothic shrines with shutters in the patron's enamel: they rise shut, then open. Nothing can be picked until they are open (.62 s, .32 s after a reroll), for keys and mouse alike. The metal is the rarity: iron common, steel rare, gold epic, ember legendary and duo. Devotion is a row of candles.
- One carved style for everything else: `tools/bake/slice/frames.ts` draws health and boss bars, ability slots, panel corners, heading rule, Play plate and the crest. `node tools/bake/framesheet.ts out.png 3` prints them all. Dots on screen: 0.1-0.4%.
- Dead foes shook because the killing blow also staggers them and a dead foe's clock stops, so the one-pixel stagger shake never ended. Bodies now fall, lie still, and sink into the ground.
- Music: title, base tune and pulse are played from recorded cello, basses, violins and drums (nine short recordings) instead of synthesised strings. The old opening drums sounded E and F sharp under music in D; every new one is tuned to D or A. The layers above (`r2`, `r3`), which the user likes, are untouched. The boss still uses the synthesised strings.
- Balance after all of it (100 runs each, same seeds as the tuning; a 160-run set agreed): average 15%, expert 77%, random picks 35%, patrons 61-81%, tolls 1/2/3/5/9 at 70/60/53/32/4%. Without a starting power average fell to 7%. Kinder needs per level and a gentler crowd ramp brought experts back but not average, who lose the boss fight itself, so the Abbot hits for 17 instead of 22. Healing before the boss was tried and changed nothing.
- Boss fight by patron is still uneven (35-91 s).

## Art rules (from the user)
- Clean shapes, deliberate edges, flat areas of colour. Dithering is allowed only where it is placed on purpose, never as a stand-in for transparency.
- Every new screen or effect: `dbg.grain().dots` stays under 1%.
- Offer the user options at checkpoints before changing the look of heroes, foes or the world.

## Rules for the loop itself
- Run `npm run check` before every commit.
- Bots run on an even clock. Anything that depends on exact numbers also needs an uneven-clock check.

## Next
- Art: God portraits are parked by the user (three directions were offered). Cards on narrow windows use the simple layout.
- Music: the boss layers still use synthesised strings. If the user likes the recorded instruments, rebuild those too.
- Waiting on the user: mood, and how the new music and cards feel.
- Boss fight length still depends too much on the patron (The Judge 35 s, The Red Martyr 91 s, target 40-75).
- Blessing worth (`node tools/play/worth.ts`, one screening pass before pass 10, retest first): Martyr blessings are worth the most (Penance, Leech, Open Wounds), legendaries and most Judge and Cinder extras add little or nothing.
- Sound: only the user can judge how it feels. Ask about music, bell and hits. Quiet to loud range is 7 dB (one rendered run, pass 10) against a target of 10, partly the price of music that never stops. Get it back from effects, not by lowering the base music.
- Cleave is thin when facing straight up or down.
