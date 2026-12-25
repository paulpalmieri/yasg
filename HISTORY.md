# History: passes 1 to 73

How the game got here. Read it only to learn why something is the way it is.
**It describes things that no longer exist:** three heroes ("oaths": Blade, Vigil, Ash), three looks for the Abbot, a first blessing chosen before the run. Do not test or balance for them.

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

**Pass 13: a calmer HUD**
- Before: four gilded niches in the middle, health in one corner, up to 15 icons in another, and an experience strip across the top that looked like a glitch when empty.
- Now one object at the bottom centre. The skills stand on a ledge, and the ledge is the health bar, with a notch every 25 health. Level sits in a ring of souls on the left, Wrath in a ring of grace on the right. Rays appear behind Wrath only when it is ready.
- A skill's frame is bare until blessed, then iron, steel or gold for its rarity. Dash charges are small lozenges on its frame. Vigil shows on the Attack frame, which is what it strengthens.
- Key hints leave once a skill has been used a few times. After the first blessing a line says where to find what you hold.
- Pause screen: a row per god with candles for devotion, a row of relics, and a panel that describes the one you point at (mouse, or arrows) with your numbers under it. The old one silently left out powers that did not fit: at 960x600 it showed 5 of 15. Tested with 21 powers at 960x600 and in a tall window.
- `sim.sheet()` is the list of numbers. Pass 14 (modifiers) should add to it.
- The display letters gained numerals (`type.ts`), which the end screen can use.
- No rules changed: the same 612 seeded bot runs gave identical results.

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

**Pass 18: formations, and a night with a shape**
- Before: one loner every 0.4 s at a random spot, all night. Between one and three foes were close to you from the first minute to the last, and a slam that can kill ten rarely had ten to hit.
- Now eight formations a run (0:56, 1:30, 2:07, 2:50, 3:31, 4:08, 4:38, 5:03), in a different order each time and never the same twice in a row. The first is always a Noose or a Tide. They rise together, march in step, and most bring 10 to 13 foes close at once. Kills in the best five seconds went from about 13 to 24.
- On screen: the name under the clock with one stroke for each foe still standing, a hint the first two times you meet a kind, and when the last one falls, rings of light that close on you with the souls. The first version reused Wrath's sunburst and was replaced. The Cortege's flask floats over the one who carries it.
- No new art for the foes. Groups never rise straight below you, where the health bar would hide them.
- Balance: late foes hit harder (18% more per minute after 2:50, was 10%), the Abbot has 43,500 health and hits for 22.5 (were 41,000 and 21). Novice 0%, average 20%, expert 76%, random picks 35%, no dash 0%. Gods 60 / 75 / 65 / 80 / 60%. Tolls 1/2/3/5/9 at 67/62/63/38/0%. Whole tree: average 58%, expert 70% at toll 5 and 35% at toll 9.
- Sound: a low quake as they rise, feet that fall together, a seal when they break. All existing recordings. Warnings stand out as well as before.
- Also fixed: steam (the Cinder and Rime pair) had no name on the end page. A check now reads every kind of damage from the rules.

**Pass 19: a map you can fight with**
- Before: graves, pillars and braziers were scenery you bumped into. Nothing on the map reacted to a sword.
- Now a heavy blow topples a brazier the way you swung: the bowl goes over, coals fly out in a stream and three patches of fire follow each other along the ground. Up to 16 foes died to one. A light blow only knocks sparks out of it, which is the hint to hit harder.
- Gravestones split under the same blows and throw slabs at whoever stands behind them. New clay urns stand in twos and threes and break to anything, for a few souls.
- What is broken stays broken: jagged stumps, a cross lying flat, sherds, and a bowl on its side whose coals glow dull red. That glow was added after a first look, because a long fight had put out every light around it. Fires far out of sight are lit again for the same reason.
- First versions of the urns were lumps and the sherds were cubes; both were redrawn.
- Balance barely moved (100 runs each), so nothing else was changed: novice 0%, average 23%, expert 75%, random picks 41%, no dash 0%. Gods 68 / 76 / 71 / 80 / 64%. Tolls 1/2/3/5/9 at 73/66/63/37/12%. Whole tree: average 56%, expert 78% at toll 5 and 27% at toll 9.
- About 1,970 new checks: what breaks to what, each only once, coals never touch the hero, nothing broken blocks the way, fires come back only out of sight.
- Three new sounds from existing recordings (clay, iron with fire, stone). They sit at the end of the sound file, so an old cached copy still plays everything else right.

**Pass 20: blessings that ask something of you**
- Before: five blessings only made numbers bigger, and measured at or below nothing (Blood Price -7, Immolation -1, Wildfire 0). Five of the ten pairs of gods had nothing together.
- Reworked: Wildfire leaves fire you want to fight in, Immolation turns Wrath into a wheel of flame around you, Conductor stores lightning in the sword until the slam, Twin Judgement became Rolling Thunder (each extra blow falls where you aim then), Blood Price casts early for 6 health.
- New duos: Funeral Pyre, Blood Storm, Storm Crows, Red Ice, Cold Harvest. Each has its own icon; Immolation and Conductor have new ones.
- First versions that were changed: flames hid the hero, so any flame in front of him is now a small one. Red Ice counted once for every frozen foe (500 to 700 damage each on a crowd), now once per slam. Storm Crows cost wins until its lightning doubled. The crow looked like a moth and the ice like a flower.
- A check found that Wildfire's limit of twelve fires did not hold when many foes died at once. Fixed.
- In small windows, cards with three lines of text ran onto their frame. Fixed.
- Final (120 runs each): novice 0%, average 21%, expert 73%, random picks 48%, no dash 0%. Gods 69 / 75 / 73 / 84 / 63%. Measured before the last small lift (100 runs): tolls 1/2/3/5/9 at 81/67/60/39/9%, whole tree average 53%, expert 79% at toll 5 and 38% at toll 9.
- No new recordings. Warnings stand out as often as before (51, 52, 46%). The crash test now plays with the duos too.

**Pass 21: Judgement, the giant, and a slam you can see**
- Before: Judgement was a hairline bolt with nothing marking where it would land, and left a brown heap. The giant froze for half a second and folded up. Cleave facing up or down was a line six pixels wide. In a crowd the slam turned everything white and the hero was lost in it.
- Judgement: bright arcs close on its true edge while the hand comes down, then a sword of light drives into the ground, stands, cracks and shatters. Bones burst outward, and the cracks glow blue. The version paid for with Blood Price is red.
- The giant is thrown back, loses his hammer (it flies off as its own piece), drops to his knees, topples, bounces once and shakes the ground when he lands. Bodies now sink behind a broken line, not a ruled one.
- Cleave facing up or down is a full crescent over one shoulder.
- Slam: for a fifth of a second the hero is drawn in front of the crowd with a dark outline, foes near him flash less, and damage numbers keep off his head.
- The first bake was taller than 4096 pixels. Cast shadows were a quarter of the sheet, so they moved to a small one of their own: 4096x3136 now, a quarter smaller, with room for new foes.
- No rules changed, so no playtest. 5563 checks, no crash in the crash test, dot patterns at 0.3 to 0.4%. Judged from still frames: only the user can say how the timing feels.

**Pass 22: the last toll**
- Measured first: the last part of the fight lasted 8 s in expert hands, only 5% of experts died in it, and it was the same random attacks as before with more of each. His death was a flash, then a slow fold in grey light.
- Now more than half of his health is in the last part, and it is a fixed turn you can learn (see "The game now"). Experts spend 13 s in it instead of 8, and most who lose to him lose there (15 of 25 experts, 27 of 45 average players).
- The fire burns for a little and pushes you back in. Dashing along it is not a perfect dash, or it would give free Vigil.
- New art: a great bronze bell that falls, squats, hums, splits and bursts into staves; the wall of fire from the flames of pass 13; his mitre, cracked hand bell and scraps of robe as loose pieces.
- His death: the world goes dark, light breaks out of him shaft by shaft, he bursts, and the candle flame that lived in his cowl is left alone. It climbs, goes out in a curl of smoke, and only then does morning come. The music returns with it, so the quiet is no longer than before.
- First versions that were changed: the shafts looked like leaves (widest at the far end), a white flash over dark ground turned to mud, and burning scraps hid the lone flame.
- The Abbot is tall enough to hide the hero. Then the hero now shows through him with a clean outline.
- Old Sexton fell to 51% because nothing died in the last part, so the third bell wakes skeletons. That brought him back to 65%.
- Final (100 to 120 runs each): novice 0%, average 18%, expert 77%, random picks 47%, no dash 0%. Gods 70 / 74 / 73 / 80 / 65%. Tolls 1/2/3/5/9 at 78/69/60/34/10%. Whole tree: average 48%, expert 76% at toll 5 and 45% at toll 9. Expert boss fight 49 s.
- 313 new checks, tried against four rules broken on purpose. No crash in the crash test, dot patterns at 0.3%. No new recordings.

**Pass 23: his entrance**
- A bug first: since pass 22 shrine candles had burned with the Abbot's big flame, because two effects shared a name. Fixed and pushed on its own. The baker now refuses a name used twice, and `tools/play/same.ts` lists every sprite a bake changed.
- Before: six calm seconds in which nothing built up, then ring, candles and boss all popped in within one frame, he formed out of orange specks to one side, and his title covered his head.
- Now the light sinks, the candles light themselves one after another round the hero and meet behind his back, graves sink into the ground, a warned bell falls in front of him, stands, cracks and bursts, and the Abbot is kneeling where it stood. He rises while his health bar comes down and fills. The title sits under the hero, or above him when the bell had to land below.
- He arrives the way he leaves: the same bell and gold light. The ring's candles go out when he dies, so the flame from his cowl really is the last one.
- First versions that were changed: candles came up as grey lumps with flames two pixels tall, so each cluster now has three real flames that catch with a flare. The subtitle touched the key labels in small windows.
- The music comes in when the bell bursts, two seconds sooner than before. The silence still lasts six seconds, with only his candles catching in it. All sounds come from existing recordings.
- Final (120 runs each, gods 180, tolls 80, tree 110): novice 0%, average 17%, expert 75%, random picks 45%, no dash 0%. Gods 72 / 70 / 67 / 81 / 60% (the same runs with the old rules: 73 / 74 / 74 / 83 / 62). Tolls 1/2/3/5/9 at 68/64/60/34/10%. Whole tree: average 45%, expert 75% at toll 5 and 45% at toll 9.
- 240 new checks, tried against three rules broken on purpose. No crash in the crash test, dot patterns at 0.3 to 0.4%.

