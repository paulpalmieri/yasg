# Specializations: which knight you are

**Names on the screen changed in pass 106** (`LOOP.md`, "Words on the screen"). This file still uses many of the old ones. The ids are the same: look a thing up by its id in `src/sim/data.ts`, `ways.ts` or `arms.ts`.

The user's wish of 24 December: "I think having a talent tree for some passive boosts is great. But I also want a world of warcraft style talent. Where we can choose different specilizations for our character. Reasearch before making it."

Read this before touching specializations. `LOOP.md` says where the work stands. All four are built, and since pass 103 all four have a deep tree.

## What makes them great
Found by reading Blizzard's own explanations of World of Warcraft's talents, a history of how the system changed five times, and its critics. What is marked (ours) is our own judgment.

1. **Never let strength and play compete for the same point.** Whenever a plain bonus stands beside something that changes how you play, people take the bonus. World of Warcraft now keeps two separate pools. We have the first already: the **Ash Tree is for strength**, and specializations are for how you fight. (Bent since: small numbers may stand below something that changes how you play.)
2. **The heart of a path is free.** Its first power is yours the moment you choose it. Points only decide what grows from it.
3. **Either this or that.** Pairs of which you can have only one make two players of the same path different.
4. **Few points, every one felt.** World of Warcraft has about 61. A run here is six minutes, so six is plenty.
5. **Changing your mind is free.** When changing cost gold, everybody copied one build and stayed with it.
6. **No must-haves and no traps.** A node that everyone takes belongs in the free part. A node nobody takes gets redesigned.
7. **It must show in the first ten seconds** (ours). Early on we had three starting oaths and the user removed them, because they "don't really bring anything crazy". A path that only shifts numbers would be the same mistake again.

## How it works here
The user's wish of 26 December: "I want judgment to feel heavy", "the class identity to be around judgment", "tied to the weapon used", "at the start of each run, you choose your class", "you can fill out trees in parrallel".

- **A class is what Judgment is.** Four classes, four Judgments: a giant blade, three nails, the dead that rise, a mirror. The gods, their blessings and the auto powers stay open to all of them.
- **You choose class and sword on one screen, at the gate** (`src/slice/ready.ts`), on every run. What you played last is already chosen, so Enter starts at once. Nothing is chosen in the camp. Saved as `ashen.path` and `ashen.arm`.
- **Playing a class teaches it.** A run earns one merit for every second it lasted, 150 more for reaching the Abbot and 250 more for beating him, all for the class you played. So the trees fill beside each other. Two points after one run, 15 after about ten, all 30 after about 25 (`DEPTHS` in `src/sim/ways.ts`). Everything can be taken back between runs, for nothing.
- **Every tree has the same shape:** seven rows, four columns, 30 points. A talent has one to three ranks. A row opens with every 4 points spent above it (`GATE`). Some talents need the full ranks of one before them (`needs`, the connections on the page: empty until then, and full of the colour of the class after). Three ends, and 30 points never pay for all three.
- **Small numbers are allowed below something that changes how you play.** Every row also holds something new to do.
- **Two elements each** (`kin`). The class strikes with the first one and deals 10% more damage of it (`KIN`), its god is always among your first blessings, and both gods come a little more often. Two or three talents in each tree add damage of an element (`el`). `affinity` in `sim.ts` adds it up. What the class itself strikes with counts too (`CRAFT`), but the gods' own bonuses do not touch it.
- **The trees stand beside each other on one page**, like the old World of Warcraft pages (`src/slice/path.ts`, measures in `pathmap.ts`): small icons, no text until you point at one, wide windows show them all and narrow ones scroll sideways.
- A rank is the same name once more in the save (`got`). `settle` throws out whatever cannot be true, so points in talents that are gone come back by themselves. Merit earned as a Shepherd counts for the Gravecaller (`ONCE`).

## A class and a sword
Three swords, which everyone has from the start (`src/sim/arms.ts`): the **Greatsword** (two cuts and a slam), the **Rapier** (fast cuts and a lunge) and the **Claymore** (hold, then a huge slam). They are no items any more. In the camp a sword stands in a stone, and there you look at the three. Below them is an empty place for runes, which come later.

Each class does something of its own with each sword (`PAIRS`, numbers in `DUET`; the book in the camp prints them from there), and one sword suits it best:

| | Greatsword | Rapier | Claymore |
|---|---|---|---|
| Executioner | Clean Swing: thrown blade hits 25% harder | Keep It Moving: the first two strikes throw it too | **Home Run**: a full slam throws it twice as far, 50% harder |
| Inquisitor | Fourth Hand: the slam leaves a nail | **Speedy Trial**: strikes refill Judgment 50% faster | Hammer and Nail: a full slam on a nail calls the hammer |
| Gravecaller | Wake Up: the slam raises a body | Quick March: soldiers 25% faster | **War Drum**: soldiers hit 50% harder after a full slam |
| Exorcist | **Heavy Throw**: third strike bolts hit 30% harder | Handful of Silver: the lunge throws two more bolts | Shatter Ring: a full slam throws eight bolts all round |

