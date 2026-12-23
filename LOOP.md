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
| Damage from active play (attack, cast, dash, wrath) | over 55% |
| Best patron win rate minus worst (expert) | under 25 points |
| Levels per full run | 13-18 |

## Log

**Pass 1: rules and difficulty** (headless sim, 5 bot skill levels, 312 runs in about 14 s)
- Start: expert won 96%, boss died in 11 s, wraiths dealt 60-90% of all damage, skeletons dealt almost none.
- Slower wraith tell that stops tracking earlier, tougher and faster skeletons, more simultaneous attackers, steeper scaling, 24,000 HP boss.
- Builds were cosmetic: random picks won 93% against 97% for good picks. Added a chosen first blessing, one patron per card, Devotion, and stronger effects.
- Grave played itself (28% active damage). Spirits now hunt the foe you last struck.