**Pass 24: the Abbot's music**
- Two bugs first. The title music skipped back half a second once a minute (tempo written in two places). And the recorded basses, strings, monks and short strokes carried a loud major third over a score in D minor; it is turned down in the recordings (`TAME` in `score.ts`), so the title and the run are cleaner too.
- Before: the whole fight was modelled saws and brass, lost 6 to 9 dB on small speakers, and the last toll only added a layer.
- Now everything in his fight is recorded. The organ and the choir belong to him, nothing else uses them. The tune of the run comes back harder. His ward is tense violins, a heartbeat and two sighing notes.
- The last toll has its own piece (`toll` in `audio.ts`, faster): four bass notes that never change, D C B flat A, as his turn never changes, with a cry over them that climbs for sixteen bars.
- Both begin with the drum roll that ends their own loop, timed so the downbeat falls when his bell bursts and just after the fire closes in.
- While he is dazed the drive no longer drops, only his choir steps back. That is how you hear that he is open. It used to sink to half, and he is dazed for half of the fight (see item 14).
- First versions that were changed: violins too shrill (most of their sound sits two octaves above the note), and the candles of pass 23 could not be heard under the wind (22%, now 89%).
- Candles and shrine candles ignored the chosen light and burned orange in Witchlight. Fixed.
- Measured on a whole won run: warnings and key moments heard 95%, his own warnings 92%, small speakers lose 3 dB, never clips. No rules changed. No new recordings, no credits.

**Pass 25: the Abbot learns to fight**
- Measured first: in his first part he attacked 22% of the time, was dazed 50%, and touched an expert 0.2 times a fight. His balance kept dropping while he was already dazed.
- Now he fights in phrases with a rhythm (see "The game now"), rests visibly after each, and answers a daze. New to see: the rush leaves his gold shadow behind, graves burst in his gold and no longer in the Red Martyr's red, the ground chips under his lines, and his balance has a gauge that shines when he is open and runs out in gold while he is down. New to hear: the rush, from sounds we had.
- First versions that were changed: he never moved in the rush (another rule reset the number), glowing cracks hid the second row of graves, he never took a step between phrases, and Old Sexton fell to 47% until the graves raised skeletons in the first part too.
- Expert, first part: attacking 39%, dazed 22%, out of breath 20%. Average player: hit once in it instead of 0.4 times.
- Balance: his health 53,000 to 55,000, the free daze after the first ward 2.6 to 1.8 s. 140 runs each: novice 1%, average 22%, expert 76%, random 36%, no dash 0%. Gods (100 runs) 64/61/74/82/60. Tolls 1/2/3/5/9 = 69/64/59/41/10 (70 runs). Whole tree: average 38%, expert 90%, 74% at toll 5, 50% at toll 9 (50 runs). Boss fight 38 to 65 s by god.
- His warnings are heard 97%, all warnings 93%. 30 new checks on an uneven clock, and each complains when its rule is broken on purpose.

**Pass 26: the first two minutes**
- Before: whoever had not found the controls was dead at 0:23 without one swing, while four hints passed on a timer. Wraiths went from none to four within 20 seconds, on top of the first shrine and a new blessing.
- Now the night waits for the first step, each control is taught once by doing it (see "The first lesson"), and wraiths and archers are met alone first. Wraiths also carry a faint cold light, because dark cloth on dark stone was hard to see.
- First versions that were changed: a sound for each lesson learned (noise), prompts that only stood there (the caps now press themselves until you do), and a beginner who could still die to the one skeleton that waits.
- Novice bot: median life 129 to 148 s, first under half health at 110 s instead of 92, wraiths at 0:40 to 1:00 down from 3.9 to 1.6.
- The Red Martyr had drifted to 85% (200 runs). Switching blessings off one at a time showed Leech (18 points) and Penance (15) carried him, not the bleeding. Both trimmed: 77%.
- Final (140 runs each): novice 0%, average 21%, expert 69%, random picks 34%, no dash 0%. Gods 63 / 59 / 68 / 77 / 60% (200 each). Before the trim: tolls 1/2/3/5/9 at 66/60/52/34/8% (50 each), whole tree (70 each) average 46%, expert 91%, 74% at toll 5 and 43% at toll 9.
- `npm run check` runs its parts side by side, whole nights in their own file: 12 s instead of 31. `playtest.ts` takes `+500` for other seeds and the name of one god. 13 new checks, tried against four rules broken on purpose.

**Pass 27: the wraith and the archer**
- Found by filming one of each: the wraith's blow landed on its whole line while its body still stood at the far end, so you were hit by nothing. The archer had no mark on the ground at all, and its arrow was a teal sliver, the colour of souls.
- Now the blow is where the body is, the wraith draws cold mist in, leaves itself behind as it rushes and eats up its line. An archer's aim runs toward you, locks white, and the arrow is hot with a streak below it. A rank of archers reads as a volley.
- First versions that were changed: the aim line faded near the hero, where it matters; the blow had its own clock and ran two ticks ahead of the body.
- Sound: a hollow climbing throat for the wraith, straining wood and a dry knock for the archer. The first try made things worse (45% stood out against 90% on the same run), because the new layers stole level from the air that carries. Final, same runs: wraith 94% (90 before), archer 92% (85). The priest was the one that sounded like the wraith, so it now says a word of two syllables. No new recordings.
- Wraiths deal 24% of what a beginner loses (37 before). Novice median life 166 to 176 s (149 before).
- Red Martyr at 86% and The Judge at 60% were too far apart (250 runs): bleeding trimmed to 45 and 0.65%, Verdict and Final Verdict raised. Now 80 and 67.
- Final (140 runs each): novice 0%, average 21%, expert 76%, random picks 36%, no dash 0%. Gods 72 / 67 / 66 / 80 / 64%. Tolls 1/2/3/5/9 at 60/60/68/43/8% (40 each), whole tree average 40%, expert 91% (45 each).
- 22 new checks, tried against three rules broken on purpose. No crash in the crash test, dot patterns 0.4%.

**Pass 28: four kinds of elite**
- Before: a coloured outline, 2.4 times the health and nothing else that showed. They died 1.4 to 2.9 s after you met them, all four the same way.
- Now each has a rule, a sign you see before you read, its own colour, a health bar of its own and its own death. They last 3 to 6 s and get to do their thing. The numbers live in `RITE`.
- Changed after looking: flames on the body were flat red, now they are hot; the relic hid the dying body, now it waits 0.4 s; a trail standing on one spot buried the elite and its warning, now a foe's fire is thin and the rim carries the message; burning priests and archers hardly moved, so they now walk their fire round you.
- Found by the new checks: a thirsting elite healed when you dodged its blow. Fixed.
- Found on the way: every foe must get all its fields when it is made. Adding them later made a step of the game 46% slower. `shot.ts` left Chrome running at full speed when a run was killed; a small watcher now closes it (tried by killing one).
- The whole Ash Tree had become too weak for an average player (37% of 240 runs, target 45 to 60): Hardwood 5 to 8 health a rank, Whetted Edge 3 to 4%, Strong Wine 20 to 35%. Now 48% (240) and 53% (90). Expert with the whole tree 91%, at toll 5 83%, at toll 9 46%.
- Final (140 each): novice 0%, average 16%, expert 74%, random picks 33%, no dash 0%. Gods 69 / 72 / 69 / 78 / 57% (90 each). Tolls 1/2/3/5/9 at 70/73/48/50/5% (40 each). The average player is near the low end of the target (18% over 520 runs): make nothing harder for them next.
- Warnings that stand out (seed 47): skeleton 93%, wraith 91%, archer 83% (goal 85), priest 100%. New sounds are cut from old recordings.
- 88 new checks, tried against four rules broken on purpose. No crash in the crash test, dot patterns 0.5%.

**Pass 29: the giant, and blows that land on time**
- Found while filming the giant: the hit counted while his hammer was still over his head. Then the same for everyone: skeletons, archers, wraiths and the Abbot's slam all showed the blow about 0.1 s after it had hurt you. The rules were right, the picture was late.
- Now one small file picks the frame, heavy blows get a falling frame just before, and the frozen instant of a hit shows the weapon down. 144 new checks, tried against two ways of breaking it.
- The slam: a white clap, the floor split for five seconds, paving levered up in a ring on the far side, dust rolling out, and a wave that makes bones and light foes hop. First versions of the stones looked like little gravestones and the dust like a pearl necklace. Both were painted again.
- The fall: one knee, a hand on the other, one look up, then flat with a jump. He lies there for 0.8 s before the earth takes him (dead giants stay 2.15 s, the others 1.6).
- Sound: his warning stood out in 3 of 9 cases, now in 20 of 20 on four nights: chain snatched up, stone grinding faster and faster, a grunt. New: his own slam and his steps. All cut from recordings we had.
- Rules unchanged: 18 whole runs end the same to the last digit, so no playtest. Dot patterns 0.4%. No crash.

