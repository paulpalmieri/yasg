# Specializations: which knight you are

The user's wish of 24 December: "I think having a talent tree for some passive boosts is great. But I also want a world of warcraft style talent. Where we can choose different specilizations for our character. Reasearch before making it."

Read this before touching specializations. `LOOP.md` says where the work stands. All four are built: two short ones and two deep ones.

## What makes them great
Found by reading Blizzard's own explanations of World of Warcraft's talents, a history of how the system changed five times, and its critics. What is marked (ours) is our own judgment.

1. **Never let strength and play compete for the same point.** Whenever a plain bonus stands beside something that changes how you play, people take the bonus. World of Warcraft now keeps two separate pools. We have the first already: the **Ash Tree is for strength**, and specializations are for how you fight. No node here is a plain number.
2. **The heart of a path is free.** Its first power is yours the moment you choose it. Points only decide what grows from it.
3. **Either this or that.** Pairs of which you can have only one make two players of the same path different.
4. **Few points, every one felt.** World of Warcraft has about 61. A run here is six minutes, so six is plenty.
5. **Changing your mind is free.** When changing cost gold, everybody copied one build and stayed with it.
6. **No must-haves and no traps.** A node that everyone takes belongs in the free part. A node nobody takes gets redesigned.
7. **It must show in the first ten seconds** (ours). Early on we had three starting oaths and the user removed them, because they "don't really bring anything crazy". A path that only shifts numbers would be the same mistake again.

## How it works here
- One hero, the same look. Between runs you choose a path, on a page of its own beside the inventory and the Ash Tree (`src/slice/path.ts`, saved as `ashen.path`). If you enter without a path, your first blessing offers one for free. R keeps the knight and shows the usual three strikes. Choosing a path here remembers it in camp. Once chosen it lasts for the run.
- **Playing a path teaches it.** A run earns one merit for every second it lasted, 150 more for reaching the Abbot and 250 more for beating him. Points come at 150, 450, 950, 1600, 2400 and 3400 (`MERIT` in `src/sim/ways.ts`): the first after one short run, the last after about ten.
- Each path has a heart, which is free. The two short ones have ten gifts in four rows, the two deep ones are described below. Three pairs are either this or that, so seven can be lit at most, and there are six points: you always leave something out. A row opens when anything in the one before it is lit. Points move freely between runs.
- The page is a stone slab, read from top to bottom: blood runs from the heart along channels to everything you have lit, light on the others. A path you do not walk is cold and dry. Four tabs above it (Q) turn from one to the next, and looking changes nothing: a run takes the gifts of the path you walk.
- The gods, their blessings and the miracles stay open to every path. A path changes what your own hands do, so every blessing plays differently on each.
- Without a path the game is as it was, step by step. The page opens after the first run that brings ash or an item home, like the Ash Tree.

## Two short classes
Each takes one thing you do and makes it the centre.

### The Headsman: the sword (built, pass 63)
**Heart: The Chalk Line.** Cut three or more marked foes at once for 12 extra damage each. Strikes draw a line on every foe in front of you, far beyond the blade, up to three each. The third strike cuts along every line near you, from the nearest outward, and whoever is left under a tenth of their health loses the head. The rules are in `src/sim/headsman.ts`, what you see in `src/slice/headsman.ts`, the art in `tools/bake/slice/chalk.ts`.

| Row | Gift | What it does |
|---|---|---|
| 1 | Rolling Heads | a head flies at another foe, hits it and draws a line |
| 1 | No Rest | a dash keeps your row of three and draws lines on everyone you pass through |
| 2, either | Long Shadow | the third strike runs on along the ground and draws lines |
| 2, or | The Hanging Blade | a blade hangs where it fell, and drops when you step away |
| 3 | Follow Through | take a head, and the next strike is a third strike |
| 3 | Day of Reckoning | Wrath draws three lines on all it reaches, and third strikes find every line in sight |
| 3, either | Steady Hands | blows during the third strike hurt half as much |
| 3, or | Last Rites | three heads in one strike heal you |
| 4, either | The Block | twenty lines in one strike, and every foe stands still for a second |
| 4, or | The Second Headsman | your shadow strikes beside you, a beat later |

