# Items: what you bring home and wear

The user's wish of 24 December, in the form that holds: an inventory that can only be changed between runs, nothing drawn on the hero, 1 to 3 items a run, very powerful ones from the Abbot, a simple set of armor, two weapons and a Libram that changes Judgment. "Items must bring meaningful stats and have cool additionnal effects sometimes, like unique affixes."

Read this before touching items. `LOOP.md` says where the work stands.

## What makes itemization great
Found by reading what the makers of Diablo III and IV wrote about their own mistakes, and guides to Death Must Die and Halls of Torment. What is marked (ours) is our own judgment.

1. **Fewer drops, each worth opening.** Diablo III's makers cut the number of drops hard and narrowed the rolls, so that more of what falls is worth wearing. One to three a run is right.
2. **A rare item asks "how good is this?", never "is this good at all?"** Narrow ranges: the worst roll is about two thirds of the best.
3. **The best items change what you do.** The same makers found that critical chance and attack speed made all items feel alike, and moved to effects that open a build.
4. **Main stats and side stats come from separate lists**, so a small bonus never takes the place of the thing the item is for.
5. **The special item must not make the others worthless.** Diablo IV wants plain affixes to stay a real part of your power. Death Must Die lets you wear only one unique at a time.
6. **What you found is yours, also when you fall.** Both survivors-likes do this. It makes a lost run worth something.
7. **You can tell in two seconds whether it is better** (ours). The card shows the difference to what you wear, line by line.
8. **Every slot answers a different question** (ours). If two slots give the same things, one of them is only a bigger number.

## The six slots
Each slot belongs to one thing you do, so the inventory is laid out like the fight.

| Slot | Belongs to | Always gives | Its special effects are about |
|---|---|---|---|
| **Weapon** | Strike | strike damage | how you swing |
| **Libram** | Judgment | Judgment damage | what Judgment is |
| **Helm** | Wrath | Grace gained | how Wrath comes and what it does |
| **Mail** | your body | health | being hit, healing |
| **Boots** | dash | movement speed | what a dash does |
| **Relic** | a rule | its rule, as today | the 14 relics we have |

## Quality
| Quality | Metal | Has | From |
|---|---|---|---|
| Worn | iron | 1 mark | the first two chests |
| Blessed | steel | 2 marks, or 1 mark and a charm (35%) | the first two chests |
| Holy | purple | 2 marks and a charm | rarely the first two, more often on higher tolls. The Abbot's always |
| **Hallowed** (I-4) | ember | 2 marks, and an effect of its own that no other item has | the Abbot, always |

**One Hallowed item at a time.** Choosing which one is the build. Putting on a second one sends the first back to the bag, and its card says so before you do it. It has the numbers of a Holy piece and its own name, never "Cruel ... of the Ox".

- **Marks** are the ones relics have ("Cruel ... of the Ox"): one before the name about you and your blade, one after it about your body and your gods. On a piece they roll 40, 50 or 55% of what they do on a relic, by quality, because you wear five pieces (`span`).
- **Charms** (`CHARMS`, 15) are always about the slot: what a third strike, a Judgment, a Wrath, a blow or a dash does besides.
- Relics keep their rules, qualities and marks as they are.