**Pass 30: your slam**
- Before: a small gold star under a heap of gashes, sixteen numbers and flying bones. In a ring of 18 foes the hero was down to 11% visible at worst and under half visible for nearly half of the strike.
- Now the blade throws a white spearhead forward, the floor splits along it and cools from white to black in two seconds, shards of fire come up one after the other, and paving is thrown to the sides. It turns in 16 directions and grows with area. The hero stays at least 94% visible.
- First versions: the flash was a blob, the split looked like lightning and the spikes like carrots. White flashes on every body made one white cloud, so the killed are now black shapes edged with fire.
- One large total instead of a pile of numbers, and it steps aside for banners.
- Bug fixed: dashing out of a swing before it landed left its arc playing alone.
- Sound: four breaks run away from you, each quieter. My first try was 41 dB under the mix, so "no warning lost" was true because nothing had changed. Measure the take itself before the mix. Now audible, and still no warning lost on two nights (the same share stands out as before, foe by foe).
- Rules untouched, so no playtest. Dot patterns 0.4%. No crash.

**Pass 31: getting hurt**
- Before: a red sheet at 30% over the whole screen, held about 0.2 s because time freezes too. A giant's red circle lost a third of its contrast (38 against 55 to 60 on the same scene) with half a second left to leave it. The hero only blinked.
- Now the hero turns white in a crimson outline, a shard points back at the blow, splinters and blood leave on the other side, and thorns close in from that side of the screen. Harder hits grow longer thorns and push the camera further. Contrast of the warning: 55, the same as when nothing happens.
- Fire you stand in has no side, so it gives short thorns all round and no shard.
- Bug found by looking: left thorns were short because the baker filed three shapes per side as four. A row of equal thorns looked like a saw, so they now grow in clumps.
- Lesson: to compare two pictures of the same frame, freeze `Math.random` (the camera shakes per picture) and give each case a fresh page.
- The rules only pass on where the blow came from. No balance change, so no playtest. Dot patterns 0.4%. No crash.

**Pass 32: numbers in a crowd**
- Before, in four staged crowd fights (fire, storm, blood, grave): up to 28 numbers at once, 11 to 24 new ones a second, and 30 to 50% of them lying on another number. Now up to 11, 4 to 6 a second, and none overlap.
- Over an enemy warning: 0.1 a frame before in three of the four fights, now none. Over the hero: down from as much as 0.8 a frame to under 0.1 (he runs under one, and it hurries off).
- Words had the same fault: three giants wrote STAGGERED three times on top of each other. A word is now said once and steps over any other. Small healings add up into one number.
- Two bugs found on the way: ghosts struck by the sword never bled their own colour, and a burning giant could stop the drawing in the first seconds after loading (no player could have met one that early).
- `check.ts` holds it: totals add up to the damage dealt, nothing on a warning, the hero or another number. Four rules broken on purpose, four caught.
- The rules only say more about each hit. No balance change, so no playtest. Dot patterns 0.2%. No crash.

**Pass 33: room for more art**
- The one sheet was 3904 of 4096 rows, and every effect and letter carried a blank set of normals. Now bodies and effects have a sheet each, and effects need no normals.
- Nothing looks different: all 511 sprites identical, and 17 whole pictures (six fights with every elite, five menus, the cards, five moments of the Abbot) match the live game pixel for pixel.
- Graphics memory for sprites 128 to 92 MB, download 0.36 MB smaller. A picture with 100 foes takes 1.3 ms on an M1 Pro.
- Lesson: comparing pictures needs a frozen clock, a seeded `Math.random` and every timer in the view set to zero. Always compare the live game with itself first: five of the fights did not match even then, and prove nothing.

**Pass 34: warnings you can hear**
- Archers were covered because the mixer took the air and 2.7 dB from anything past 120, and an archer draws from 215. Now a warning keeps its air until its foe leaves the screen (320). Six nights: archers 85 to 96%, priests 97 to 100%, worst single night 64 to 100%.
- Looking further than the task found worse: the Abbot himself stood out only 62% of the time, always under his own music. His body of rope and groan is unchanged (within 1 dB below 420 Hz). On top his chain runs out link by link, slowing as it tightens, and the fibres crack. 86 of 86 now. Four takes instead of three, set to one loudness where it counts.
- The other 189 takes are identical, the music is untouched, the peak of the full mix is the same.
- New tool `warnings.ts`, and a rule in `check.ts` that fails if a foe on the screen is muffled (it catches the old fault).
- Lesson: read `loud` against `want` in `foley.ts --table`. A take that is all peaks ends up far quieter than asked and loses its weight.

**Pass 35: finding yourself in a crowd**
- Measured over whole runs, pixel by pixel: more than 60% covered for 3.5 to 4.3 s a run, up to 0.43 s at a time, always in the thick of it. Now the longest is 0.05 s.
- The hero shows through in his own colours, with what is behind him darkened, so he reads on bone, on teal and on the Abbot's red. This replaces the special case for the Abbot.
- First version flickered: 107 appearances a run, 77 of them shorter than a tenth of a second. With a memory: 54, fading both ways. The card agreed with the model on all 260 frames compared.
- A picture with 100 foes takes 1.4 ms (1.25 before) on an M1 Pro. No rule changed. `soak.ts` now hides the hero behind four giants and fails if he does not show, or does not stop.
- Lesson: an effect that depends on a threshold in a moving crowd needs a memory. Count its switches before judging it from stills.

**Pass 36: banners out of the fight**
- Before: words over the hero's head for about 80 s of a run, with a striking foe behind them 11% of that time. In 11 of 19 cases the elite was not on the screen when it was named, once for 9.8 s.
- Now: under the clock, 33 pixels high instead of 44, at least 54 clear of the hero's head (27 in a 960x600 window). A striking foe is behind them 2.6% of the time.
- An elite is named when it is seen: its outline flashes white and its health opens from the middle at the same moment. Two that arrive together are each named with their own rule. Before, only "TWO ELITES RISE".
- Until then a skull in its colour shows the side it comes from (on screen 3% of a run).
- Found on the way: edge arrows pointing right or down had always been black, for shrines and caskets too.
- `soak.ts` now fails if an elite is named out of sight. No rule changed.

**Pass 37: big words in the fight**
- Before: a large word or number of this kind was on the screen 26% of an expert's run, over the hero 8%, two or more at once 7%. STAGGERED came 32 times a run, heals 21, PERFECT 19, WRATH READY 16.
- Now: a small word 5% of the time, over the hero 0.7%, never two at once.
- STAGGERED was only needed because the old stars were single pixels. The new ones are drawn by hand in three sizes, circle in front of and behind the head, and count down.
- The Abbot's broken ward and the Candle that saves you are said under the clock.
- The large font has no plus sign, so heals had been reading "33" for "+33". It is drawn now.
- Lesson for filming: skip drawing (`dbg.R.frame = () => {}`) while a script runs ahead, or Chrome draws every frame in software and hangs.

**Pass 38: the dazed look dazed**
- Before: one picture, the last of its attack, held for the whole daze (0.5 s, 1.3 s for a giant, 1.8 s for a swift elite out of breath). Now no picture is held for a fifth of a second, and `check.ts` fails if one is.
- Ten new frames in eight directions for each of five foes (`daze` in `foes.ts` and `bones.ts`, all from `reel()`): two of being knocked back, seven of one drunken circle, one of coming to. The giant hangs off his gravestone, the skeleton drags its sword, the archer's bow goes slack, the priest clings to his staff, the wraith sinks and folds over.
- Each starts elsewhere in its circle, so a crowd does not sway together. A swift elite that ran out of breath only sags, because nobody struck it.
- The stars circle where the head hangs now, and a burning elite's flames lean with its body (`hang()`).
- Damage numbers no longer lie over the clock.
- 360 frames more: the game downloads 0.5 MB more. The other 510 drawings are identical, and no rule changed.

**Pass 39: every blow moves the body it lands on**
- Before: half of the sword hits that did not kill (1,246 over two expert runs) only flashed the foe white. The other half staggered it. Now 99% move the body.
- The renderer can bend a sprite (`bend` in `gl.ts`, two numbers a sprite): the feet stay, each row above moves by whole pixels, the head most. No new drawings. It goes with the sword: across for the first two swings, straight back and down for the slam.
- A foe that was only walking also takes a picture from its daze: shoulder turned by a light blow, thrown back by a slam or a critical one. One that is winding up keeps its aim and bends less, so no warning changes.
- Weight shows: the giant only gives way to heavy blows, the Abbot barely, a shield halves it, ice does not bend, lightning pulls bodies up straight.
- Spirits, sparks and shards may not bend the same body again until it has rested 0.4 s, or crowds would tremble all the time. A foe near you is bending a fifth of the time.
- The old one-pixel shake of a staggered foe is gone. No rule changed.
- Lesson: to film a slam, set `p.comboT` as well as `p.combo`, or the rules forget the combo before the picture is taken.

**Pass 40: the hero feels a blow too**
- Before: a hit turned you white, made you blink and pushed you, but the body kept its running or standing picture.
- Two new animations, three frames in eight directions: `hurt` (struck from in front: head back, sword arm flung wide) and `lurch` (struck from behind: back arched, then a stumble). The body also bends away from the striker, further for a bigger loss, for 0.3 to 0.42 s.
- It is only a picture, in `view.ts`. The recoil is drawn only while you are walking or standing. A swing or a spell keeps its own picture and bends at 60%, a dash not at all. No rule changed.
- Over six runs of the average bot: 51 hits, 50 moved the body (the other one killed), 17 showed the full recoil, and no frame of it was drawn over an action.
- The blinking that says nothing can hurt you now waits until the recoil is over; together neither could be read. The red wound sits 8 units towards the striker, so it covers less of the body.
- The edge that shows you through a crowd bends with you (`lean` in `gl.ts`).