What we learned: the first version marked only whoever the blade touched, and took one neck a slam, because a careful player meets few foes at once. Lines that reach far ahead made it 8 to 14 at a time and about 170 a night. Evensong's lunge and the slam of The Long Silence count as third strikes. The slam of The Long Silence also draws lines all round, because that sword hardly ever cuts.

### The Inquisitor: Judgment (built, pass 64)
**Heart: Three Nails.** Catch three enemies to drop a hammer. The first crack deals a quarter of the glass damage. The rest falls with the hammer, with an extra 16 damage at its centre. You hold three Judgments, called down up to 240 away and in a fifth of a second. Each drives a nail of light into the ground, and the third nail closes a window of stained glass between them: everyone inside is struck, harder the smaller the window is. Nails wait six seconds. Your sword brings Judgments back sooner. The rules are in `src/sim/inquisitor.ts`, what you see in `src/slice/inquisitor.ts`, the art in `tools/bake/slice/court.ts`.

| Row | Gift | What it does |
|---|---|---|
| 1 | Witness | a dash leaves a nail where you stood |
| 1 | Open and Shut | a Judgment that kills three comes straight back |
| 2, either | The Rack | a closing window drags everyone to its middle |
| 2, or | The Pyre | a closed window burns for three seconds |
| 3 | Confession | whoever lives through a window takes a quarter more harm for five seconds |
| 3 | Last Judgment | while Wrath lasts, Judgment has no end |
| 3, either | Asylum | close a window round yourself, and blows hurt half as much for two seconds |
| 3, or | Tithe | a window on five foes or more heals you |
| 4, either | The Rose Window | windows stay for six seconds, and strike again when you close another |
| 4, or | The Hammer | every window calls the hammer, even on one foe. The centre hit rises from 16 to 60 |

What we learned: the first plan had single verdicts, and one triangle as the last gift. The triangle was the only idea that asked something new of your hands, so it became the heart. It has to pay to aim: a small window strikes nearly three times as hard as a wide one, a wide one catches more. With keys or a gamepad nobody can point at the ground, so there the three nails go round the nearest foe (`NAIL.round`). Whoever walks this path for the first time is told once: "Drive three nails round them".

## Two deep classes
The user's wish of 25 December: a 4th class of projectiles that split and bounce, and the 3rd one about summons, because the Shepherd "doesn't really work". Both "deep", with "more points, more passive, kind of like wow classic", on a tree that runs **from top to bottom**. So these two follow other rules than the Headsman and the Inquisitor:

- **Seven rows, up to four columns, 30 points** (`deep` in `src/sim/ways.ts`). A talent has one to three ranks. A row opens with every 4 points spent above it (`GATE`). Some talents also need the full ranks of one before them (`needs`, the arrows on the page).
- **Small numbers are allowed here, below something that changes how you play.** Rule 1 above still holds for the two short classes. In a deep tree the passives are what you walk through and choose between, and every row also holds something new to do.
- **Three ends, never all three.** 44 and 45 ranks for 30 points. Each end hangs off its own column, and what suits it stands on the way.
- **The first points come fast.** Two after one run, 15 after about ten, all 30 after about 25 (`DEPTHS`). Everything can be taken back at any time between runs, for nothing.
- A rank is the same name once more in the save (`got`). `settle` throws out whatever cannot be true. Merit earned as a Shepherd counts for the Gravecaller (`ONCE`).

### The Gravecaller: an army (built, pass 100)
**Heart: Raise the Dead.** Enemies you kill leave bodies. Judgment raises up to three of them as soldiers for 16 seconds. Small enemies fight your soldiers before you, and your third strike sends them all at whoever you hit. With no body near, Judgment still brings one. The rules are in `src/sim/gravecaller.ts`, what you see in `src/slice/gravecaller.ts`, the art in `tools/bake/slice/gravecaller.ts`, the checks in `tools/play/gravecaller.ts`.

- **The Bone Giant** (left): a wall of soldiers round a banner, and with a full army the next Judgment joins them into one giant.
- **The Legion** (middle): more and more of them, who raise themselves. Wrath takes away the limit.
- **Mass Burial** (right): soldiers are bombs. Dash through one to set it off, it drags enemies in, and one explosion sets off the bodies round it, and those the next.