## What a run brings home
- **One** chest when your first elite falls. **A second** when you reach the Abbot. **A third** when you defeat him: Hallowed for as long as you lack one, Holy at least after that. So you always know what the next minute is worth. Carry off his candle (the Abbot's Tithe, `src/sim/tithe.ts`) and beat him, and the second chest is Holy as well: never a fourth chest.
- A run that ends before its first elite brings nothing, or starting and dying would be the fastest way to items.
- A chest does not stop the fight. It flies to you, and a small mark under the kill count shows it. They open one after another before the end page: that is the moment of the reward. You may put the item on there, because the run is over.
- Drops lean towards slots you have nothing good in.
- The two weapons that change how you fight come early: your first chest holds one of them, and the chest at the Abbot's gate the other. After that chance decides.
- Caskets with relics during a run stay as they are, for that run only. Relics no longer come home by themselves: a relic can be what is in a chest.

## The inventory
- Open the chest at camp between runs. It holds every find, including items that used to wait outside and relics from the old Reliquary.
- Six equipped slots surround the knight. Click an empty slot to filter the chest. Each page holds 24 items. There is no limit on pages. Browse with the wheel or page arrows, filter by slot and sort by recent finds, rarity or type.
- Rest the pointer on an item to read its bonuses, effects and ash value. Only items have tooltips. A warning tells you if you would break a set or take off another Legendary.
- The stats under the knight use your equipped gear, talents and chosen class at the start of the next run. Changing gear updates them immediately.
- Click an item to equip it or take it off. Right-click to sell for ash, then confirm. On a keyboard use arrows to move, Space to swap, B to sell and Esc to cancel. No sound on hover.
- The chest uses hand-drawn miniatures up to 16 pixels across in `src/slice/miniatures.ts`. Add one for each new piece or relic. Keep the larger illustrations for reward cards.

## The first items
Nothing is drawn on the hero, and the hero always carries a greatsword. So the weapons are swords that differ in how they swing and in the light they leave, and they use the swings we have drawn.

**Weapons**
- **Penitent's Greatsword**, what everyone starts with: two cuts and a slam, as today.
- **Evensong**, a light blade: cuts come 40% faster and narrower, and the third is a lunge that carries you 96 through the crowd and cuts each foe on the way once. A dash breaks it off. For those who like to move.
- **The Long Silence**, a heavy blade: hold the button and the slam grows, up to twice as wide. A tap is a plain cut. .9 s to raise it, three quarters of your pace meanwhile, and 35% more damage if you let go in the .2 s it flashes. For those who like to wait.

**Librams**
Each asks one thing of the hands, and what a god or a path adds happens once, where you aimed. Numbers in `BOOK` (`src/sim/librams.ts`).
- **Psalter**, the plain one: Judgment as it always was.
- **Libram of the Pillar**, *keep it on them*: Judgment stays for two seconds and follows your aim, at about the pace of a skeleton in a hurry. A second one moves it and adds its time.
- **Libram of Swords**, *line them up*: five swords fall in a row from you to where you aim, 95 long at least. The one nearest your aim brings the gifts.
- **Libram of Mercy**, *let them come close*: Judgment falls on you, wide, throws foes back to its edge and heals 2 for each, up to 12. What it can give fills again in five seconds, so nothing that calls it more often (Blood Price, the Inquisitor) turns it into a fountain.

**Armor: the First Watch**, helm, mail and boots, plain and good. Two pieces: a perfect dash gives a small ward. All three: while the ward holds, you deal 15% more damage.

**First Hallowed items**
- *Helm*, **Crown of the Drowned Choir** (done in pass 74, `src/sim/choir.ts`): Wrath lasts as long as you feed it with your own hands, and grows thirstier every second. When it ends, all you fed it breaks over them as a wave.
- *Mail*, **Coat of Nails** (done in pass 75, `src/sim/coat.ts`): every third strike that lands drives a nail into it. A blow tears them out, but with twelve in it that blow does nothing to you and they all fly: harder, the harder it was, and twice as hard into whoever dealt it. The plan was "once every 12 seconds", but a clock asks nothing of your hands, and a second kind of thorns was already there as a charm (`c_spite`).
- *Boots*, **The Pilgrim's Last Steps** (done in pass 76, `src/sim/pilgrim.ts`): a dash leaves your likeness where you stood, for six seconds. It strikes when you strike, towards you, and takes a step back to you each time. Whoever stands between the two of you is struck from both sides, by the likeness three times as hard, and loses his balance. That is the whole point: the Blood Mirror and the Second Headsman stand beside you and add a blow, this one is a place, and you have to bring them between.
- *Weapon*, **Vesper and Matins**: every third strike is also thrown, and comes back.
- *Libram*, **The Unwritten Book**: Judgment has no recovery of its own. Each cast costs 6 health.

## Balance
- An empty inventory changes nothing: the numbers in `LOOP.md` are for a hero without items.
- Measured in pass 61 for an average player who wins 25% bare: full Worn 29%, Blessed 48%, Holy 55%, whole Ash Tree about 60%. Each quality must stay a clear step. Kit and tree together are what tolls 3 to 9 are for.
- Each effect gets a bot that knows how to use it before it is judged, and no weapon may win 15 points more than another in the expert's hands. Measured in pass 62, plain weapons and nothing else: expert 83% greatsword, 81% Evensong, 90% The Long Silence. Average 23, 38, 21%.

## Order of work
| Pass | What | State |
|---|---|---|
| I-1 | Slots, affixes, saving, chests in the run, their opening on the end page, the inventory, the armor, and all saved relics moved in | done in pass 61 |
| I-2 | Evensong and The Long Silence | done in pass 62 |
| I-3 | The three Librams | done in pass 73 |
| I-4 | The Hallowed items, one at a time. The Abbot guards one for as long as you lack one, after that something Holy, and one time in three a Hallowed one again | the Crown in pass 74, the Coat of Nails in pass 75, The Pilgrim's Last Steps in pass 76, Vesper and Matins is next |

Sources: [Diablo III, itemization update](https://news.blizzard.com/en-gb/article/10056636/developer-journal-itemization-update), [BlizzCon 2013 panel](https://blizzplanet.substack.com/p/blizzcon-2013-diablo-iii-gameplay-systems-crusader-panel-transcript), [Diablo IV, system design part II](https://news.blizzard.com/en-us/article/23230076/system-design-in-diablo-iv-part-ii), [Death Must Die loot guide](https://gamesfuze.com/guides/death-must-die-complete-loot-guide/), [Halls of Torment item stash](https://www.gamepressure.com/newsroom/item-stash-in-halls-of-torment-explained/z95aba)