The best match is a hint, not a must. A pair changes what your hands do. A pair that only makes the class stronger is a mistake.

## The four classes
Every talent and its numbers stand in `ways.ts` (`BLADE`, `NAIL` and `LAW`, `GRAVE`, `SILVER`), and in the book in the camp.

### The Executioner: a giant blade (built, pass 103)
Blood and fire. **Heart: The Great Blade.** Judgment drops a giant blade. It kills enemies under 15% health and stays in the ground for 8 seconds. Your third strike sends it flying through everyone in its way, up to three times. The rules are in `src/sim/headsman.ts`, what you see in `src/slice/headsman.ts`, the art in `tools/bake/slice/greatblade.ts`, the checks in `tools/play/executioner.ts`. The id stays `headsman`, for the saves.

- **The Guillotine** (left): one huge blade that falls late and hits twice as hard.
- **Harvest** (middle): every execution drops a smaller blade on the next enemy, which can execute too.
- **Blade Storm** (right): a thrown blade comes back and circles you before it stands again.

What was there before (pass 63 to 102): the Headsman, whose strikes drew chalk lines on enemies and whose third strike cut along them. His Judgment was the plain one, and the lines asked nothing of your hands but the strike you were making anyway.

### The Inquisitor: three nails (pass 64, deep tree in pass 103)
Lightning and fire. **Heart: Three Nails.** You hold three Judgments. Each drives a nail of light into the ground, and the third closes a window of stained glass between them: everyone inside is struck, harder the smaller the window is. Catch three enemies to drop a hammer. The rules are in `src/sim/inquisitor.ts`, what you see in `src/slice/inquisitor.ts`, the art in `tools/bake/slice/court.ts`, the checks in `tools/play/inquisitor.ts`.

- **The Rose Window** (left): windows stay, and strike again when you close another.
- **The Great Hammer** (middle): every window calls it, even on one enemy, and it hits far harder.
- **No Escape** (right): the last nail of a window is the first of the next, so windows follow each other round the field.

What we learned: the triangle asks something new of your hands, so it is the heart. It has to pay to aim: a small window strikes nearly three times as hard as a wide one, a wide one catches more. With keys or a gamepad nobody can point at the ground, so there the three nails go round the nearest enemy (`NAIL.round`).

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

28 runs swing by nine points either way, so never trim after one measurement. A whole tree is meant for the harder runs.

### What was there before: the Shepherd (pass 72 to 99)
Judgment planted a crook, miracles went there, the lesser dead followed its light. It asked you to look after a place while the fight was elsewhere, it was only as good as the miracles you happened to find, and its own power was nothing you did with your hands. What was worth keeping went into the Gravecaller: enemies that follow somebody else than you.

A fifth, **the Warden**, could be built around the perfect dash. First these four must be good.

## Balance
- An expert wins within 15 points of the same on each path, and no path is needed for any toll.
- The best sword of a class wins a little more often with it than the other two, never by more than 15 points.
- The hands must stay busy, on the Gravecaller too: a bot that never strikes loses.
- Each of the three ends of a class wins about as often as the others, within 25 points in average hands and 10 in an expert's (`GRAVES` and `SILVERS` in `tools/play/builds.ts`, `playtest.ts dead` and `silver`).

## Order of work
| Pass | What | State |
|---|---|---|
| S-1 | The page, ranks and points, saving, and one whole path: the Headsman | done, pass 63 |
| S-2 | The Inquisitor | done, pass 64 |
| S-3 | The Shepherd | done in pass 72, replaced in pass 100 |
| S-4 | Deep trees from top to bottom, the Gravecaller and the Exorcist | done, pass 100 |
| S-5 | Class and sword at the gate, the Executioner for the Headsman, deep trees for all, two elements each, twelve pairs | pass 103 |
| S-6 | Runes for the swords | later, the place for them stands in the camp |

Sources: [Dragonflight talent preview](https://www.warcrafttavern.com/wow/news/world-of-warcraft-dragonflight-talent-preview/), [interview with the game director](https://www.laptopmag.com/features/wow-dragonflight-game-director-ion-hazzikostas-discusses-new-talent-trees-and-the-fate-of-covenant-abilities), [talents have come full circle](https://www.engadget.com/2014/04/11/wow-archivist-talents-have-come-full-circle/), [no-brainer talents](https://www.engadget.com/2012-07-10-the-no-brainer-talent-and-cookie-cutter-builds.html), [criticism from 2011](https://pcgamer.com/opinion-why-world-of-warcrafts-new-talent-system-doesnt-go-far-enough), [developer interview](https://mein-mmo.de/en/the-wow-developers-explain-to-us-the-new-talents-in-dragonflight-are-the-greatest-hits-of-the-last-6-years,890701)
