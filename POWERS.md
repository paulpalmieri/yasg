# Miracles: the powers that fight beside you

**Names on the screen changed in pass 106** (`LOOP.md`, "Words on the screen"). This file still uses many of the old ones. The ids are the same: look a thing up by its id in `src/sim/data.ts`, `ways.ts` or `arms.ts`.

**On hold since 24 December.** The user wants no more powers at this stage. Groups D to G wait until they ask.

The plan for the automatic powers the user asked for on 24 December: "projectiles, auto shoot stuff, summons, axe whirling, auras… We want crazy effects, crazy combos, with attack speed/area of effect that applies to those skills… it's a non-exhaustive list, we want a lot of power… so you invent them yourself."

Nothing here is in the game until the table at the end says so.

## What makes them fun
Read on 24 December. Interviews and talks were thinner than hoped: no talk by the makers of Vampire Survivors or Hades on this exact subject turned up, so the last two points are our own reading.

- **A weapon is a place and a rhythm, not a damage number.** The base weapons of [Vampire Survivors](https://vampire.survivors.wiki/w/Weapons) differ by where they hit: both sides, nearest foe, a circle round you, a falling arc, a zone left behind, there and back. Holding several means covering the holes of one with another.
- **Every number you raise must show.** There, each weapon lists size, speed, count, duration, cooldown and how many it goes through, and the hero's own numbers change all of them. Growth is seen on the screen, not read on a card.
- **A goal inside the run.** Weapons [change form](https://vampire.survivors.wiki/w/Evolution) once they are full and their partner is held. Looking for the partner is what makes a middling card exciting.
- **A combo must beat the plain choice, and not be written on the card.** Andrew Cedotal's [test](https://speakerdeck.com/cedotal/life-liberty-and-the-pursuit-of-comboness-roguelike-celebration-2024-talk): two things together must be worth more than the two best plain things, or nobody should pick them. "Worth more if you own B" is a weak link. A shared resource between them (Burn, Chill, Bleed, spirits, bones) is a strong one, because players find it themselves.
- **Quick hits carry little, heavy hits carry a lot, and what is set off sets off nothing.** Risk of Rain 2 gives each skill a [share](https://riskofrain2.wiki.gg/wiki/Proc_Coefficient) for its on-hit effects. With it, everything can combine with everything and nothing runs for ever.
- **You must still see yourself and the danger.** Clutter late in a run is the usual complaint about these games.
- **The hands must stay busy.** The user's first wish was active, hard combat. Powers that only play themselves would take it away.

## The rules
1. **A miracle works by itself, and your hands make it better.** Each answers one thing you do: a third strike, a dash, a perfect dash, Judgment, resting the blade.
2. **Every number of yours applies to every miracle.** Attack speed is how often, Size is how large, Duration is how long, and damage and critical chance count in full. One new virtue, **Multitude**, adds one to every count: one more axe, moth, hound, lance.
3. **A miracle carries your sword's blessing.** Searing Edge makes axes burn, Frostbite makes them chill, Lacerate makes them bleed, Gravebite curses, Verdict counts them. Quick ones carry a small share, heavy ones all of it. That alone is 25 miracles times 5 swords.
4. **What is set off sets off nothing.** Bursts, arcs and blasts carry no blessing.
5. **Three ranks, and each changes the picture**: one more, a wider ring, a new move. Never only a number.
6. **At rank three it ascends, if you hold its partner.** The card always shows the partner, so you can plan. The ascended form is a new sight, not a bigger one.
7. **Five at most**, so choosing still hurts.
8. **Seen but never in the way.** The hero is drawn over them. Red on the floor stays the foes' alone. Rings and auras are thin lines on the ground, bodies are never covered for longer than a blink, and each miracle is filmed with 60 foes on the screen before it goes in.

9. **Only one of you is bright.** A likeness, a ghost or a double wears dark, dried colours. What is large (a hand, a spear) turns to clear glass while it stands in front of you. What strikes many at once does not flash them white.
10. **The sword stays the largest single source.** `playtest.ts skill` prints it. When a new group pushes it down, take from the miracles and give to `KEEN`.

## What changes in the game around them
- The first card stays a blessing for the sword (level 2). **The second is always a miracle**, three to choose from, about 25 seconds in. After that at least one card in three is a miracle or a rank, until three are held.
- About 22 levels a run instead of 16, because there is more to build. The crowd of pass 55 pays for them.
- The hero does 100 damage a second at 1:30 and 900 at 5:00 now. With miracles it will be more, so the foes get tougher until the win rates are back on target. In a full build the sword, dash and Judgment should still do more than half.

## The roster
Five for each god. "Hands" is what you do to make it better.

### Saint Cinder
| Miracle | What it does | Hands | Ascends with |
|---|---|---|---|
| **Cinder Moths** | Moths of fire flutter out and each looks for a foe that is not burning yet | A foe that dies Burning hatches another | Wildfire → **Phoenix**: a bird of fire hunts through the crowd, sooner for each foe that dies Burning |
| **Burning Wheel** | A spiked wheel rolls out through everyone, comes home past your side and leans to where most foes stand | Strike it as it comes home and it goes where you aim, faster and harder each time | Kindling → **Catherine Wheel**: throws sparks to all sides as it rolls |
| **Swinging Censer** | A heavy censer on a chain, back and forth in front of you, trailing hot smoke | A third strike lets the chain out to its full length | Fever → **High Mass**: two censers, and the smoke itself catches fire |
| **Votive Candles** | You leave candles where you walk. A foe that comes close sets one off, and it lights the next | Judgment lights them all at once | Trail of Coals → **Procession**: they walk after you |
| **Firebrands** | Three brands thrown high, each lands and burns the ground | Dash under one to catch it and throw it again | Pyre → **Rain of Brands** |

### The Judge
| Miracle | What it does | Hands | Ascends with |
|---|---|---|---|
| **Halo** | A disc of light cuts through to the farthest foe and comes back | Strike as it returns and it leaves again at once, harder | Precision → **Trinity**: three at once, and the beams between them cut |
| **The Heavy Hand** (planned as The Gavel; the Inquisitor had taken the hammer) | A hand of light falls where most foes stand. From rank two a shock runs out from it | A perfect dash calls it down on whoever struck at you | Rolling Thunder → **Court in Session**: three blows on one spot, each wider |
| **Chains of Law** | Chains tie three foes together. What one suffers, all suffer | A third strike pulls them into one heap | Execution → **Shared Sentence**: when one dies, the others are struck for it |
| **The Watching Eye** | An eye over your shoulder sweeps a beam slowly after your aim | Hold your aim still and the beam widens | Conductor → **Nothing Hidden**: the beam goes through to the edge and splits |
| **Thunderhead** | A small black cloud drifts over the crowd and strikes under itself | Dash through it and your sword takes its charge | Tempest → **The Long Storm**: it grows with every kill beneath it |

### Sister Rime
| Miracle | What it does | Hands | Ascends with |
|---|---|---|---|
| **Breath of Winter** | A ring of cold round you that chills whoever is in it | Rest your blade and it widens, dash and it bursts outward | Stillness → **The Long Dark**: night falls inside it, arrows drop out of the air, and nothing Frozen thaws |
| **Ice Lances** | Lances form round you like a crown, then fly out to all sides | A perfect dash fires a second crown | Brittle → **Black Frost**: every lance splits where it lands |
| **The Splinter** (planned as Stained Glass; the Inquisitor had taken the glass) | A splinter of ice leaps from foe to foe | Out of a Frozen foe fly three. A third strike throws one more | Shatter → **The North Star**: where it ends, six rows of ice spears run out |
| **Weeping Statue** | A statue rises and foes turn on it instead of you | Strike it and it bursts into ice | Frozen Sentence → **Garden of Statues**: Frozen foes that die become statues |
| **White Stag** | A stag of frost charges across the field, leaving ice | It runs the way you last dashed | Glacial Step → **The Winter Herd** |

### The Red Martyr
| Miracle | What it does | Hands | Ascends with |
|---|---|---|---|
| **Whirling Axes** | Headsman's axes circle you | A third strike flings them out to twice the distance and back | Open Wounds → **Headsman's Round**: a second ring the other way |
| **Crown of Thorns** | Thorned vines lash out to both sides | Faster the less health you have | Leech → **Bramble King**: what they kill feeds you |
| **Seven Sorrows** | Seven swords fall in a line, away from you, along your aim | Judgment calls them at once | Penance → **The Eighth**: one last sword, as large as a house |
| **Beating Heart** | A heart beats in your chest and every beat strikes all round you. It beats faster when foes are close | Strike on the beat for double | Vitality → **Two Hearts**: beats that answer one another |
| **Blood Mirror** | A likeness of you in dried blood stands at your back and strikes when you do, for a share of the blow | All of them: it does nothing without you | Sanguine Rite → **Hall of Mirrors**: a third strike calls six in a ring, and all cut inward |

### Old Sexton
| Miracle | What it does | Hands | Ascends with |
|---|---|---|---|
| **Grave Hounds** | Two hounds of bone hunt by themselves | They drop everything for the foe you struck last | Restless Dead → **The Wild Hunt**: a whole pack runs across the screen |
| **Coffin Nails** | A quick stream of nails towards your aim | The third strike drives every nail in a foe home at once | Reaper → **Sealed Shut** |
| **Hands of the Dead** | Hands burst from the ground, hold whoever is there and tear at them | A held foe takes your third strike twice | Gravebite → **Mass Grave**: one great pit, and as it shuts it keeps the weak |
| **Murder of Crows** | A flock circles far out and dives into the crowd | Judgment sends it where you point | Bone Choir → **Blackout of Wings** |
| **The Bone Heap** | Every 25 kills, the bones on the floor pile up into a giant who fights for you | Dash through him and he slams | Barrow Guard → **He Will Not Lie Down**: he rises again once |

Later: **unions**, one for each pair of gods, where two ascended miracles become one.

## Combos to look for
None of these is written on a card. Each should be found by somebody, and each must beat the plain choice (test it with `worth.ts`).
- **Axes + Lacerate + Open Wounds + Blood Storm**: every turn adds Bleed, wounds burst, each burst calls lightning.
- **Chains of Law + anything heavy**: one Gavel on one foe is three.
- **Breath of Winter + Absolute Zero + Stained Glass**: the ring freezes, the shard leaps through frozen foes and triples each time.
- **Moths + Funeral Pyre + Grave Hounds**: moths light them, the dead rise as spirits, the hounds bring down the rest.
- **Blood Mirror + Static Charge**: your likeness slams as well.
- **Halo + Fever**: attack speed brings it back sooner, and every catch throws it harder.
- **Coffin Nails + Verdict**: a stream of small hits that counts to three very fast.
- **Votive Candles + Thunderstep**: dash back through your own path and the blast lights it all.

## How it is built
- `src/sim/miracles.ts`: one table of miracles (god, period, damage, count, size, share, ranks, partner) and a few ways to move: circle, seek, there and back, roll, fall, spread, leap, aura, likeness, and bodies that hunt. A new miracle is a line in the table and, at most, one new way to move. No drawing or sound in it.
- `src/sim/engines.ts`, `src/slice/engines.ts` and `tools/bake/slice/engines.ts`: the same three for the second five.
- `src/slice/miracles.ts`: how each looks. Art in `tools/bake/slice/miracles.ts`, shaded like the foes and the scenery, not flat.
- A source name for each in `m.by`, so the end page can say what did the work.
- The bots learn to choose them and to use their hands: strike a returning Halo, rest the blade in the ring.
- Sounds from recordings we already have.

## Order of work
| Group | Miracles | State |
|---|---|---|
| A | The system, the second card, and one of each kind: **Whirling Axes, Cinder Moths, Halo, Breath of Winter, Grave Hounds** | done, pass 56 |
| B | Their five ascended forms, and Multitude | done, pass 60 |
| C | **Burning Wheel, The Heavy Hand, The Splinter, Blood Mirror, Hands of the Dead**, with their five ascended forms | done, pass 65 |
| D | **Swinging Censer, Chains of Law, Ice Lances, Beating Heart, Coffin Nails**, with their ascended forms | next of the powers, after W1 to W4 of `LOOP.md` |
| E | **Votive Candles, Thunderhead, White Stag, Seven Sorrows, The Bone Heap** | |
| F | **Firebrands, The Watching Eye, Weeping Statue, Crown of Thorns, Murder of Crows** | |
| G | The unions | |

The new HUD, icons and font (P3 to P5 in `LOOP.md`) come between groups, early, so that new icons are drawn once, in the new style.