### The Exorcist: silver that bounces (built, pass 100)
**Heart: Silver Bolts.** Every strike throws a bolt that bounces to a second enemy, a third strike throws three. Judgment leaves a mirror for six seconds, and a bolt that flies through it comes out as three. The rules are in `src/sim/exorcist.ts`, what you see in `src/slice/exorcist.ts`, the art in `tools/bake/slice/exorcist.ts`, the checks in `tools/play/exorcist.ts`.

- **Comet** (left): more bounces, each one stronger. Spent bolts come back and you catch them, a full hand makes the next strike a third strike, and a bolt that has bounced three times flies through everyone and returns.
- **A Thousand Splinters** (middle): bolts break on kills and critical hits, and splinters that kill break again.
- **Echo** (right): up to three mirrors with light between them. What flies into one comes out of all.

Every talent and its numbers stand in `ways.ts` (`GRAVE`, `SILVER`), and in the book in the camp.

What we learned building them:
- **Somebody else taking the hits is the strongest thing there is.** The army's damage was never the problem. In Your Place (a soldier takes a hit on you) blocked nearly every hit of a careful player, who is hit once in two minutes: 43% became 79% in average hands. It now takes a third of one hit every 12 seconds. The banner stopped the soldiers' time, and with it the giant's: nothing may stop a summon's clock.
- **A blow that carries the strike's blessing is worth far more than its damage.** A thousand caught bolts a night did little harm and still put burn, cold and bleeding on everybody. What a bolt carries now sinks with its damage, and so does its push.
- **Bolts go on, not back and forth.** Between two enemies they looked like a bug. Alone with one they fly past him, come round and hit again.
- A soldier needs room (27) and few attackers at once, or the army is one green heap.

| Won, plain night (28 to 48 runs each) | bare | half | the three ends |
|---|---|---|---|
| Gravecaller, average | 18% | 39% | giant 50%, legion 61%, burial 36% |
| Gravecaller, expert | 79% | 93% | giant 93%, legion 96%, burial 89% |
| Exorcist, average | 19% | 25% | comet 65%, splinters 54%, echo 52% |
| Exorcist, expert | 73% | 75% | comet 93%, splinters 88%, echo 94% |

28 runs swing by nine points either way, so never trim after one measurement. All 30 points are far above a class with six: a whole deep tree is meant for the harder runs.

### What was there before: the Shepherd (pass 72 to 99)
Judgment planted a crook, miracles went there, the lesser dead followed its light. It asked you to look after a place while the fight was elsewhere, it was only as good as the miracles you happened to find, and its own power was nothing you did with your hands. What was worth keeping went into the Gravecaller: enemies that follow somebody else than you.

A fifth, **the Warden**, could be built around the perfect dash. First these four must be good.

## Balance
- An expert wins within 15 points of the same on each path, and no path is needed for any toll.
- Each pair is taken by somebody: in the hands of a bot that knows both, neither side wins more than 10 points more often.
- The hands must stay busy, on the Gravecaller too: a bot that never strikes loses.
- Each of the three ends of a deep class wins about as often as the others, within 25 points in average hands and 10 in an expert's (`GRAVES` and `SILVERS` in `tools/play/builds.ts`, `playtest.ts dead` and `silver`).

## Order of work
| Pass | What | State |
|---|---|---|
| S-1 | The page, ranks and points, saving, and one whole path: the Headsman | done, pass 63 |
| S-2 | The Inquisitor | done, pass 64 |
| S-3 | The Shepherd | done in pass 72, replaced in pass 100 |
| S-4 | Deep trees from top to bottom, the Gravecaller and the Exorcist | done, pass 100 |

Sources: [Dragonflight talent preview](https://www.warcrafttavern.com/wow/news/world-of-warcraft-dragonflight-talent-preview/), [interview with the game director](https://www.laptopmag.com/features/wow-dragonflight-game-director-ion-hazzikostas-discusses-new-talent-trees-and-the-fate-of-covenant-abilities), [talents have come full circle](https://www.engadget.com/2014/04/11/wow-archivist-talents-have-come-full-circle/), [no-brainer talents](https://www.engadget.com/2012-07-10-the-no-brainer-talent-and-cookie-cutter-builds.html), [criticism from 2011](https://pcgamer.com/opinion-why-world-of-warcrafts-new-talent-system-doesnt-go-far-enough), [developer interview](https://mein-mmo.de/en/the-wow-developers-explain-to-us-the-new-talents-in-dragonflight-are-the-greatest-hits-of-the-last-6-years,890701)