**Pass 41: the menus name the buttons you are holding**
- Before: every menu named keyboard keys, also to a gamepad player. Options and Give up on the pause screen, and Options on the title, had no key and no button at all: only a mouse could reach them.
- `src/slice/pads.ts` holds what each button is called and what it types on each screen. A label is written `{ok}Light it`, and `Hud.rich` draws the key or the button in front of the word. Symbols (cross, circle, square, triangle, three lines) are letters of the small typeface.
- The labels change the moment you touch the other device. Unplugging the gamepad in a fight pauses it. A gamepad in any slot of the browser works, not only the first.
- Bug fixed: leaving the pause with B also loosed a full Wrath. Buttons are now watched all the time, so one that is held does nothing on the next screen.
- Give up asks once more, by mouse too: it has a key now, and one slip ended the run.
- With a gamepad the cards say how to choose and how to take. Nothing is chosen for you, because the button that takes is also the dash.
- In windows between 330 and 351 pixels tall (1800x1014 is one) Reroll stood on the middle card. The cards move up and the line under the heading goes. The card you point at in small windows has a bright outline.
- Checked by pressing every button through every screen with a pretend gamepad (20 checks), and `check.ts` now fails if a label names a button that does something else, or one the typeface cannot write.
- Not tried with a real gamepad.

**Pass 42: Saint Cinder's fire**
- Found: what melted the Abbot was the Crown of Cinders. It let Burn stack without limit (99 on the boss with nothing to detonate it, 43 at the peak with Backdraft), so one detonation was worth 578.
- The Crown now stops at 15 Burn. Fights went from 40 s to 43 on the usual seeds and from 38 to 42 on others. Backdraft and Burn itself are as they were.
- The Crown was also worth nothing as an extra pick before this (-0 over 260 pairs). Now a foe that dies Burning passes its Burn to the nearest one (`leap` in `sim.ts`, within 90): +5 progress, +7 wins. About one jump a second. Half of the Burn was tried first and was hardly felt, because small foes die with 2 or 3 on them.
- The jump is drawn as one solid lick of fire over the flying bones (`comets` in `view.ts`), and lands before its first damage number. Drawn as separate rounds it fell apart into beads at speed.
- Nights before the Abbot on 130 equal seeds: same kills, level and damage.
- Tried and taken back: the Martyr's wounds at 0.3% of health instead of 0.65%. His fight got longer, but the average player fell from 19.6% to 12.6% wins over 500 runs. **Lesson: 140 runs of the average player hide a loss of 7 points. When a rule changes, compare old and new on at least 500 equal seeds** (`git archive HEAD` into a scratch folder gives the old rules).
- Average player over 800 equal seeds: 17.5% before, 16.8% now, within chance. Expert 76%, random picks 40%, no dash 0%.

**Pass 43: what a foe carries shows on its body**
- Before: 2 Burn and 15 Burn looked the same (two loose sparks), Bleed and curses could not be seen, Chill was a faint tint.
- Frost, cuts and curse are painted by the renderer on the foe's own pixels (`mark`, four more numbers a sprite), so they fit every pose, bend with a blow and need no drawings. They glow a little, or they would be lost in the dark.
- The baker now writes where the middle of each foe's body is at three heights (frames 12 to 14 in `S.json`, only for foes), so fire and cuts sit on the body and not beside it. Swings throw that point up to 25 pixels in one frame, so `core` glides after it at 90 pixels a second.
- Fire on a body counts as body for the see-through (`who` 3), so you still show through a burning foe.
- Tried and thrown away: dead hands holding the feet of the cursed. Drawn three times, and at game size green at the feet is always grass.
- 83 foes with everything on them: 1.41 ms to draw, the same as without. Dot patterns 0.4% on average, 0.5% at worst. No drawing changed, no rule changed.

**Pass 44: the third strike answers one big foe**
- Found: the first cards come from three random gods, so 30 to 40% of runs never got the strike of the god they followed, and nearly all the long Abbot fights were those. Rime without her strike won 38%, with it 85%. The Martyr 49% and 93%.
- Now that god asks for your blade, and an exchange costs no level and no rarity. Rime and Sexton got something to do against one foe (see "The game now").
- Fights of a tenth to nine tenths of the wins: Rime 40-99 s before, 36-74 now. The Martyr 25-98 before, 28-54 now (different seeds, 140 runs a god or more).
- Paid for by: Lacerate's wounds 0.4% of health (was 0.65), Leech 0.5 to 1 (was 0.8 to 1.6), Red Communion 1 (was 2), the Abbot 58000 health (was 55000) and 18.7 damage (was 20.5).
- Expert on 500 equal seeds: 71.0% before, 79.6% now, at the top of the target. Average: 17.7% of 1100 before, 16.6% of 900 now, within chance. Novice 0%, no dash 0%.
- **The measure changed:** wounds now count as active damage, because they burst only on the blow that fills them, as lightning already did. The Martyr reads 98% for that reason, 44% by the old count. Do not compare it with older passes.
- Ice flies off in plates from every height of the body, already clear of the slam on the frame the game freezes on. The spirit first came out green over a green head and could not be seen, so it is pulled out sideways on a thinning sinew before it dives back.
- Cards: two new texts ran into the red line at the bottom and were shortened. All 55 now fit in four lines at every level. Small windows never said what an exchange replaces: they do now.
- New checks were broken on purpose in a copy, five ways, and complained each time.

**Pass 45: Red Communion**
- First the old number: "-4, and -8 to -12" was noise. 400 seeds a side gave +2, within chance. At toll 5 the build without it already won 83%, so nothing could show. `worth.ts` now takes `TOLL=8` for that. **Lesson: before calling a blessing weak, look at how often the build without it wins.**
- What was really wrong: it healed 1 while the expert is at full health half of the time, and its extra Bleed could not be seen or steered.
- Now a burst wound leaves blood, and a dash through it heals 2 and raises seven swords, as in the Martyr's halo. The worth given here at first (+13 at toll 8) came from the faulty tool, see pass 47. Measured right it is +19 wins at toll 5.
- In play: one drink every 2.9 s, a third of all dashes go through blood, a third of those through more than one pool. The bots had to be taught.
- The Martyr was the strongest god, so Open Wounds is 25/38/50% (was 40/60/80) and Lacerate 1/1.4/1.8 Bleed (was 1/1.5/2). He won 91% of 140 in pass 44 and 86% now, and his fight is 41 to 43 s (was 39).
- Average over 900 equal seeds: 16.6% before, 17.8% now. Expert over 500: 79.6% and 80.2%. Both within chance.
- Swords are single sprites sorted by depth, so foes stand among them. A red ring under them was tried and taken out: it looked like a warning.
- Blood in a crowd was hidden behind the foes, so it is drawn in front of whoever stands right before it.
- Seven new checks, each broken on purpose in a copy and each complained.

**Pass 46: Final Verdict**
- Before: a crit called one more bolt (44 damage, three times in four). It was lost among all his other lightning (71% of his damage).
- Now swords hang until you pass Judgement. Measured right (see pass 47) it is worth +26 wins at toll 5. An expert drops five or six at a time, four in five of them kill at night, and 1.5 of the Abbot's 12 blows a fight are broken.
- **Lesson: ask what a god's runs die of before giving him anything.** Swords of 70, 80 and 100, and stronger lightning, moved his win rate by nothing in 600 runs. Breaking blows was the first thing that did something: with the legendary he wins 78% (74% before, about two sigma). Over all his runs 71.2% against 69.7%, within chance.
- Lightning that finds nobody to arc to strikes the same foe again at 75% (was 60).
- Average over 900 equal seeds: 17.8% before, 18.9% now. Expert over 500: 80.2% and 79.6%. Both within chance, so the Abbot stays as he is.
- Bots had to learn it twice: first to wait for enough swords, then to keep them over the Abbot until he raises his arm.
- The swords form a fan with every point at one skull, a second row from the eighth on. Three flaws found on film: the point ran through an elite's health bar, all of them went white at once and became one lump, and those still waiting shuffled up as others fell.
- Ten new checks. Broken nine ways in copies, one was not caught (half damage, hidden by a lucky crit) until the check took luck out.

**Pass 47: The Ferryman**
- **The number that started this was wrong.** `worth.ts` gave the runs without a legendary everything it needs, so they were offered the legendary too. Now the tested blessing is never offered to them (`barred`), and each legendary has its own control group. At toll 5, extra wins: old Ferryman +40, Absolute Zero +27, Final Verdict +26, Red Communion +19, Crown of Cinders +18.
- So he was the strongest, only nobody could see it, and the "pierce" on his card did not exist.
- Now six spirits hail a boat, your third strike launches it, and its lantern hurries the spirits for 5 s. Worth +36, so as strong as before, but you decide when and where.
- In play: a crossing every 7.5 s at night and every 6 s at the Abbot. The bots had to learn to point it down the fullest lane (3 foes, against 1.6).
- Old Sexton over 500 equal seeds: 76.2% before, 74.0% now. Average over 900: 18.9% and 17.9%. Expert over 500: 79.6% and 78.8%. All within chance.
- The boat is a 3D model in 16 directions like the heroes, in the greens of the grave, with one warm thing on it: the lantern.
- First film: it drowned among spirits, bodies and rings. Now it is a fifth larger, drawn over whoever stands level with it so that those it carries stand in it, with half the rings, and the spirits turn gold.
- The rings on the water are never closed: a full circle on the floor means a blow.
- Six new groups of checks, broken fourteen ways in copies, all caught, and the unbroken copy passed.

**Pass 48: The Judge's marked ground**
- Measured first, 480 runs: three quarters of his losses come in the Abbot's last part, half of those blows with no dash left, nine in ten in the middle of a swing, and Judgement stood ready and unused half the time.
- Now Rolling Thunder leaves a mark where Judgement first falls, and one blow is turned aside there. On the same 480 seeds he wins 83.3%, was 70.8%. He turns 1.7 blows aside at night and 3.2 at the Abbot.
- Tried in copies: a mark at the last fall (74%), 6 s and wider (87%), 3 s (85%), 1.6 s (82%). 2.5 s asks for timing and still helps.
- **Found on the way: Judgement was deaf.** Pressed once while holding the attack it answered 5% of the time. Now 100%, for every god. The press is remembered for .3 s, Wrath too.
- That made Blood Price cheap to call, and the Martyr's bot bled itself from 90% down to 69%. A paid Judgement now waits for the swing, a double click never pays twice, and the bot leaves 3 s between payments: 86 to 88%.
- Average over 900 equal seeds: 17.9% before, 19.3% now, within chance. Expert over 500: 78.8% and 82.8%, and 78.6% on 500 other seeds.
- Two flaws found on film: the mark lay under the cracks of the blow it had just stopped, and the shield was a lumpy outline. The mark is now drawn after the floor effects, and the shield is one crescent that splits along clean lines.
- Ten groups of checks, broken fourteen ways in copies. One was missed (two marks at once) until the check waited long enough to call twice.

