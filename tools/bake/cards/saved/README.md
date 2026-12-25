# Saved card styles

Four styles were drawn for the cards you choose a power from. Three are in the game, mixed by the kind of power (`src/slice/deck.ts`, `tools/bake/cards/`). The user asked to keep whatever is not used.

| File | What it is | Used |
|---|---|---|
| `cloth.webp` | One long sword across the screen, three strips of his cloak hanging from it | In part: every Attack and Dash card has its own short sword |
| `window.webp` | A church window with three lights, the glass left in it shows the rarity | In part: Judgment, Wrath, Legendary and Duo each stand in one light |
| `slabs.webp` | Three grave slabs with candles at the foot of the one you point at | In part: Auto powers and Passives, without the candles |
| `plates.webp`, `plates.ts.txt` | Engraved steel plates, one above the other | **No.** The user wants the cards side by side. Good for a list, such as the pause page or the rewards |
| `rarities.webp` | All four rarities in each style | For comparison |

`plates.ts.txt` is the painter of the plates. It uses the same materials as `../aged.ts` (`RAMP`, `METALS`, `Aged`), from before the cards could be painted at several sizes, so its measures are in pixels of a 1440x860 screen.
