# Specializations: which knight you are

The user's wish of 24 December: "I think having a talent tree for some passive boosts is great. But I also want a world of warcraft style talent. Where we can choose different specilizations for our character. Reasearch before making it."

Read this before touching specializations. `LOOP.md` says where the work stands. All three paths are built.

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
- Each path has a heart, which is free, and ten gifts in four columns. Three pairs are either this or that, so seven can be lit at most, and there are six points: you always leave something out. A column opens when anything in the one before it is lit. Points move freely between runs.
- The page is a stone block: blood runs from the heart along channels to everything you have lit, light on the Inquisitor's. A path you do not walk is cold and dry. Two tabs above it (Q) turn from one path to the other, and looking changes nothing: a run takes the gifts of the path you walk.
- The gods, their blessings and the miracles stay open to every path. A path changes what your own hands do, so every blessing plays differently on each.
- Without a path the game is as it was, step by step. The page opens after the first run that brings ash or an item home, like the Ash Tree.

## Three paths to begin with
Each takes one thing you do and makes it the centre.

### The Headsman: the sword (built, pass 63)
**Heart: The Chalk Line.** Cut three or more marked foes at once for 12 extra damage each. Strikes draw a line on every foe in front of you, far beyond the blade, up to three each. The third strike cuts along every line near you, from the nearest outward, and whoever is left under a tenth of their health loses the head. The rules are in `src/sim/headsman.ts`, what you see in `src/slice/headsman.ts`, the art in `tools/bake/slice/chalk.ts`.

| Column | Gift | What it does |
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

| Column | Gift | What it does |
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

### The Shepherd: the miracles (built, pass 72)
**Heart: The Crook.** Dash through the crook to send a stampede 156 units ahead for 24 damage. Letting it expire sends no stampede. Your first card is a miracle. Judgment plants your crook where you aim: your miracles go there and fight 50% harder, and for six seconds the lesser dead follow its light. Whoever is close to you still comes for you. Giants, elites, formations and the Abbot never follow it. A dash through the crook takes your miracles home. It comes home by itself when the lantern burns out, when nobody is near it, or when you leave it far behind. The rules are in `src/sim/shepherd.ts`, what you see in `src/slice/shepherd.ts`, the art in `tools/bake/slice/fold.ts`.

| Column | Gift | What it does |
|---|---|---|
| 1 | Homecoming | take the crook up, and all your miracles act at once |
| 1 | Whistle | the third strike makes them a third faster for two seconds |
| 2, either | The Fold | stakes rise round the crook, and nobody inside gets out for three seconds |
| 2, or | Night Watch | in the light of the crook, you and they are a quarter faster |
| 3 | The Drove | on their way there and back they trample everyone between |
| 3 | Vespers | while Wrath lasts they are twice as fast |
| 3, either | Shelter | while they are at your side, blows hurt a quarter less |
| 3, or | Shearing | every seventy blows of theirs heal you |
| 4, either | The Cord | a cord of light from you to the crook cuts everyone it touches |
| 4, or | The Tally | every fifth blow cuts a notch in the crook; take it up or plant it anew, and all of them strike at once |

What we learned: the first plan was a sixth miracle and a sword that points at targets. Both only add. A place you choose, that the dead walk to and that you have to come back for, asks something of every minute. It only worked once the dead followed the light: before that they followed you, and the crook stood alone. Whoever walks this path for the first time is told twice: "Plant your crook among them", "Dash through your crook".

A fourth, **the Warden**, could be built around the perfect dash. First these three must be good.

## Balance
- An expert wins within 15 points of the same on each path, and no path is needed for any toll.
- Each pair is taken by somebody: in the hands of a bot that knows both, neither side wins more than 10 points more often.
- The hands must stay busy, on the Shepherd too: a bot that never strikes loses.

## Order of work
| Pass | What | State |
|---|---|---|
| S-1 | The page, ranks and points, saving, and one whole path: the Headsman | done, pass 63 |
| S-2 | The Inquisitor | done, pass 64 |
| S-3 | The Shepherd | done, pass 72 |

Sources: [Dragonflight talent preview](https://www.warcrafttavern.com/wow/news/world-of-warcraft-dragonflight-talent-preview/), [interview with the game director](https://www.laptopmag.com/features/wow-dragonflight-game-director-ion-hazzikostas-discusses-new-talent-trees-and-the-fate-of-covenant-abilities), [talents have come full circle](https://www.engadget.com/2014/04/11/wow-archivist-talents-have-come-full-circle/), [no-brainer talents](https://www.engadget.com/2012-07-10-the-no-brainer-talent-and-cookie-cutter-builds.html), [criticism from 2011](https://pcgamer.com/opinion-why-world-of-warcrafts-new-talent-system-doesnt-go-far-enough), [developer interview](https://mein-mmo.de/en/the-wow-developers-explain-to-us-the-new-talents-in-dragonflight-are-the-greatest-hits-of-the-last-6-years,890701)