**Pass 49: The Crown of Cinders**
- Before: Burn up to 15, faster, and fire that jumped by itself from the dead to the living. Strong (+23 to +29 wins at toll 5), but nothing to do and nothing to see on you.
- First idea thrown out by numbers: "your third strike crowns a foe, and what burns it burns its neighbours". A foe wore it 11% of the time with 0.4 others near, +8 wins.
- Now you wear it. The expert keeps 5 flames on average, full 56% of the time, throws every 2.4 s, loses it five or six times a run and has it back after 22 s.
- Thrown only, it was weaker than the old one: 63% and 64% of two sets of 240 runs with it, where the old Crown won 72% and 71% and runs without a crown 49% and 50%. More damage a flame changed nothing. Bursting when you are hit, flames that run further (135, was 100) and a bot that aims the fan where most foes stand brought it to 70% and 74%.
- Expert over 500 equal seeds: 82.8% before, 82.0% now. Average over 900: 19.3% and 18.9%. Saint Cinder over 240: 79.2% and 82.1%. All within chance.
- Flaws found on film: the crown sat over his eyes and was wider than his shoulders; flames running straight up or down the screen looked like candles, so their tongues now spread left and right.
- Seven groups of checks, broken twenty ways in copies, all caught, and both unbroken copies passed.

**Pass 50: The Abbot swings his bell**
- Measured first: in winning runs his last part lasted 5 to 19 s, winners saw three of his six moves, stayed within reach 75% of the time and stood inside his body 34% of it. Nothing ever made them leave.
- Now the great swing (see above). First versions made the game easier: he melted before the bell came round, and only 27% of winners saw it turn back. So he keeps 15% of his health until it has fallen. Now 93% see it turn back and 88% see him dragged down.
- Expert over 500 equal seeds: 82.0% before, 77.0% now. Average over 900: 18.9% and 19.8%. The shortest tenth of the fights: 30 s before, 37 s now. His blows are 22, were 18.7, because the new opening is a gift to everyone. Whole Ash Tree: average 54%, toll 3 43%.
- Gods, 140 runs each: 74 to 89%. Rime first fell to 63%: her ice made him start again and again, for ever. Ice now only holds the bell up.
- He is drawn anew while it is out, in 24 directions, leaning against the pull. The chain is real links on a curve that may never leave the ground the rule strikes.
- Flaws found on film: the bronze bell vanished in front of the wall of fire (it now runs 30 inside it), the chain hung so high over its line that it lied to whoever stood behind it (he swings lower, and it casts a full shadow), and a brown haze behind the bell is now three streaks of torn air.
- When he dies with the bell out, it stays lying where it fell.
- Eleven groups of checks on uneven clocks, broken nineteen ways in copies, all caught in the end. Two needed a stricter check first, and one was caught only with both guards on his health taken out.

**Pass 51: Old Sexton's guard**
- Measured first, 420 runs: two thirds of his losses come in the Abbot's last part. He wins back the least health of the five and had nothing that stops a blow, while three or more spirits were flying round him during 60 to 75% of the blows he took. Barrow Thorns (hurt those around you when struck) made runs worse: 10 fewer wins in 100.
- Now it is Barrow Guard (see above). At toll 3 on 240 equal seeds: 60% without it, 75 to 83% with it.
- Then his luck: runs without Bone Choir won 54%, with it 82%. Spirits now do 15, were 13, and Bone Choir adds 22, 34 or 45%, was 30, 45 or 60. A full Choir is as strong as before, and without one he wins 62%.
- Old Sexton over 840 seeds: about 72% before, 79% now. Expert over 500: 77.0% and 78.6%. Average over 900: 19.8% and 19.7%.
- The bots use it once or twice a run, because they see most blows coming and dodge. A person who lets go of the button when the floor turns red should get more from it. Teaching the bot to lean on it at the Abbot changed nothing, or cost him wins when it stopped dodging.
- Drawn three times: first garden gnomes, then green blobs with one eye. The skull is now placed pixel by pixel for each way it looks, the cloth is dark, and a thin green edge lifts them off the crowd.
- Twelve groups of checks, broken fourteen ways in copies. One was missed (covered while they are still flying) until a check started them far away.

**Pass 52: One night on film**
- Four runs, 82 pictures at 960x600 and larger, one pixel to one pixel. Then a measure of how far each thing stands out from the floor round it, every five seconds of four runs.
- The bones on the floor were brighter than a living archer (light parts 85 against 70 to 82) and ten times as many. 36 to 42% of archers were hard to find. Now 3 to 7%, wraiths 15 to 18% before and 7 to 11% now, skeletons as before (0 to 1%). Bones went from 85 to 58.
- The words over shrines lay in the fight in 17 of 74 pictures, several times across the hero. They stand beside the clock now, numbers and the sign with the arrow keep off them, and banners move down for them.
- A blow the Abbot's ward stops in full is no longer written as 0. The end page at 960x600 shows two of those who hurt you instead of one.
- Only the picture changed: no rules, no sprites, no sound. Checks for the cooling and the zeros, broken eight ways in copies, all caught.

**Pass 53: Four places**
- Measured first: a run walks 25,000 to 37,000 paces but stays within 300 to 800 of the start, and six spots of that map could not be told apart.
- Four places round the start, added objects only: floor, mood and the title are as they were. 18 sprites and one shape of light are new, no other sprite changed.
- First drawings that failed: the saint's head was an onion (now he faces you, sunk to the lip), the crypt was all roof, broken piers ended in spikes, the paving was darker than the floor it lay on.
- Every stone was walked round 8,640 times. With plain pushing 2% of foes stood behind stone for 20 seconds. Three rules failed at the corners of long walls before one worked: now none is more than 3.5 s late.
- The balance did not move. Average over 900 equal seeds: 19.7% before, 20.0% now. Expert over 500: 78.6% and 78.2%. Gods 73 to 89%, toll 3 67%, toll 9 5%.
- Dot patterns .3 to .4% in all four. Soak without a crash.
- Checks broken eleven ways in copies. Two got through at first: one check never walked, because it used a wrong name for the input. All are caught now.

**Pass 54: Fire you can see through**
- Measured on seven nights with her blessings: a foe in ground fire showed 59 to 66% of its body, a burning one 73 to 77%, all others 100%. Flames alone hid 20 to 22% of a foe in ground fire. The bones of the dead carried 15 to 18 small flames a picture.
- Now 81 to 89% and 84 to 89%. Flames hide 4 to 7%. What is left is mostly the sword's own light, sparks and other foes. Half as many bones burn.
- Everyone in a fire turned pure white in the same instant, four times a second, because standing in fire counted as a blow. Only blows flash now.
- First drawings that failed: cracks so fine that they hid feet as well as flames did (larger plates, dark middle), tall flames all round a small pool (they covered it), and a giant whose wicks were as large as bonfires.
- 40 fires with 137 foes take 1.1 ms a picture. Dots .3 to .5%. Only `bed` and `heat` are new, no other sprite changed. 240 equal nights came out identical, so the balance is untouched.
- `dbg.bot('expert', 'ember')` now takes a god. Before, it ignored one without a word, and five films of five gods were the same night.
- New checks, broken thirteen ways in copies, all caught, and the unbroken copy passed.

**Pass 55: The crowd grows with you**
- Measured first, 400 runs: from 0:50 to the end about 9 foes were on the screen and kills stayed at 110 a minute. At 2:10 there were three or fewer 34% of the time.
- Now 12 on the screen at 1:30, 21 at 3:20, 26 at 4:00 and 35 at 5:00. Kills go from 155 a minute to over 400, and to 600 in the last surge. 1,380 a run, were 620. It is almost never empty.
- The first version made the game easier (average 33%), because 750 more dead dropped flasks and filled Wrath. They now give little of anything but the pleasure.
- Expert over 500 equal seeds: 78.2% before, 79.2% now. Average over 640: 21.7% and 23.1%. Gods 75 to 89%, toll 3 66%, toll 9 4%. Levels 16.1, were 15.4. With the whole Ash Tree the average player won 64% of 80, a little over the target: look again once the new powers are in.
- With twice the dead the old limit of 240 pieces would have left foes that vanish without any. The floor now makes room for the newest.
- The music took the bigger crowd for danger and played its drums 68% of the time instead of 34%. Its measure of a normal minute now rises with the crowd: calm 25% of the time, drums 42%, and the end of the night is no longer its quietest part.
- Warnings in the loudest minute are heard 90 to 100% of the time. Drawing 55 foes takes half a millisecond.
- New checks, broken in copies: all caught. One break did nothing until a second guard was taken out as well.

