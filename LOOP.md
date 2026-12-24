# Improvement loop: Ashen Reliquary

## The game now
- **One hero**: three-strike combo that ends in a slam, dash (a perfect one slows foes and starts Vigil), Judgement, Wrath. No classes.
- **Five gods**: Saint Cinder (burn), The Judge (lightning), Sister Rime (cold), The Red Martyr (bleed), Old Sexton (spirits). They are families of blessings, not characters. `ember storm pale martyr grave` in the playtests means "a player who favours that god".
- **Miracles fight by themselves** (`src/sim/miracles.ts` rules, `src/slice/miracles.ts` looks, `tools/bake/slice/miracles.ts` art; plan and numbers in `POWERS.md`): the second card is always three of them, at most five at once, three ranks each. All obey the hero's attack speed, size, duration and damage, carry a share of the strike's blessing, and get better by something your hands do.
- 60 blessings (five of them miracles), up to four rolled relics a run, nine tolls (harder runs), one boss: the Hollow Abbot at 5:30 (`ABBOT` and `TURN` in `src/sim/sim.ts`, see below). First power at level 2, about 12 s in. A win takes about six minutes.
- **The night has a shape** (`MARCHES` in `src/sim/data.ts`; `muster`, `orders`, `march` in `src/sim/sim.ts`): eight times a run a formation of ordinary foes marches in, and each kind asks for its own answer. The Noose (a ring that closes), the Tide (ranks of weak skeletons, from both sides the last time), the Flight (wraiths that charge abreast, up to three times), the Rank (archers loosing in a ripple), the Cortege (a procession that guards a flask and passes by unless struck). Loners thin out while one marches, almost stop for five seconds after it, then build up to the next. Killing all of one brings every soul on the ground to you. `S.waves` holds them, the strokes under the clock count them.
- **The Abbot's entrance** (`COME` in `src/sim/sim.ts`): every foe drops at 5:24 and the light sinks. From 5:26.4 the ring of candles lights itself, both ways round, and closes (`S.arena` is set from then on, before `S.boss` exists), while graves and trees inside it sink. A great bell falls in front of the hero (`S.land`), splits after .67 s, and he gets up off his knees while his health bar fills. He cannot be hurt inside the bell.
- **The Abbot's fight has three parts.** Down to 75% and to 55% of his health he fights in phrases (`PHRASES` in `src/sim/sim.ts`): sweep, back-sweep, pause, slam up close; a rush and a spin if you hang back; two rows of graves that raise skeletons; rings; and from the second part a fan of lines whose second volley fills the gaps. Never the same twice running, and each leaves him out of breath, leaning on his bell. Then he hides behind a ward until his bell-bearers are dead. **His balance** has its own gauge under his health: blows count double while he is out of breath and not at all while he is dazed, each daze in a part is 35% harder to earn, and he answers it with a slam around himself. The last toll is over half of his health and is different: the candles flare into a wall of fire that closes in to 165 and burns whoever touches it (`S.rim`, not the constant `ARENA`, is the edge), and he always takes the same turn: three great bells that fall where you stand, sweep, slam, lines, sweep, rings. The third bell rings, wakes up to four skeletons, and leaves him open for 2.4 s. That opening is what the player learns to wait for.
- **The great swing** (`ABBOT.whirl`, `unhook`, `whirl`, `check` and `bound` in `sim.ts`, zone kind `hand`; `flail.ts` for the picture, `chain` and `lash` in `view.ts`; `ringer`, `unrung`, `bigbell` and `link` in the baker). At 33% of his health he walks to the middle, throws his bell to the wall of fire and swings it round the whole ring: one turn at 2 radians a second, it strikes the ground and rings, then 1.1 turns back at 2.4, and it drags him down for 2.6 s. That is your opening. The floor is red (`lead`) where the chain is about to be. Walk ahead of it (at sword's length you turn a little slower than it does), or dash through. His blows are off, so you may strike all the while, but until the bell has fallen once he keeps 15% of his health (third mark on his bar, which turns blue). Ice, sentences and light staggers hold the bell up only as long as they last; a true daze ends the swing. After the first time it takes the place of the second sweep in his turn. He is solid now: nobody stands inside him. The chain topples braziers.
- **Four large places** (`src/sim/places.ts` where each stone stands, `src/slice/places.ts` what burns and glows, `tools/bake/slice/places.ts` the art): a broken nave with coloured glass, an open crypt, a fallen saint, an oak hung with lanterns. One in every 700 paces, the same in every run so they can be learned, and the start lies between all four. Each is made of separate stones you can walk and fight between. What is taller than 30 stops arrows, and grows thin while you or a foe near you is behind it. Foes who press against stone walk round it by the shorter side (`round` in `sim.ts`). A long stone is a line with a radius: always use `away` or `gap` for the distance to a prop, never `Math.hypot`. The Abbot's ring sinks what it touches; only the paving stays. The map behind the menus has none (`wild`).
- **The map answers your blows** (`wreck` in `src/sim/sim.ts`). Clay urns break to anything, a dash included, and hold two or three souls, one in fourteen a flask. Braziers and graves need a heavy blow: the third strike, Judgement, Wrath, or a giant's or the Abbot's fist. A brazier topples the way it was hit and spills three patches of burning coals, which hurt foes only and grow with the night and with Reach. A grave throws its stones. Out of sight for 40 s, fires are lit again and urns stand again; graves stay broken. State lives on the `Prop` (`at`, `a`), the wrecked sprites are `x_*` in `tools/bake/slice/scenery.ts`.
- **The first lesson** (`src/slice/lesson.ts`): every run waits at 0:00 until you touch a control (`S.hold` stops the clock of the night; only the lesson sets it). A new player then learns walk, strike, dash, Judgement and Wrath, one prompt at a time with drawn key caps for mouse, keys or pad, when each is needed. One skeleton waits until it is struck, and foes slow down while the first red mark is under you, for 25 s at most. What is learned is saved as `ashen.known` and never shown again. `dbg.teach()` starts a run as a new player gets it, `dbg.start()` skips it all.
- **Elites** (`ELITE` and `RITE` in `src/sim/data.ts`, `rite()` in `sim.ts`, `regalia`, `gauge`, `vein` and `slain` in `view.ts`): four rise in a night, one of each kind before any comes twice, and it is named, with its rule, once you can see it. *Swift* (bone white, afterimages) strikes three times, then stands dazed. *Burning* (orange, in flames) leaves a trail of red fire and bursts 0.9 s after it dies, with the relic lying inside the circle. *Warded* (steel, three shields circling it) takes a third of every blow until three heavy ones (third strike, Judgement) break the shields, then it is open. *Thirsting* (blood red, threads to its victims) drinks from up to three foes near it, down to their last drop. The foe itself is never redrawn.
- **Your third strike answers one big foe** (`sim.ts`, search `crack` and `exhume`). With Frostbite it breaks the ice of a Frozen foe for 40 and 0.5% of its health. With Gravebite it tears one spirit out of a Cursed foe that survives it. The Judge's lightning strikes a lone foe a second time at 60%.
- **A sword over a head is a sentence you pass** (`Blade`, `pass` and `hanging` in `sim.ts`, `doomed` in `view.ts`). With Final Verdict every critical hit hangs a sword over that foe, up to twelve in all. They wait for ever. Judgement, or Rolling Thunder after it, drops all of them wherever you aimed it, nearest first, 80 each, and a sword breaks the blow its foe is preparing. The Abbot then needs 1.2 s to begin another. If the foe dies or stands behind a ward, its sword glides to the nearest one. A gleam runs down the blades while Judgement is ready, and its slot turns blue.
- **Stand where Judgement falls** (`Stay`, `STAY`, `stayed` in `sim.ts`, `marked` in `view.ts`, `stay` and `aegis` in the baker). With Rolling Thunder the first fall leaves the Judge's scales on the floor for 2.5 s, 30 wide (`last()` and `area()` apply). The next blow that would reach you inside is turned aside, thunder strikes back for 45, and the mark is spent. One mark at a time. The Abbot's wall of fire and ground fire are no blows and go through. The rim burns down like a fuse, and your edge is pale blue while you are covered. It is drawn over the red, because there the red does not count.
- **A crown you wear** (`FLAMES`, `Tongue`, `fling`, `run`, `shatter` in `sim.ts`, `wear` and `strew` in `view.ts`, `runner`, `circlet` and `crownfire` in the baker). With the Crown of Cinders every Burning foe your third strike hits lights a flame on your head, up to seven. Every third strike throws all of them in a fan the way it goes, 30 degrees apart, 40 each and 2 Burn, and they come back. The next blow that takes health bursts it: the flames fly off on all sides, the first at whoever struck, foes within 60 stagger (not the Abbot), and the bare circlet is knocked off your head. Ground fire and the closing wall do not break it. Seven small lights in the strike slot count the flames. The baker stores where the top of the hero's head is in every picture (`frames[i][12]` and `[13]`), so anything can be worn.
- **No press is lost** (`cbuf`, `wbuf` in `sim.ts`). Judgement and Wrath are remembered for .3 s, as strikes and dashes already were. A Judgement that is ready cuts a swing short like a dash does. One paid for with Blood Price waits for the swing instead, and a second press while it falls is a double click, not another order.
- **Six spirits pay for a crossing** (`Ferry`, `launch` and `sail` in `sim.ts`, `boat` and `water` in `view.ts`, the model in `tools/bake/slice/ferry.ts`). With The Ferryman every spirit that rises counts, also when the air is full of them. At six you and the strike's slot are edged in green and water stands round your feet. The third strike then launches a boat the way it goes: 90 to everyone in its lane, once. Small foes are carried off in it, giants and the Abbot stand, arrows break on it. For 5 s after, spirits burn gold and strike twice as fast. The lights along the bottom of the strike's slot count the fare.
- **Rest your blade and the dead stand guard** (`WATCH`, `postAt`, `watch`, `stand` and `spend` in `sim.ts`, `guardian` and `shielded` in `view.ts`, `shade.ts` and `rib` in the baker). With Barrow Guard, .1 s after your last swing the three nearest spirits fly to their places, one behind you and two in front at your sides, and stand up as hooded diggers. Your edge is pale green when all three are there. The next blow is theirs: they cross spades on the side it came from, are carried off, and ribs burst out of the ground all round for the damage on the card. Then the next three step in. Swing, and they are flames again and fight. With fewer than three they never guard. A dodged blow costs none of them, and ground fire and the closing wall go through. Their time does not run while they stand.
- **Blood on the floor is yours** (`Drop`, `spill` and `drink` in `sim.ts`, `pooled` in `view.ts`). With Red Communion every wound that bursts throws blood past the foe. Walking over it does nothing. A dash through it heals 2 and raises seven swords (`SWORDS` damage and 2 Bleed within `swordR`). At most ten pools, eight seconds each. It stands up as a drop so that it reads as something to take: flat red on the floor is where it will hurt. The dash slot turns red when a dash could reach some.
- **The god you follow asks for your blade** (`calls` in `sim.ts`). Hold two blessings of a god, and more than from the god of your strike, and its strike is offered as an exchange, at most every third level. An exchange keeps the level and never lowers the rarity, and the card says what it replaces.
- **A miracle at its last rank ascends beside its partner** (`rise` in `src/sim/data.ts`, `ascend` and the five forms in `src/sim/miracles.ts`, their art in `tools/bake/slice/miracles.ts`). Cinder Moths + Wildfire: Phoenix, a bird of fire that hunts through the crowd, sooner for every Burning death. Halo + Precision: Trinity, three halos with cutting beams between them. Breath of Winter + Stillness: The Long Dark, night inside the ring, arrows drop out of the air, nothing Frozen thaws. Whirling Axes + Open Wounds: Headsman's Round, a second ring that turns against the first and beheads the weak. Grave Hounds + Restless Dead: The Wild Hunt, a pack of nine runs through the crowd. The card names the partner from the start, and the choice that completes a pair shows the final form in ember metal. An expert ends a night with one or two.
- **Multitude** is the ninth virtue: one more axe, moth, halo, hound, bird or gust, three more in the pack.
- **The throng** (`THRONG` and `clutch` in `sim.ts`): from 1:00, clutches of 3 to 8 weak skeletons climb out of the ground together. `want(t)` says how many foes should be near you, so the faster you kill, the sooner the next clutch rises. They have .45 of a skeleton's health and .75 of its blow, give .15 of its experience and wrath, a fifth of its ash and hardly any flasks. From 4:54 everything still in the ground comes up, until the silence. A death always has its pieces: when more than 170 bones lie about, the oldest sink (`tidy` in `gibs.ts`).
- **You can see who stands in the hero's fire** (`blaze.ts` lays the flames, `blazes` in `view.ts` draws them, `bed` in the baker). The ground is black with glowing cracks, darkest in the middle. Flames stand along the edge, tall behind and low in front, pools that touch are one pool, and a flame burns low while it would cover somebody. A burning foe has its flames behind it and only wicks in front. Fire does not make a foe flash white: that is for blows. Bones stop burning within .7 s of landing.
- **A foe's fire is red and has one red rim** however many flames overlap (ground kind 7). The hero's fire is orange and has none.
- **What a foe carries is on its body, and each thing has its own place** (`marked` in `src/gl.ts`, `alight` and `core` in `view.ts`). Frost climbs from the feet, as high as the Chill is close to freezing. The curse seeps down from the head. One cut across the chest for each Bleed. The hero's fire sits on the shoulders and back: one tongue under 4 Burn, then more, a blaze past 10. The fewer things in front of the body the better: a foe about to strike burns low, and in a crowd of burning foes each small one wears less. A new state needs a place nobody has yet. Green at the feet reads as grass.
- **A weapon is where it hurts on the step it hurts.** `src/slice/blow.ts` alone decides which frame of an attack is shown, and `check.ts` asks the drawings where the hammer, blade or arrow is at that moment. A new foe or a new attack goes through it.
- **Heavy things shake the floor** (`quake`, `hop`, `tremble`, `pound` in `view.ts`): a wave runs out from the blow, and bones, souls and light foes jump as it passes. Only looks, never rules. What stone does is grey: gold is the hero's, red is a warning.
- **Your slam is the hottest thing on the floor** (`cleave` in `view.ts`, `cleft` and `spike` in the baker). Its first frame is the picture the game freezes on, so it is composed: arc, hero, white spearhead, black bodies edged with fire. The hero is drawn over the crowd for the whole strike. More than three small foes hit give one total in large figures; giants, elites and the Abbot keep their own.
- **You show through whoever covers you** (`F_MEM` and the end of `F_LIT` in `src/gl.ts`). The third target of the renderer marks every body in front of the hero, one remembered pixel fades the effect in at 40% covered and out at 22%, and the last step paints only the covered part, with a pale edge. Over a foe that is winding up, striking or flashing from a blow only the hood and the edge are shown (`who` in `spr`). It never touches a hero who is in the clear.
- **Words stand under the clock, never in the fight** (`herald` in `view.ts` and `hud.ts`). `say()` puts them there, `due` makes them take turns, and nothing is said of an elite that is dead or not yet seen. The line under a name has the same ends and colour as that elite's health. Under a formation's roll or the Abbot's bar they move down (`by`), and numbers keep clear of them (`apart`). Only the Abbot's own name is large and low, because nothing can be fought then. What is off the screen has a framed sign at the edge with an arrow (`marker`): bronze is yours to take, an elite's skull has the elite's colour.
- **The only large letters in a fight are your slam's total.** Your other blows are in the bolder name face, what burns, bleeds and orbits in the thin one, so your sword speaks loudest. Everything else is shown where it belongs. Dazed: four stars round the head that go out one by one, so what is left of them is what is left of the opening (`dazed`, `star` in `view.ts`). Wrath full: a spark flies from the hero to the seal and lights it (`comet`, `spark` in `hud.ts`). Health lost stands at the right end of the bar, health won at the left (`toll`). A formation that breaks is said by its roll. `pop()` is for small words about something only you did: "Perfect", "Shields broken".
- **What is dead goes dark, what is alive stands out** (`glow`, `dull` and `COLD` in `gibs.ts`, `CATCH` in `view.ts`). Bones land as bright as the blow that threw them and lose their light in three steps within a second, broken clay too. The archer and the wraith catch more light than the others, because they wear dark cloth and stand far off. `piece` must measure darker than `foe` in light parts: about 58 against 93 or more.
- **What a shrine offers stands beside the clock** (`beside` in `view.ts`, `gifts` in `hud.ts`): its sign, name and gift, left and right as the shrines stand on the field, for the first seconds and whenever you are near one. The frame turns pale while you hold its ground.
- **Being hurt never covers the floor** (`wound`, `thorn` in the baker, `thorns` in `view.ts`). No full-screen colour while you can still act. The long shard of the wound points at whoever struck, and the thorns grow on that side of the screen. The dark red edge that stays is for low health only.
- **One number for one thing you did** (`notes.ts`). A blow into three or more foes is one total. Burning, lightning, frost, bleeding and spirits each keep one running count over the crowd, with their sign beside it, and it lifts off when they stop. Giants, elites and the Abbot keep their own number for your blows. Figures are pale and the sign carries the colour, or they vanish on fire. A new source of damage needs a line in `KINDS`, or it counts as a blow.
- **Three sheets** (`tools/bake/main.ts`). `S` holds bodies, which take light, with their normals in `S_n`: 2752 of 4096 rows. `S_fx` holds effects, letters and interface, which take none: **3776 of 4096 rows, nearly full**. Give effects a second sheet before the next large batch of them. `S_sh` holds cast shadows. A frame on `S_fx` has `FLAT` (8192) added to its row, and only the shader and the tools need to know. Anything made with `addFx` goes there by itself.
- **Red is where it will hurt, hot is about to.** Every attack shows on the ground first. A wraith's line is used up by its body: it hurts where the wraith is (`S.rush`), not on the whole line at once, so you can cross behind it. An archer's aim is a broken red line that follows you and turns white and solid when it is set (`AIMED`), and arrows have a hot head and a streak under them. Teal is for souls and the dead, never for danger.
- **New foes are met alone** (`MEET` in `src/sim/sim.ts`): one wraith or archer at a time when the kind first comes, one more every nine seconds.
- **Virtues**: eight plain modifiers that belong to no god (Reach, Might, Zeal, Swiftness, Readiness, Endurance, Vigour, Calling), up to three ranks each. Four times a run (0:34, 1:48, 3:04, 4:18) two shrines rise on either side of you. Stand inside one circle for four seconds in all and you win its virtue; the other crumbles. The first candle wakes skeletons.
- **Everything has a size and a length.** Any new attack must use `S.area()` for its radius and `S.last()` for how long it stays, and must be drawn at that radius. Sweeps and blasts are painted at several sizes, listed in `src/slice/sizes.ts`.
- **HUD rule**: everything stands in the bottom left corner, and the middle of the screen is free. Health is blood in a globe (`src/slice/globe.ts`, art in `tools/bake/slice/globe.ts`), experience is the light in the groove round it, the level is the number on its stud. Round things fill up (blood, souls, blows round Wrath), square things are ready or not, and metal is rarity. The iron is lit from the upper left like the world. An ornament appears only when it says something. What you hold is on the pause screen, not in play.
- **Icons are lit, not coloured in** (`tools/bake/slice/relief.ts` lights, `icons.ts` says the shapes). An icon is a list of bodies with a material: `s` cut, `r` round, `g` glowing, `in` paint or a hole. The painter works out height, lights it from the upper left in five steps, throws its shadow into the niche and lets fire and lightning shine on what is near. So never paint a highlight by hand: change the shape. Every icon is drawn at 24 px (`i_`, without its tile `j_`), blessings and relics also at 32 for their cards (`I_`, `J_`). Print them with `node tools/bake/iconsheet.ts`.
- **Interface = worn metal round dark stone.** Metals are one table (`METAL` in `src/slice/sizes.ts`), used by the baker and the game. Words stand on a slab (`slab` in `frames.ts`, `stone` in `hud.ts`): shadow along the top and left, a worn lip on the far side, cracks only at the edges. Frames are `niche_` (34, wide rim) where a thing stands alone and `slot_` (30, slim) where many stand together. Metal is rarity everywhere, also on the wide cards of small windows.
- **Three hands write everything** (`tools/bake/slice/type.ts`, all drawn here). The reading face (`text`): one pixel thin, for sentences, stats and running totals. The name face (`name`): written with a broad nib and lit like cut metal, for whatever has a name (blessings, relics, gods, formations, the Abbot), buttons, headings, the clock, and each blow of your sword. The display capitals (`big`): titles and your slam's total. Both small faces stand on one line at the same `y`. One row of buttons uses one face. A relic's name is set like a title page: its own name large, what was added small above and below (`titled`). `npm run check` fails if a name does not fit its card, a letter is missing, or two signs look alike.
- **The end** (`src/slice/recap.ts`): the HUD leaves, the light goes out around the fallen (or morning comes), the verdict is carved, then one page: what ended it, five numbers against your best, the night as a line, what you held, what did the work. Giving up shows it too. Bests live in `localStorage` as `ashen.best`, the toll as `ashen.toll`. A new kind of damage or foe needs a name there (`npm run check` fails without one).
- **The Ash Tree** (`src/slice/ashtree.ts`, `TREE` in `src/sim/data.ts`, shape in `src/slice/treemap.ts`): every run leaves ash, also a lost one, and ash lights candles on a tree. Three limbs of four: a basic boost near the ground, two or three ranks each, and at the tip a talent that changes how you fight (Surge, Holy Fury, Mercy). `new Sim(seed, toll, tree)`; `S.lit(id)` is what a candle adds. Saved as `ashen.tree`. An empty tree must change nothing. Candles mean progress everywhere in this game: lit is yours, flickering is next.
- **Every pair of gods has a blessing together** (ten duos, offered once you hold two from each), and the best blessings ask you to do something: stand in your own fire (Wildfire), stay close during Wrath (Immolation), save lightning for the third strike (Conductor), stand where Judgement fell and steer the blows after it (Rolling Thunder), pay health to cast early (Blood Price). A state the player must act on shows twice: an outline on the hero and a colour on the skill it changes.
- **Relics are rolled** (`rollItem` in `src/sim/data.ts`): one of 14 rules, a quality (Worn, Blessed, Holy = iron, steel, gold), and no, one or two marks that also name it ("Cruel Glass Eye of the Ox"). Marks before the name are general and small, most marks after it belong to a god and are large, so they reward a build. A casket's light shows its best relic. `S.relics` is a Map of items, `S.mark(id)` is what all marks add.
- **Items come home** (`ITEMS.md`, rules in `src/sim/data.ts` from `SLOTS` on): six slots, one for each thing you do. A chest for the first elite, one for reaching the Abbot, one from him, always Holy. A chest does not stop the fight (`haul` in `sim.ts`): a mark under the kill count shows it. What is in it is rolled at home, so a night with the same seed plays the same.
- **What you bring home** (`src/slice/spoils.ts`) comes before the end page: you open each chest, see what it is worth against what you wear, and may put it on. **The inventory** (`src/slice/bag.ts`, measures in `bagmap.ts`): six niches, a bag of 24, one card. Only between runs. A full bag burns nothing: finds wait until there is room. Saved as `ashen.bag`. The old `ashen.relics` is read once and left alone.
- **Three weapons, three ways to fight** (`ATK`, `EVEN`, `LONG`, `LUNGE`, `RAISE`, `heave`, `thrust`, `heft` in `sim.ts`; `quell` and `heroPose` in `view.ts`; `tools/bake/slice/arms.ts`). *Evensong*: two quick narrow cuts, and the third strike carries you through the crowd and cuts everyone on the way once. A dash breaks it off. *The Long Silence*: hold to raise it, let go and it falls. A tap is a plain cut. The ring on the floor is exactly where it will land and turns white for .2 s when it is all the way up: let go then for 35% more. It stays up through a dash, a Judgement and a card. Both are third strikes for every blessing. Dusk blue is Evensong's light, bone white The Long Silence's, and the hero always carries the same sword. Anything that reads the combo must use `S.atk(n)`, never `ATK` itself.
- **One branch: `main`.** Every push goes live at yasg-beryl.vercel.app, where the user and their friends play.

## What the user wants next (their notes, in order)

**Newest of all, 24 December, later the same day: items.** Comes right after the pass that was under way (group B of the powers). In their words:
> "I also want to explore something, an item system. Ideally, we have randomized items dropping like armor and weapons changing the gameplay. We can start with a simple set of armor and 2 different weapons to try."
> "I want the character look and gameplay to change based on equiped item pieces, while preserving a good art coherence. I also want gameplay to change. We could even have items like a Libram that changes judgment behavior. I want a chest system, and an inventory system. Items must bring meaningful stats and have cool additionnal effects sometimes, like unique affixes. Before you do this, research what makes itemization great."

Then, an hour later, narrower. **This is what holds:**
> "Actually, for items, let's for now concentrate on invenotry system (can only change / equip while not in game), forget about showing the actual items on the character. I feel like this would be too hard. We want players to come back from a game with 1-3 items, last boss would give very powerful items). If you're not sure you can ask me questions."

- ~~I1. **The plan**~~: [ITEMS.md](ITEMS.md). Read it before touching items.
- ~~I2. **The inventory**~~, chests, armor, and the saved relics moved in. Done in pass 61.
- ~~I3. **Two weapons**~~, Evensong and The Long Silence. Done in pass 62.
- I4. Librams (`ITEMS.md`, "Order of work", I-3), then the Hallowed items from the Abbot (I-4).

**And specializations**, the same day:
> "Also, I want character specialization. I think having a talent tree for some passive boosts is great. But I also want a world of warcraft style talent. Where we can choose different specilizations for our character. Reasearch before making it."

- ~~S1. **Research, then the plan**~~: [SPECS.md](SPECS.md), three paths. A proposal: the user may still change the paths.
- **S2. Next pass: build them**, a finished path at a time. The page where you choose and the Headsman first. They must play really differently: the user took the three old classes out because "They don't really bring anything crazy for now".

**Notes of 24 December. These come before everything below them.** In their words:
> "I want the next iterations to be about adding powers. In these kind of games, the fun things come from combos. Right now we have like basic abilities, but we want like protectiles, auto shoot stuff, summons, axe whirling, auras, etc. Find a way to incorporate this as part of the game. We want crazy effects, crazy combos, with attack speed/area of effect that applies to those skills. Before you actually implement these, research what makes them fun. And make the best possible version of them."
> "I also don't like the UI/HUD at the moment. The icons, art, and placement feel kind of off. I want something a little simpler maybe. Maybe health could be a globe in the bottom left, it's outline would be the xp, a simple digiti to show xp. Icons should either be better, or maybe shaded ?"
> "all the environement is greatly designed and shaded, maybe we want to apply the same principles for our UI and icons ? (standard spells, power choices, talent tree, etc.). I want everything to be perfectly crafted."
> "So we need to add powers to the game to make it more interesting, you can question core gameplay choices if it helps you."
> "I also think we can do something a little better with the main font. Either get a font online or I don't know but it could be improved."
> "when I speak about power (auto firing, axes, auras, etc.) it's a non-exhaustive list, we want a lot of power." "so you invent them yourself."

- P1. ~~**Research and design the powers.**~~ Done after pass 55: [POWERS.md](POWERS.md) says what makes them fun, the rules, 25 miracles with their ascended forms, the combos, and the order of work. Read it before touching powers.
- P2. **Build the miracles**, a finished group at a time (`POWERS.md`, "Order of work"). Balance and film each group. ~~Group A~~ is done in pass 56, ~~group B~~ in pass 60. **Next: group C**, after items and specializations have a plan.
- ~~P3. **A simpler HUD**: a globe of health at the bottom left, experience as its outline, the level as a simple number.~~ Done in pass 57. Waiting on how it feels to the user.
- ~~P4. **Icons, power cards and Ash Tree drawn and shaded like the world**, not flat.~~ Done in pass 58. Waiting on how it looks to the user.
- ~~P5. **A better main font**~~ Done in pass 59: two faces of our own. Waiting on how they look to the user.

The bar: "always have a really high bar". Inspired by Vampire Survivors and Death Must Die, with a super high amount of polish. Art and effects are refined on every pass, not once.
1. ~~**Sword and kill feel.**~~ First version done in pass 12 ("it's really all about the feeling of destroying monster"). Keep refining it.
2. ~~**Calmer HUD.**~~ Done in pass 13. Waiting on how it feels to the user.
3. ~~**Modifiers.**~~ Done in pass 14 (area, damage, attack speed, move speed, recovery, duration, health, experience).
4. ~~**End screen.**~~ Done in pass 15.
5. ~~**Meta progression, early form.**~~ Done in pass 16 (basic boosts and a talent tree).
6. ~~**Randomised items.**~~ Done in pass 17 (rolled relics and the Reliquary).

Their list is done, so passes are now independent improvements, one at a time, in this order unless they say otherwise:
7. **A bigger world to fight in.** Waves with a shape: done in pass 18. A map you can fight with: done in pass 19. Still open: one or two new foes with their own telegraph (new art, so show the user options first).
8. ~~**Blessings that change how you play.**~~ Done in pass 20 (five reworked, five new duos, so every pair of gods has one).
9. ~~**Art and effects, again.**~~ Done in pass 21 (Judgement, the giant's fall, Cleave straight up and down, the slam that hid the hero).
10. **New foes: options shown, waiting for the user's pick** (pass 22). The Gravehound (leaps onto a warned circle, open if you dodge), the Pallbearer (blows from the front ring off his coffin lid, drops it along a lane, then open), the Thurifer (whirls a censer: a ring that is safe up close or far away). They are drafts in `tools/bake/slice/drafts.ts` and not in the game. `DRAFTS=1 node tools/bake/main.ts S` bakes them for filming; bake again without it before committing. Build only what the user picks.
11. ~~**The Abbot's fight.**~~ Done in pass 22 (the last toll and his death).
12. ~~**His entrance.**~~ Done in pass 23 (the ring lights itself round you, and a bell brings him).
13. ~~**Sound of the end.**~~ Done in pass 24 (recorded instruments, the organ and choir are his, the last toll has its own piece).
14. ~~**The Abbot's first two parts.**~~ Done in pass 25 (phrases to learn, a balance gauge, dazes that are earned and answered).
15. ~~**A second look at the first two minutes.**~~ Done in pass 26 (the night waits for your first step, each control is taught once by doing it, new foes are met alone).
16. ~~**Warnings of the wraith and the archer.**~~ Done in pass 27 (the blow travels with the wraith, an archer's aim lies on the ground, each warning has its own voice).
17. ~~**Elites worth noticing.**~~ Done in pass 28 (four kinds, each with its own rule, sign, colour and death).
18. ~~**The giant.**~~ Done in pass 29 (every foe's weapon lands when the blow counts, the floor breaks under his hammer, he falls like something heavy, and his warning is heard).
19. ~~**Your slam.**~~ Done in pass 30 (the floor splits away from you, fire comes up through it, the killed are black shapes in its light, and you are never hidden).
20. ~~**Getting hurt.**~~ Done in pass 31 (the wound is on the hero and points back at the blow, thorns close in from that side, and nothing covers the floor).
21. ~~**Numbers in a crowd.**~~ Done in pass 32 (one number per blow, one running count per element, never on the hero, a warning or each other).
22. ~~**Room for more art.**~~ Done in pass 33 (effects, letters and interface have a sheet of their own: 2432 rows free for bodies, 1792 for effects).
23. ~~**Warnings you can hear.**~~ Done in pass 34 (distance no longer muffles a foe on the screen, and the Abbot's chain is heard over his music).
24. ~~**Finding yourself in a crowd.**~~ Done in pass 35 (you show through whoever covers you, and a foe about to strike stays on top).
25. ~~**Banners out of the fight.**~~ Done in pass 36 (words stand under the clock, an elite is named when you see it, and a marker shows where it is until then).
26. ~~**Big words in the fight.**~~ Done in pass 37 (each is shown on the thing it is about, and only your slam's total is large).
27. ~~**The dazed should look dazed.**~~ Done in pass 38 (every foe reels, sags and sways until it comes to).
28. ~~**Every blow should move the body it lands on.**~~ Done in pass 39 (bodies bend with the swing, and one caught walking is thrown back).
29. ~~**The hero should feel a blow too.**~~ Done in pass 40 (the hero recoils away from the striker, and any action cuts it short).
30. ~~**Menus should name the buttons you are holding.**~~ Done in pass 41 (keys, or the buttons of an Xbox, PlayStation or Nintendo gamepad, and every menu can be used with one).
31. ~~**Saint Cinder ends the Abbot too soon.**~~ Done in pass 42 (43 s, was 38 to 40. The Crown of Cinders stops at 15 Burn, and its fire now jumps from the dead to the living).
32. ~~**What is on a foe should show on its body.**~~ Done in pass 43 (fire, cuts, frost and the green of the grave, each in its own place, and how much of it).
33. ~~**Two gods' Abbot fights hang on luck.**~~ Done in pass 44 (your third strike now answers one big foe, and the god you follow asks for your blade).
34. ~~**Red Communion is worth nothing.**~~ Done in pass 45 (burst wounds leave blood, and a dash through it raises seven swords).
35. ~~**The Judge's legendary, and the Judge.**~~ Done in pass 46 for the legendary (critical hits hang swords, Judgement drops them). The Judge himself did not move: 70%, still the lowest.
36. ~~**The Ferryman asks nothing either.**~~ Done in pass 47 (six spirits hail his boat, and your third strike launches it). He was never weak: the measuring tool was wrong.
37. ~~**The Judge dies in the Abbot's last part.**~~ Done in pass 48 (Rolling Thunder marks the ground, and one blow is turned aside there): 71% to 83% on the same 480 seeds.
38. ~~**The Crown of Cinders is the plainest legendary left.**~~ Done in pass 49 (you wear it, light it with third strikes and throw it).
39. ~~**The Abbot is a little too easy for a strong hero.**~~ Done in pass 50 (he swings his bell round the whole ring, and cannot fall before it does): expert 82% to 77%.
40. ~~**Old Sexton wins least.**~~ Done in pass 51 (rest your blade and three spirits take the next blow, and less hangs on finding Bone Choir): 72% to 79% on 840 seeds.
41. ~~**One whole night on film with a critical eye.**~~ Done in pass 52. The five weakest things: bones brighter than living archers, shrine words lying over the fight, a "0" over the Abbot, an end page that hid who hurt you (these four are fixed), and the map (next).
42. ~~**The map has no places.**~~ Done in pass 53: a nave, a crypt, a fallen saint and a lantern oak.
43. ~~**Saint Cinder's fire hides who stands in it.**~~ Done in pass 54 (black, cracked, glowing ground with the flames along its edge, and flames that bow to whoever they would cover).
44. ~~**The second half of the night is emptier than the first.**~~ Done in pass 55 (the throng: clutches of weak skeletons, more of them as the night goes on, and a last surge before the silence).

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
| Damage from active play (attack, cast, dash, wrath, lightning, wounds, blade-commanded spirits) | over 40% with miracles in the build (55% before them), and the sword is the largest single source |
| Best patron win rate minus worst (expert) | under 25 points |
| Levels per full run | 15-20 |
| Expert boss fight length | 40-75 s |
| Expert hands, random picks | at least 25 points below expert |
| Best weapon minus worst (expert, `playtest.ts 48 arms`) | under 15 points |
| Average with the whole Ash Tree | 45-60% (up to 65% with a Holy relic too), and tolls 3 to 9 still bite |

## Lessons
- Bots run on an even clock and browsers do not. Anything that depends on exact numbers needs an uneven-clock check (the Abbot once jammed at 66% health for good).
- A bot only shows what it knows how to use. Before calling a blessing weak, check that the bot plays the way the blessing asks.
- **Ask what the other side of a comparison really holds.** Until pass 47 the runs "without" a legendary were given what it needs, so they were soon offered the legendary itself, and every legendary measured near nothing. A test that breaks something on purpose needs an unbroken copy beside it for the same reason: once every copy failed on a missing file and looked "caught".
- With 48 runs a win rate is only good to about 7 points. Retest outliers with 100 or more, on new seeds, before acting.
- When numbers stop mattering, look for a rule. Test one change at a time in throwaway copies.
- A stronger set of blessings makes the whole game easier. Rebalance the Abbot at the end of the pass, not blessing by blessing.
- Never judge frame rate from the hidden browser pane or from `shot.ts`. Time the GPU.
- `x % n` is negative west and north of the start. Use `Math.abs` when a position picks a frame. Bots play near the start, so run `tools/play/soak.ts` after touching `view.ts`.
- Changing the rules shifts every seed, and the new runs find old bugs. Read a failing check before blaming the new code.
- Experts only die to blows, not to long fights: to make the end harder raise late damage, not health.
- No sheet may be more than 4096 pixels tall, or some computers cannot load it. The baker stops if one is, and `check.ts` fails if a sheet and the atlas were not baked together.
- A new rule for the Abbot can starve a god: Old Sexton lives on kills, and fell to 51% when the last part had no skeletons. Test all five gods after touching the boss.
- When a god wins least, sort his runs by what they held. Old Sexton won 82% with Bone Choir and 54% without: the god was not weak, one card was too much of him.
- Watch where the hero stands, not only what hits him. Until pass 50 the expert spent a third of the Abbot's fight standing inside him, and no picture had shown it.
- A bot that is frozen for ever counts as a lost run. Print how many runs never ended before you believe a low win rate (Rime's "63%" in pass 50 was a third of the runs going round in circles).
- Film with the clock running past the easy numbers. A table that ended at 99 seconds worked in every check and crashed the game 100 s after the first urn broke. Only the film of a late minute showed it.
- **A power that hits everyone near you is measured by how often, not how hard.** Halving the damage of the cold ring moved nothing: its burst was the culprit. Print blows per second and damage per blow for each source before turning a number.
- A blow lands .12 s after the press. Anything the player should strike in flight has to wait for the blade.
- New checks that pass at once prove nothing. Break the rule on purpose in a copy and see them complain.
- Two effects with one name: the second silently replaced the first, and shrine candles went live with a giant flame (pass 22). The baker now refuses that, and `tools/play/same.ts` lists every sprite that changed.
- A number that lives in two places will drift: the title music was written at 63 beats a minute and looped at 58, so it stumbled once a minute from pass 10 to 23. `tools/play/music.ts` now compares every file with its loop.
- Look at the overtones of a recording before building chords on it. Four of ours had a fifth partial as loud as the note, which is a major third over every minor chord.
- A state that should protect a foe must stop the meter that causes it. The Abbot's balance kept dropping while he was dazed, so half of the next daze was already earned (passes 4 to 24).
- Bots never hesitate, so they cannot show what a new player goes through. A person who had not found the keys was dead at 0:23 with hints scrolling by on a timer.
- **Try every button in the middle of every other action.** For 47 passes a press of Judgement while the attack was held did nothing 95% of the time, and no bot could complain: bots ask again on the next step, people press once.
- A new freedom changes what a bot spends. When paid Judgements became easier to call, the bot paid three times as often and the Martyr fell from 90% to 69%. The rule was fine, the bot needed restraint. Look at how often a thing is used before blaming its strength.
- Sound is measured, never heard. Offline renders miss screens they do not visit.

## Next, smaller things
- The run's layers for a hard fight and for near death (`r2`, `r3`, `r4`) still use modelled drums, strings and brass. The user liked the part after the drums pick up, so ask before rebuilding them.
- Quiet to loud range is 7 dB against a target of 10. Get it back from effects, not by lowering the base music.
- Warnings are measured by `node tools/play/warnings.ts` over six nights and three parts of the night (`abbot why` for one part, with what covered each miss). One night has too few of each foe to judge by. Sounds the view starts itself (a giant's steps, bodies landing) are not in those recordings.
- Toll 9 without a tree is close to impossible for the expert bot (0 of 60 in pass 18, 12 of 100 in pass 19).
- Bots never aim a brazier on purpose: they topple about 15 a run by accident and coals do 1% of their damage. The best single one killed 16. If the user finds coals too strong, cut `pop` first.
- Four virtues, up to four relics and 15 levels is a lot of rewards in six minutes. Watch whether shrines feel like a choice or a chore.
- Blood Price measures at zero because the bot is careful with its health. A bolder player may get much more from it, so ask the user.
- Boss fights in expert hands after pass 50: Cinder 45 s, Martyr 49, Sexton 51, Judge 52, Rime 52. Nine in ten last over 37 s.
- Random picks win 44% against the expert's 77 to 80% after pass 50, in fights of 71 s.
- Waiting on the user: mood, and how the new music and cards feel.

## Log

**Pass 62: Evensong and The Long Silence**
- Two weapons that change how you fight, with their own poses, arcs, scars on the floor, icons and sounds (from recordings we had). Your first chest holds one, the Abbot's gate the other. The cards say how each one works, and The Long Silence is taught once, in the first run with it.
- Rounds of art: Evensong's crescents were lost against the night in plain blue, so they went from violet to a white edge. The crater of The Long Silence was spider legs, then a web, then a turtle's shell. Now it is slabs that broke and tilted, and it cools into the paving. Its slam first came out in Saint Cinder's orange when you faced straight up or down.
- Wins of 48 fresh nights each, greatsword / Evensong / The Long Silence: expert 83, 81, 90%. Average 23, 38, 21%. Novice 0, 2, 0%. Evensong forgives more, because the third strike takes you out of the crowd. The Long Silence asks for the most: a novice is hit nearly twice as often with it.
- At first the expert won 20 points less with Evensong. 60% of the wounds it took from the Abbot came during the lunge: the bot looked at where it ends and not at what it passes through. Looking along the whole way made it level, and no number of the weapon had to change.
- Found on the way: picking a card let go of the button, so the raised blade fell by itself at every level. The ring on the floor lay 6 short of where the blow landed.
- The greatsword plays exactly as before, step by step, over 14 whole nights. New checks in `items.ts` for both weapons, nine breaks on purpose, all caught. `soak.ts` plays all three, `warnings.ts` takes a weapon.

**Pass 61: The inventory**
- Six slots, eight pieces (one set, the First Watch), three qualities, 15 charms and the marks relics already had. Up to three chests a night, opened one by one before the end page, and an inventory in place of the Reliquary. Saved relics moved in.
- Rounds of art: the first greatsword read as a dagger and the boot was a brown lump, so both were redrawn. The first bag looked like a spreadsheet: now it is an oak wardrobe with niches above and sunken places below, and an empty niche shows in outline what belongs there. The chest has nine frames, its light is the colour of the quality, and a Worn thing brings none.
- Numbers were too strong at first (average player in full Holy 70%). Ranges came down twice. Average player: Worn 29% of 170, Blessed 48% of 170, Holy 55% of 96. Whole tree and full Holy: average at toll 3 64% of 96, expert at toll 5 93% and at toll 9 71% of 96. Tolls above 5 are now for people with a full kit.
- Bugs found on the way: Phoenix and The Wild Hunt did not count for their god's bonuses. On the pause page long relic texts ran into your numbers, and in low windows its icons ran behind the card. With one chest in a low window the text would have run over the buttons, which the first measurement missed because it only looked at three. Now measured over 24,300 window shapes.
- First version burned the weakest thing when the bag was full. Changed: nothing burns by itself.
- New check `tools/play/items.ts`: rolls, saves, chests, every charm, the set, and 3,000 random moves in the bag without losing a thing. Eleven breaks on purpose, ten caught, the eleventh changed nothing.

**Pass 60: The five final forms**
- Phoenix, Trinity, The Long Dark, Headsman's Round and The Wild Hunt are in, and Multitude with them. An ascension is announced under the clock, with wings and a seal of light in the god's colour, and the new form shows itself at once.
- Rounds of art: the first phoenix was a white blob and the second got lost over its own fires, so it became gold with a white edge, a dark outline and dark red feathers behind it. The first pack was a heap of white teeth: now it is bone and grave green, only its antlered leader shows teeth, and the hounds run further apart. Frozen arrows kept their danger lines: gone.
- Cards: long foot lines ran over the frame, so they were cut to "Ascends with Open Wounds", "Ascends Grave Hounds" and "Whirling Axes ascend".
- First numbers were too strong (average 45%, expert 84%). Trinity did half again as much as any other form and was brought down, The Long Dark did less than before it ascended and now bites the Frozen harder. Foes gain health and strength faster (`swell`, `KEEN`), the Abbot has 142,000 health. Average 25% of 150, expert 78% of 110, random picks 50% of 100, fight 56 s. By god 77 to 92% for an expert who follows one.
- Once three miracles are held, a rank for one of them is offered less often, so a night brings about seven ranks.
- New checks for each form, each broken on purpose once. Multitude's extra hounds in the pack slipped through the first time and have their own check now.

**Pass 59: Our own lettering**
- Every word in the game is redrawn. Names, buttons, headings and the clock are written with a broad nib, thick down and thin up, and lit like cut metal. Sentences have a thin, open face of their own, with real commas, points and percent signs.
- Four openly licensed fonts were tried first, three of them in the real cards. Jersey 10 and Pixelify Sans looked modern and took five or six lines where a card has four. Jacquard 12 was too wide for names, and Jacquarda Bastarda 9 was too hard to read to get that far. None is in the game.
- Your own blows are now written in the bold face and the totals of fire, blood and spirits in the thin one.
- Rounds: the round d of old hands is handsome in a name and slowed reading in a sentence, so only names keep it. The comma looked like a dash. One button of the end page fell back to the thin face beside three bold ones. The rows under Play stood too close.
- A new check found that relics with two marks took three lines of bold letters: their names are now set like a title page. It also measures the whole card of every relic with every pair of marks.
- Gods, hero, foes, icons and world are the same pixel for pixel, and no rule changed.

**Pass 58: Icons, cards and Ash Tree lit like the world**
- All 98 icons are drawn again as solid things: a small painter gives each part a material and a height, lights it from the upper left, and throws its shadow into the niche behind it. Fire, lightning and holy light shine on what stands near them.
- Cards: the picture is a third larger (32 px) in a deep setting, the words stand on a slab of cut stone with worn edges and cracks, and the stone of a legendary glows from its frame. The metals are darker and worn, like the iron of the globe.
- The Ash Tree has niches with real depth: gold when lit, iron when you can reach it, dead iron when you cannot. Candles have wax with a lit and a dark side. The pause page, the end page, the Reliquary, panels and buttons use the same stone and metal.
- Rounds: the first blades were blunt, lightning washed whole tiles grey, the coin's skull and the helmet did not read, the first slab was too smooth to be stone, and the shadow of the setting had odd corners.
- Fixed on the way: in a window both narrow and low (800x600) the pause page, the Ash Tree and the Reliquary did not fit, so you could not read what you were buying. They are now shown smaller there. A check tries 4,048 window sizes, and it found square windows on sharp screens, which had the same fault. Wide cards were all gold whatever their rarity.
- Gods, hero, foes and world are the same pixel for pixel, and no rule changed.

**Pass 57: The globe of blood**
- The ledge at the bottom centre is gone. Health is blood in a glass globe at the bottom left, experience is the light in the groove round it, the level is a plain number on the stud. Sword, dash, Judgement and Wrath stand beside it in the same worn iron. The exact health is on the pause screen.
- The blood is a liquid: it tips when you dash and makes waves when you are hit, the same at 30, 60 and 144 pictures a second. What you just lost stays pale for a moment and drains. Below 30% the glass lights up with each heartbeat, faster the closer you are to death. A ward lies green on top.
- Two rounds of art: loose claws became one casting, the soul light was too thin, layers under a surface looked muddled, the yellow of lost health looked like another liquid, and the lower rays of Wrath were cut by the edge of the screen.
- The Abbot's bar is shaded as a round tube.
- The icons still look flat inside their new frames. That is P4.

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
