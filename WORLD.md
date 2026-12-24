# The world: foes, places and the map

What the user asked for (24 December): "While you develop systems, make sure game stays readable. … You can also add enemy types, minimap, things to do around the map to keep it interesting. If you must find inspiration, look at other popular games in the genre and take the best of what they have to offer."

## What the best of the genre do

| Game | What it does | What we take |
|---|---|---|
| Death Must Die | Dozens of meetings on the map, all the same yellow dot on the minimap. The ones worth talking about have **two answers that both cost something**: 50 life for two levels now, or leave it and gain 20 life for good. The ones that only give are forgotten | Every place asks a question with two good answers. No free gifts, no stat you never notice |
| Megabonk | A circle to stand in until it fills, a shrine that calls a marked band of foes for a chest, a shrine that makes the last boss harder for a second chest | A fight you start yourself. A bargain now that you pay for at the Abbot |
| Deep Rock Galactic: Survivor | Objectives keep their distance from each other and from the start. Nothing rises on top of one. Maps are small. The run home with the horde behind you is the best part | The same placing rules. One short arc with a way out, not a chore that stops the fight |
| Halls of Torment | A trail of blood on the ground leads to the next altar | The ground itself says where to go, not only the map |
| Melee games (Bart Vossen's article on Aztez and others) | Four jobs for a foe: fun to cut down, better with the right tool, closed until you use it, a test of skill. Never two attacks of the same shape at once. Nothing strikes from off the screen | The table below |

Megabonk's and Death Must Die's rewards are mostly small numbers. Ours must be things you see: a blessing, a relic, an item to bring home.

## Foes

Each foe asks one question. If two ask the same, one of them goes.

| Foe | Job | The question | The answer |
|---|---|---|---|
| Skeleton | fun to cut down | how many at once? | swing |
| Wraith | makes you move | which way is its line? | step aside, or dash through |
| Archer | makes open ground unsafe | who do I reach first? | close in, cut the arrows |
| Priest | makes standing still unsafe | can I stay here? | keep moving, kill him first |
| Giant | a test of skill | can I stay greedy? | hit, leave, hit; break his balance by hand |
| **Pallbearer** (pass 66) | closed until you use the right tool | where is his back? | go round him, or bait the lid down |
| **Thurifer** (pass 66) | turns the safe place inside out | in or out? | step right up to him |

- **The Pallbearer** walks behind a coffin lid. Blows from the front ring off it. He turns slowly, so you can get round him. When he heaves the lid up he is open, and when it has come down along its lane he is open for longer and takes more. Judgement falls from above and fire eats round the edges, so neither cares about the lid.
- **The Thurifer** whirls a burning censer on a long chain. The ring it burns in is wide, and the middle is safe. Everything in the game has taught you to back off; here you go in. He starts while he is still far off and walks at you with it for two seconds, so you cannot wait him out. The ring burns you once. A heavy blow while he whirls stops him.
- **The Gravehound is dropped.** It looks like the Grave Hounds that fight for you, and in a crowd nobody could tell whose it is.
- Later, each only if it still asks something new: **the Gravedigger** (raises what you have killed, so where you kill matters), **the Weeper** (foes near her cannot die until she does).
- **The great foes** (`GREAT`: giant, Pallbearer, Thurifer) used to die without one attack: they came too slowly, and every wind-up was broken by the first axe or splinter that flew past. So: powers that fight by themselves (`ALONE`) hurt them but never break their balance, only your own blows do; and they walk fast while they are far (`STRIDE`), slow once they are near. A new large foe belongs in `GREAT`.
- Rules for all: met alone the first time, with one line that says the answer. Never more than two of the new kinds at once. Every warning is heard as well as seen (`warnings.ts`). A new foe may not look like anything of yours.
- Tolls 5 to 9 are too easy for whoever owns everything (LOOP.md). New rules for them use these foes, not bigger numbers.

## Things to do (W4)

What there is now: pairs of shrines that you hold, large places with a glow, urns, braziers to topple, a cortege that guards a flask. All of it comes to you. Nothing makes you cross the map.

Four new ones, two in a night, never the same twice, at least 420 steps from the start and from each other, never within a minute of the Abbot:

1. ~~**The Sealed Vault.**~~ Built in pass 67. Two heavy blows wake it. Three ranks of bound dead climb out, the last with a big one. Kill all of them in 24 seconds and it opens: a casket with nothing Worn in it. Too slow and it sinks. *Risk: you choose when, so it is on top of whatever is already here.*
2. ~~**The Blood Font.**~~ Built in pass 67. Stand at it for 2.4 seconds: a quarter of your health, as it is now, for a blessing that is Rare or better. Or break it with two heavy blows and it spills: you heal for a third, and get back what it took. *Two answers that both cost something.*
3. **The Abbot's Tithe.** Take his candle and he fights with one more trick, and brings one more chest. Leave it and nothing happens. *The bargain you pay for later, and what you bring home is worth it.*
4. **The Lost Soul.** A pale child of light who is afraid of the dark. Walk beside her to the gate she points at. Foes turn on her. Bring her home and every spirit and soul on the map comes to you. *A short arc with a way out.*

Each stands on the ground as a real place, built and lit like the rest of the world. Each has one line of text when you come near and one key. Never a menu.

## The map in the corner (W3, built in pass 67)

- Built together with the first two places, not before: a map with nothing on it is only noise.
- A round of dark slate in the top right corner, about 56 art pixels wide, in the same iron as the globe. No ornament that does nothing.
- It shows five things and no others: you (an arrow), places not yet used, shrines that stand and caskets, elites, and the large places, dim. **Never the crowd**: you see that on the ground already.
- What is out of range sits on the rim, so it is also a compass. What is used up is gone from it.
- The ground says it too: a place far away sends a thin light up that you can see at the edge of the screen.

## Order
1. Pass 66: the Pallbearer and the Thurifer.
2. Pass 67: the Sealed Vault and the Blood Font, with the map in the corner.
3. **Mini bosses** (the user's wish of 24 December, LOOP.md, B1): research, a plan here, then the first one.
4. Tolls 5 to 9, using the new foes and the mini bosses.
5. Then the Tithe and the Lost Soul, and the third path.