**Pass 56: The first five miracles**
- Powers that fight by themselves are in: Whirling Axes, Cinder Moths, Halo, Breath of Winter, Grave Hounds, three ranks each. The second card, about 26 s in, is always three of them. At most five at once. An expert ends a night with three.
- All obey attack speed, size, duration and damage, and carry a share of your strike's blessing. Each has something for your hands: a third strike flings the axes out, a halo on its way back can be struck out again up to four times, a rested blade widens the ring and a dash bursts it, the hounds go for the foe you struck last, a Burning death hatches a moth.
- First numbers were far too strong (expert 94%, average 52%). The burst of a dash did most of it: it hit the whole crowd three times a second. Now it is cold, not damage.
- A strike at a returning halo never landed, because the blade needs .12 s and the halo was home by then. It now slows near you and waits for a blade that is on its way.
- The sword had sunk from 15% to 8% of all damage. Every level now sharpens it by 4.5% (`KEEN`), and it is the largest single source again at 13%.
- The night answers: more foes (`THRONG.want`), health and blows that grow faster (`swell`), an Abbot with 104,000 health. His blows are as before: a try with harder ones took 97 of 132 health at once, and `check.ts` refused it.
- The field stood bare 2.1% of the time, because miracles kill so fast. When fewer than 40% of the wanted foes are left, the next clutch now rises in less than half the time (`THRONG.bare`): .9%.
- Result: average 25.0% of 300 (23.1 before), expert 79.2% of 240 (79.2 before), fight 48 s, level 17, about 1,700 kills. Just before that last change to the throng: gods 80 to 90%, whole tree with average hands 65% of 40 and 57% of another 40, toll 5 33%, toll 9 10%.
- Worth of each miracle to an expert at toll 3: +7 to +10 progress, +9 to +18 points of wins. None stands out.
- Cards: the words must fit four lines, and a check now measures all 60. The end page gives long names room.
- Warnings are heard as before (88% or more late in the night). Dots .4 to .6%. No old sprite changed. Drawing takes .5 ms with 60 foes. Soak without a crash.
- Checks broken twelve ways beside an unbroken copy. The unbroken copy failed first, which is how the Abbot's unfair blows were found. Four breaks got through at first, all twelve are caught now.
- Open: random picks win about 50%, 25 to 30 below the expert. Sister Rime does only 22% by hand.

**Pass 57: The globe of blood**
- The ledge at the bottom centre is gone. Health is blood in a glass globe at the bottom left, experience is the light in the groove round it, the level is a plain number on the stud. Sword, dash, Judgement and Wrath stand beside it in the same worn iron. The exact health is on the pause screen.
- The blood is a liquid: it tips when you dash and makes waves when you are hit, the same at 30, 60 and 144 pictures a second. What you just lost stays pale for a moment and drains. Below 30% the glass lights up with each heartbeat, faster the closer you are to death. A ward lies green on top.
- Two rounds of art: loose claws became one casting, the soul light was too thin, layers under a surface looked muddled, the yellow of lost health looked like another liquid, and the lower rays of Wrath were cut by the edge of the screen.
- The Abbot's bar is shaded as a round tube.
- The icons still look flat inside their new frames. That is P4.

**Pass 58: Icons, cards and Ash Tree lit like the world**
- All 98 icons are drawn again as solid things: a small painter gives each part a material and a height, lights it from the upper left, and throws its shadow into the niche behind it. Fire, lightning and holy light shine on what stands near them.
- Cards: the picture is a third larger (32 px) in a deep setting, the words stand on a slab of cut stone with worn edges and cracks, and the stone of a legendary glows from its frame. The metals are darker and worn, like the iron of the globe.
- The Ash Tree has niches with real depth: gold when lit, iron when you can reach it, dead iron when you cannot. Candles have wax with a lit and a dark side. The pause page, the end page, the Reliquary, panels and buttons use the same stone and metal.
- Rounds: the first blades were blunt, lightning washed whole tiles grey, the coin's skull and the helmet did not read, the first slab was too smooth to be stone, and the shadow of the setting had odd corners.
- Fixed on the way: in a window both narrow and low (800x600) the pause page, the Ash Tree and the Reliquary did not fit, so you could not read what you were buying. They are now shown smaller there. A check tries 4,048 window sizes, and it found square windows on sharp screens, which had the same fault. Wide cards were all gold whatever their rarity.
- Gods, hero, foes and world are the same pixel for pixel, and no rule changed.

**Pass 59: Our own lettering**
- Every word in the game is redrawn. Names, buttons, headings and the clock are written with a broad nib, thick down and thin up, and lit like cut metal. Sentences have a thin, open face of their own, with real commas, points and percent signs.
- Four openly licensed fonts were tried first, three of them in the real cards. Jersey 10 and Pixelify Sans looked modern and took five or six lines where a card has four. Jacquard 12 was too wide for names, and Jacquarda Bastarda 9 was too hard to read to get that far. None is in the game.
- Your own blows are now written in the bold face and the totals of fire, blood and spirits in the thin one.
- Rounds: the round d of old hands is handsome in a name and slowed reading in a sentence, so only names keep it. The comma looked like a dash. One button of the end page fell back to the thin face beside three bold ones. The rows under Play stood too close.
- A new check found that relics with two marks took three lines of bold letters: their names are now set like a title page. It also measures the whole card of every relic with every pair of marks.
- Gods, hero, foes, icons and world are the same pixel for pixel, and no rule changed.

**Pass 60: The five final forms**
- Phoenix, Trinity, The Long Dark, Headsman's Round and The Wild Hunt are in, and Multitude with them. An ascension is announced under the clock, with wings and a seal of light in the god's colour, and the new form shows itself at once.
- Rounds of art: the first phoenix was a white blob and the second got lost over its own fires, so it became gold with a white edge, a dark outline and dark red feathers behind it. The first pack was a heap of white teeth: now it is bone and grave green, only its antlered leader shows teeth, and the hounds run further apart. Frozen arrows kept their danger lines: gone.
- Cards: long foot lines ran over the frame, so they were cut to "Ascends with Open Wounds", "Ascends Grave Hounds" and "Whirling Axes ascend".
- First numbers were too strong (average 45%, expert 84%). Trinity did half again as much as any other form and was brought down, The Long Dark did less than before it ascended and now bites the Frozen harder. Foes gain health and strength faster (`swell`, `KEEN`), the Abbot has 142,000 health. Average 25% of 150, expert 78% of 110, random picks 50% of 100, fight 56 s. By god 77 to 92% for an expert who follows one.
- Once three miracles are held, a rank for one of them is offered less often, so a night brings about seven ranks.
- New checks for each form, each broken on purpose once. Multitude's extra hounds in the pack slipped through the first time and have their own check now.

**Pass 61: The inventory**
- Six slots, eight pieces (one set, the First Watch), three qualities, 15 charms and the marks relics already had. Up to three chests a night, opened one by one before the end page, and an inventory in place of the Reliquary. Saved relics moved in.
- Rounds of art: the first greatsword read as a dagger and the boot was a brown lump, so both were redrawn. The first bag looked like a spreadsheet: now it is an oak wardrobe with niches above and sunken places below, and an empty niche shows in outline what belongs there. The chest has nine frames, its light is the colour of the quality, and a Worn thing brings none.
- Numbers were too strong at first (average player in full Holy 70%). Ranges came down twice. Average player: Worn 29% of 170, Blessed 48% of 170, Holy 55% of 96. Whole tree and full Holy: average at toll 3 64% of 96, expert at toll 5 93% and at toll 9 71% of 96. Tolls above 5 are now for people with a full kit.
- Bugs found on the way: Phoenix and The Wild Hunt did not count for their god's bonuses. On the pause page long relic texts ran into your numbers, and in low windows its icons ran behind the card. With one chest in a low window the text would have run over the buttons, which the first measurement missed because it only looked at three. Now measured over 24,300 window shapes.
- First version burned the weakest thing when the bag was full. Changed: nothing burns by itself.
- New check `tools/play/items.ts`: rolls, saves, chests, every charm, the set, and 3,000 random moves in the bag without losing a thing. Eleven breaks on purpose, ten caught, the eleventh changed nothing.

**Pass 62: Evensong and The Long Silence**
- Two weapons that change how you fight, with their own poses, arcs, scars on the floor, icons and sounds (from recordings we had). Your first chest holds one, the Abbot's gate the other. The cards say how each one works, and The Long Silence is taught once, in the first run with it.
- Rounds of art: Evensong's crescents were lost against the night in plain blue, so they went from violet to a white edge. The crater of The Long Silence was spider legs, then a web, then a turtle's shell. Now it is slabs that broke and tilted, and it cools into the paving. Its slam first came out in Saint Cinder's orange when you faced straight up or down.
- Wins of 48 fresh nights each, greatsword / Evensong / The Long Silence: expert 83, 81, 90%. Average 23, 38, 21%. Novice 0, 2, 0%. Evensong forgives more, because the third strike takes you out of the crowd. The Long Silence asks for the most: a novice is hit nearly twice as often with it.
- At first the expert won 20 points less with Evensong. 60% of the wounds it took from the Abbot came during the lunge: the bot looked at where it ends and not at what it passes through. Looking along the whole way made it level, and no number of the weapon had to change.
- Found on the way: picking a card let go of the button, so the raised blade fell by itself at every level. The ring on the floor lay 6 short of where the blow landed.
- The greatsword plays exactly as before, step by step, over 14 whole nights. New checks in `items.ts` for both weapons, nine breaks on purpose, all caught. `soak.ts` plays all three, `warnings.ts` takes a weapon.

**Pass 63: The Headsman, the first path**
- A page where you choose what your character is about, and one whole path. Its heart: strikes draw chalk lines on foes far beyond the blade, and the third strike cuts along every line at once. Whoever is nearly dead loses the head. Ten gifts in four columns, six points, three pairs of which you can only have one side. Playing the path earns the points.
- The page is a block of stone with channels cut in it, and blood runs from the heart to what you have lit. It sits beside the inventory and the Ash Tree (F on the title), and the end page says when a new point is there.
- **The first version was dull.** It marked whoever the blade touched and took one neck a slam. A careful player meets few foes at once, so lines now reach 190 ahead. That made 6 to 11 lines per third strike and about 170 heads a night.
- Rounds of art: rolling heads had white rings and looked like bubbles. The hanging blade was washed out and had numbers written over it. The Block's stillness was milky, then dark. The dead now fall in real time while only the living stand still.
- Wins of 56 nights each. Average: heart only 38%, four full builds 43 to 52%. Expert: 80%, and 88 to 96%. Without a path: 23 to 27 and 83%. Lines were brought down three times (a third strike hits for 5 + 4% now), the hanging blade to half the blow, the second Headsman to 40%.
- Found on the way: a click on a gift you only wanted to read chose the path for you. The dead lay frozen in the air during The Block. Heads taken by the path's own rolling heads and shadow did not count.
- Without a path the game plays exactly as before, step by step, over 14 whole nights, and all 778 older sprites are the same. New check `tools/play/paths.ts` (16,200 checks, 17 breaks on purpose, all caught). `soak.ts` and `warnings.ts` walk the path too.

