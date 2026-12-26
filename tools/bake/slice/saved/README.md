# Saved: the colossus

The first great sword of the camp, 250 units tall: chains from the guard to the ground, signs glowing in the channel, slabs thrown up at its foot, red cloth in the wind. The user, on 26 December: "The giant sword is way too big, and it doesn't fit aesthetically in the game. … However, keep this sprite somewhere, it may be useful for some mechanic later on."

Nothing in the game uses it. The camp has the sword in the stone now (`../monolith.ts`, `src/slice/monolith.ts`).

| File | What it is |
|---|---|
| `colossus.webp` | All of it together, to look at |
| `colossus_sword.webp`, `colossus_sword_normals.webp` | The sword alone, and which way its surfaces face, for the lights |
| `colossus_back.webp`, `colossus_front.webp` | The slabs behind it and before it |
| `colossus_chains.webp`, `colossus_runes.webp`, `colossus_eye.webp` | Chains, signs and the eye in the guard. Signs and eye are white: the game gave them a colour |
| `colossus_cloth.webp` | The red cloth, ten pictures side by side |
| `colossus_ground.webp`, `colossus_cracks.webp` | The broken paving, and the light in its cracks |
| `colossus.ts.txt` | The painter. Copied back beside `../monolith.ts` it works as it is (`monolith`, `runes`, `eye`, `rag`, `planted`, `plinth`, `cracks`) |
| `colossus-view.ts.txt` | How it moved: light climbs the signs and flares in the eye, sparks from the cracks, dust off the guard |
