# Improvement loop: Slice 1, Ashen Reliquary

Every pass: read the scorecard, take the weakest item, change it, playtest it, commit, log it here.

## Rules
- Active first. The player aims, attacks, dodges. Nothing important happens on autopilot.
- Hard but fair. Every hit on the player was telegraphed and avoidable.
- Builds must change how you play, not only the numbers.
- Art is made from scratch, at one pixel scale, and stays inside the Ashen Reliquary ramps.
- Directions 2 and 3 stay playable in `styles.html` and tagged in git. Never delete them.
- Art direction belongs to the user. Offer options at checkpoints instead of deciding big look changes alone.
- Measurement scripts finish within about a minute. Commit locally only, never push.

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

## Next
- Waiting on the user: mood, Abbot, hero look.
- Saint Cinder active damage is about 51% (target 55).
- Sound mix has only been checked by level, never by ear. Music is synthesised in `tools/audio/music.ts`.
- Saint Cinder's portrait crown is one flat tone. Cleave is thin when facing straight up or down.
- Harder tolls (tier 1 and up) have never been measured.