**Pass 64: The Inquisitor, the second path**
- Judgement becomes the centre. You hold three, each drives a nail of light into the ground, and the third closes a window of stained glass on everyone between them. Small windows strike hard, wide ones catch more. Ten gifts, three pairs. The path page has two tabs now (Q), and light runs in the Inquisitor's channels where the Headsman's have blood.
- The plan had this triangle as the last gift. It was the one idea that asks something new of your hands, so it became the heart and the rest was built round it.
- Rounds of art: the first nail looked like a golf tee. The hammer hid behind the crowd, and then hid the knight: now it stands in front of foes and behind you. When a window struck, twelve foes turned white at once and nobody saw the glass, so everyone under it now takes the colour of a pane (`STAIN`), which fades in a third of a second.
- With keys or a gamepad all three nails went into one foe. They go round the nearest one now, and the first walk teaches it in one line.
- **Filming real play found what staged films did not**: a crash west of the start (a glint counted backwards into a picture that is not there). And the pause page showed that a run took the gifts of the page opened last, so everyone who came back as an Inquisitor would have played with the Headsman's. Both fixed, the second has a check of its own.
- Wins, average over 90 nights: heart only 39%, four full builds 44, 47, 50 and 54%. Expert over 40: 90%, and 85 to 100%. Without a path 21 and 85%. Cut on the way: the glass from 10 to 7.5% of a foe's health, Judgement back in 3.9 s instead of 3.6, Asylum from three seconds to two, casts during Last Judgement to one in .34 s. Asylum decided more than damage did.
- Without a path every night is the same as before, step by step, and all 807 older sprites are unchanged. `paths.ts` now holds both paths (32,400 checks, 19 breaks on purpose, all caught). `playtest.ts law`, `soak.ts … other` and `warnings.ts law` are new.

**Pass 65: Five more powers that fight beside you**
- Burning Wheel, The Heavy Hand, The Splinter, Blood Mirror and Hands of the Dead, three ranks and a final form each. Every one answers your hands: strike the wheel home, dash perfectly for the hand, freeze for the splinter, strike with your likeness, strike whom the dead hold.
- **Readability decided the art**, after the user asked for it. The hand and the ice turn to clear glass in front of the knight, the wheel passes behind, the likeness is dried blood and not red, and what hits many at once no longer turns them all white. Judged on full late fights with all five held.
- Measured against the live rules: the sword had sunk to 7% of all damage and the average player's own hands to 31%. Miracles were cut by about a fifth and `KEEN` raised from .052 to .095. Now the sword is the largest single source again (10%), hands 39%.
- Sister Rime won 97% almost without hands: she froze the Abbot 16 times in 41 s. He hardens to the cold now, and Brittle pays your own blows double.
- Wins: average 22%, expert 71% (28 and 83% before), gods 70 to 90%, average with the whole tree 33 to 38%, on a path 35 to 68%. The tree is below its target of 45%: look again with the tolls.
- Checks found what films did not: the wheel passed lone foes by (3 blows in 30 s, so it leans to them now), the dead grabbed crowds your third strike could not reach, three cards ran over. An event named one of its own fields `k` and lost its name, so the hand's shock wave was never drawn.
- 16 breaks on purpose in copies: 14 caught, two checks tightened, all caught. All 833 older sprites unchanged. Warnings heard 87% or more. Dots .4 to .7%. The bake takes 20 s, with the interface on a sheet of its own.
- Open: Hands of the Dead is worth nothing extra to an expert at toll 3 (within the noise). Sister Rime is still only 18% by hand.

**Pass 66: Two new foes, and big foes that get to fight**
- Research and a plan for foes, places and a corner map are in [WORLD.md](WORLD.md). Every foe asks one question and no two ask the same.
- **The Pallbearer** (from 1:40) and **the Thurifer** (from 3:25): art, eight or more directions, deaths in pieces, own warnings in sight and sound, a first meeting alone with one line that says the answer.
- **Found: big foes almost never attacked.** In an expert night 12 giants made 0.4 attacks between them. They arrived too late, and any axe or splinter broke every wind-up. Now only your own blows break their balance (`GREAT`, `ALONE`), and they walk fast while they are far (`STRIDE`). Attacks a night: giants 4, Pallbearers 3, Thurifers 4. Kindling's flares count as your own blow, because Saint Cinder has no other way in (48% without it, 66% with it).
- **Your own fire no longer hides what is about to hurt you**: no flame stands on a warning, and with more than five pools at once each burns low.
- **Bug caught before it went out:** the new warnings had taken the numbers of two shapes in `F_GROUND` that were in use (the pit of Mass Grave, The North Star), so all four were drawn wrong. They are 13 and 14 now, and `check.ts` fails if two shapes ever share a number.
- Measured: expert 68%, average 17 to 18% (430 nights), novice 0%; gods 66 to 82%. The boss still deals 44% of what hurts an expert, the Thurifer 16%. Tolls bite again: toll 5 36%, toll 9 5%. Expert's own hands do 39% of the damage (target 40). Warnings: Thurifer 100%, Pallbearer 96%, 82% in the loudest minute (17 heard). 0.3 to 0.8% dots in late fights.
- **Still weak:** the Pallbearer hurts little (3% of an expert's harm), he is a wall more than a threat. The giant still falls stiffly. Average is at the low end of its range, so watch it when the places of pass 67 give more.

**Pass 67: Two places worth walking to, and a map to find them**
- **The Sealed Vault, the Blood Font and the corner map**, as planned in [WORLD.md](WORLD.md). Until now nothing made you cross the map.
- Rounds: the font first looked like a horned helmet. The vault's candles smothered it and its light burned out the lid. The bound wore boxes that read as check marks: now a small cold flame stands over each. The casket was taken before the lid had moved. The first vault was cleared in 3 s: with three ranks and a big one at the end it takes 12 to 13 and can be lost (1 of 30 by an expert, 4 of 27 by an average player).
- Of 30 nights each, an expert opens the vault in 29 and an average player in 23. The font is paid 17 to 19 times and broken 5 to 10, so both answers are used.
- New check, `haunts.ts` (3,099): it found that the font marked one quarter twice. Seven rules broken on purpose, all seven noticed. Two older checks hung on luck: the lesson's stands still among foes and dies on most seeds (in the last release too), and the mirror's floor lay exactly on what it deals.
- Measured: expert 78%, average 18 and 28% (370 nights), novice 0%; gods 73 to 95%; tolls 1/2/3/5/9: 80/68/59/52/14%. Warnings heard 82% or more (the lowest is the Pallbearer's, 17 heard). All 902 older sprites unchanged. Dots .1 to .6%.
- Two sounds from recordings we had (`chains`, `tomb`), no credits used.
- **Still weak:** a late fight as Saint Cinder is mostly flames (B2 above). Sister Rime wins 95%, 18% of it by hand, and the expert is near the top of the range, so the mini bosses should add danger before they add rewards. The vault's fight is still a crowd, not an opponent.

**Pass 68: What fights by itself steps back**
- **The order of what you see** (B2). Measured first: in a late fight as Saint Cinder 6.7% of the screen was loud (bright and strongly coloured), and foes owned a thirtieth of that. The knight was orange on orange.
- Now your automatic powers cool down as the screen fills, the floor round the knight darkens, white flashes on foes are kept for your own blows, and foes killed together die as dark shapes edged with fire (eight at once used to be one yellow patch). Lights can no longer bleach a body, so the knight stays red.
- Rounds: the first version sank white to a dirty beige, and the darkened floor darkened the knight with it. Both mended.
- Measured on the same nights, before and after: loud share 6.7 to 3.2% and 4.6 to 2.9% as Saint Cinder, worst moments 9.2 to 4.4%; the knight stands out a tenth to a quarter more there. As The Judge and Sister Rime it is about the same, and no foe or hero is covered more than before.
- Films found two things stills did not: the dimming breathed ten times a minute (now it goes back at once and returns slowly, 2 a minute), and Old Sexton's spirits buried the knight (now they step back, and one that hangs in front of him is glass).
- **Post processing** (B3): the glow stayed, the ripple and the split colours went.
- The rules are untouched, so every night plays as before and no win rates were run. No new art or sounds. Dots .1 to .4%.
- `soak.ts` now fails when the hero, a striking foe or the sword's swing steps back. My first version of that check missed the ordinary swing, and a break on purpose showed it.
- **Still weak:** the ring of Immolation and the wheels are still bright round the Abbot. The Heavy Hand is calmer but still very large. A knight in the middle of ten foes is hard to find for a moment.

**Pass 69: The Hearse, the first mini boss**
- **Two dead horses and a coach at 3:25** (B1), planned in [WORLD.md](WORLD.md) from five other games. Its question is *what stands behind you?* Trees and pillars were scenery until now: here they are the answer.
- **Its reward deepens a build and never widens it**: one blessing you hold becomes Epic. No new power.
- Rounds: the coach was so pale that Sister Rime's cold turned it into an ice block (darker lacquer, frost only on the wheels). The gold coffin was lost in its own wreck (the wreck darkens and sinks, the coffin stands in front with a gold edge). The white flash of a hit covered a third of the fight (a third as strong now). Its health bar lay over the shrine's words (narrower and higher).
- **Found and mended:** Wrath crashed the game while the Hearse was on the screen. Leaving it alive stopped every formation for good, so not fighting it was the easy way (45 seconds now). A night could bring one formation three times and another never; now each comes once before any comes twice. The Pallbearer's knock was heard 78% of the time late in the night, now 91%.
- Tuned harder than first built (health 2,900 to 4,000, a charge from a fifth to about half of your health), because danger was asked for before reward.
- Measured, 48 nights each: an average player meets it in 47, breaks it in 40 and needs 24 s; an expert breaks it in 47, in 25 s. It is overturned 1.6 times a fight and runs past 2.5 times. The gold is taken 83 times of 87. Whole nights: expert 76% (105 runs) and 79% over the five gods (68 to 89%), average 18%, novice 0%, never dashing 0%; tolls 1/2/3/5/9: 67/77/67/50/10% (30 runs each). Its warning was heard 20 times of 20. All 929 older sprites unchanged.
- New check, `hearse.ts` (153). Eleven rules broken on purpose: nine caught at once, and the two that slipped through got better checks.
- Five sounds from recordings we had (`hooves`, `t_hearse`, `whip`, `tyres`, `wreck`), no credits used.
- **Still weak:** As Saint Cinder the crash can drown in your own flames. An expert is rarely hit by it.

**Pass 70: The tolls ask for something**
- **Every system so far added strength and none added danger**: with everything owned the expert won 69 to 88% of the last toll. The research (in [WORLD.md](WORLD.md)) says the same everywhere: a harder run needs a new rule, not bigger numbers. Three old tolls only took something away (no flasks, no rerolls, slow dashes). They are gone.
- **New: The Burning Mile, The Standard, The Restless, The Great Dead, The Last Bell.** Each one gives you something to do about it: fell the bearer and the line reels, strike the bones first, put a bell-bearer between you and the Hearse.
- Rounds: the standard was lost in the crowd (carried higher, with the gold edge of a bell-bearer). Dust rose in the wrong place for whoever was called to a fixed spot (also for the Abbot's bearers, in every older release).
- **Found while tuning: one blow could kill from full health**, at every toll. Now none takes more than 70%. The candles' fire follows only the gentle part of the curve.
- Everything owned, 20 to 24 nights each, before and after: toll 9 69 to 40-45%, Headsman 88 to 50-65%, Inquisitor 81 to 55-70%; toll 7 77 to 67-80%; average at toll 5 54 to 35-50%, at toll 7 21%. Nothing owned, tolls 1/2/3/5/9: 70/80/57/43/7%.
- The plain night: expert 82% (200 nights, 80 to 81 before the cap: two points over the target), average about 22%, 48% with the whole tree, novice 0%, gods 68 to 89% (before the cap). The cap made it a little kinder, so the Abbot hits 3% harder. At 7% the average with the whole tree fell to 43%. The first charge of the burning Hearse now always has its full warning.
- New check, `tolls.ts` (337). Fourteen rules broken on purpose: one slipped through and got a better check. `soak.ts` plays every other run at toll 9 and goes on to the Abbot, `warnings.ts toll9` listens there: 86% or more heard.
- 940 older sprites unchanged. Three pictures of the coach are a little darker: pass 69 meant them so, but the baker had stopped working before they were drawn again. It runs again. No credits used. Dots .4 to .6%.
- An older fault found by the longer soak: far to the west The Judge's hanging swords blinked out for a moment (a remainder of a negative number).
- **Still weak:** In a small window a standard above you can stand behind the words under the clock.

**Pass 71: A child to walk home, and a bargain with the Abbot**
- **The last two of the four places** (W4). Research first ([WORLD.md](WORLD.md)): walking with somebody is what most players hate, so she never needs leading, goes at your pace, cannot be hit, shows why you are losing her, and costs nothing when lost. The altar offers its bargain late, when you know how strong you are.
- **Changed from the plan:** the Tithe makes the second chest Holy instead of adding a fourth.
- Rounds, the child: quiet strolls at first (now the ground opens before her three times, and her light flares when she takes your hand). Her own light bleached her to a white pawn and her body hid her flame: she is lit softly now, her candle stands out beside her and warms the stones ahead. Shrines hid her: what stands in front of her turns to glass, as it does for the knight.
- Rounds, the altar: 3% took the candle by accident in a fight, so the blade must rest. His first candles were free to ignore, so a burst one now costs you ground, and he plants them faster.
- **Found and mended on the way:** at a tree she stepped back instead of round it and stood there for good (4 walks of 60; now 240 of 240 get home, and one who is wedged slips past). Her gate dropped a relic it should not. Foes who walked towards the light of the gate slipped between two steps of it.
- Measured: expert 80 and 81% (45 and 140 nights), average 22%, novice 0%, never dashing 0%. Average with half the tree 30%, whole 48%, whole at toll 3 23%. Tolls 1/2/3/5/9: 77/77/70/40/10%. Gods, two sets of nights: Cinder 68 and 75%, Judge 75 and 85, Rime 89 and 90, Martyr 95 and 85, Sexton 70 and 65: 25 to 27 points apart, just over the limit.
- **The candle's price**, the same nights with and without it: expert 0 to 14 points, 10 with everything owned (92 to 82%), average with the whole tree 20 (60 to 40%). The expert brings the child home in about half of the nights she is there.
- New check, `soul.ts` (191). Eighteen rules broken on purpose: two slipped through and got better checks. `soak.ts` now sends the child into every night and the candle into every fight with the Abbot, `warnings.ts candle` listens to it: every warning of his was heard.
- One check of `nights.ts` counted a formation that rose in the same instant as the throng. It no longer does.
- 951 older sprites unchanged. All sounds from recordings we had, no credits used. Dots .3 to .6%.
- **Still weak:** Sister Rime and Old Sexton are 20 points apart or more. In the middle of ten foes the child is found by the bar over her head, not by herself.

**Pass 72: The Shepherd, the third path**
- **All about the miracles** (S4), and still about your hands: *Judgement plants a crook*. Your miracles go there and fight 50% harder, the lesser dead walk to its lantern for six seconds, and a dash through it takes everybody home. The first card is a miracle instead of a sword's blessing. No new miracle was added: he makes the ten there are worth more.
- **Changed from the plan** (a sixth miracle, a sword that points): more miracles would only have been more on the screen, and a sword that points asks nothing you do not do already. Where to plant, when to stay and when to take them home are real questions. Ten gifts, three of them pairs: Homecoming, Whistle, The Fold or Night Watch, The Drove, Shelter or Shearing, Vespers, The Cord or The Tally.
- Rounds, the rules: at first the dead simply followed the hero and the crook stood alone (14% wins against 28% without a path), so the lantern draws them. Shearing counted kills and did nothing against the Abbot: it counts blows. The last gifts did 1 to 2% of the damage and are stronger now.
- Rounds, the art: the lantern shone half as bright as a torch and was the last light in the queue. It comes first now and lights a golden pool. The lambs looked like pigs (long dark faces, ears at the side). Stakes and ring were drawn on top of each other. The notches fall as strokes, like a tally.
- **The Block** (Headsman) fell twice a night at twenty lines, so nobody would have seen it. Twelve lines: five to seven times. Before the change it won as often as its partner (58 and 58% of 120 nights), so only the demand changed. After it: average 41% against 53, expert 86 against 90 (72 nights a side, so 12 points can be luck; measure again).
- **A mistake of ours corrected:** the Headsman is not 20 points stronger than the Inquisitor. See "Next, smaller things".
- Measured, four full builds together: average 41% (88 nights, sides of a pair within 9 points), expert 89% (88), everything owned at toll 7 82% (72) and at toll 9 53% (72). Without a path 28, 81, 61 and 33. Nights without a path and as an Inquisitor are the same as before in every number.
- `paths.ts` checks his heart, the ten gifts, the texts, the Abbot's ring, and 30 against 144 Hz. Seventeen rules broken on purpose, all seventeen noticed. `soak.ts` walks all three paths, `warnings.ts flock` listens to him: 83% or more of each foe heard, most of them 94 to 100.
- Sounds from recordings we had, no credits used. Dots .4 to .8%.
- **Still weak:** in The Fold's ring stakes also rise round the Abbot, whom they do not hold. In average hands a Headsman with The Long Shadow wins more than the other two paths.

**Pass 73: Three Librams**
- **Judgement was the one button that felt the same in every run.** Each Libram asks one thing of the hands (I4): the Pillar, keep it on them; Swords, line them up; Mercy, let them come close. Gods, charms and paths add to each of them, once for each Judgement, where you aimed. The Psalter is what it was: 12 old nights are the same in every number.
- Rounds, the rules: aimed close, five swords fell on one heap (the row is at least 95 long). Mercy promised to throw foes back and moved them 13 steps: it now sets them down at the edge of its light. A second Pillar moves the first instead of standing beside it. Mercy's healing comes from a well that fills in five seconds, or Blood Price paid for itself.
- Rounds, the art: the pillar is turning fluted light you can see through, not a block. Swords left in the ground hid what they had struck, so they go after a third of a second. Paid for in blood, the ring was red on the floor, where red means danger: pale blue now, rose only in the air.
- Measured, 40 nights each: expert Psalter 80, Pillar 80, Swords 83, Mercy 83%. Average 28, 25, 25, 38. Inquisitor (32 each): expert 91, 97, 78, 94, average 59, 41, 59, 59. Shepherd (32): expert 81, 88, 78, 97, average 44, 56, 50, 56.
- **Two things with one name, twice.** The Pillar and Trinity's beams both told the view of a `beam`: every beam would have fallen as thunder. Looking for more of the kind found one that was live since pass 67: when the Abbot's great swing ended, the vault sent a soul flying to nowhere. Both have names of their own, and `librams.ts` now fails if two rule files ever share an event, or a screen hears one twice.
- The baker counted an empty row as content and could make a sheet 64 rows too tall. Mended.
- New check, `librams.ts` (271). Seventeen rules broken on purpose: one slipped through and got a better check. `soak.ts` carries all four books. Every foe is still heard: 85% or more, most 94 to 100.
- 990 older sprites unchanged. All sounds from recordings we had, no credits used. Dots .5 to .9%.
- **Still weak:** in average hands the Pillar is worth less to an Inquisitor than the other books (41% against 59): leading the light and setting a window at the same time is a lot. In The Fold's ring stakes still rise round the Abbot.
