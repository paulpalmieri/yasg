# Ashen Reliquary

A hard, fast survivors-style action game for the browser. Dodge the red. Choose your saints. Silence the bell.

Needs a computer with a keyboard and mouse, or a gamepad. Best with sound on.

| | Mouse and keyboard | Keyboard only |
|---|---|---|
| Move | W A S D | W A S D or arrows |
| Attack | Left click | J |
| Dash | Space | Space |
| Judgement | Right click | K |
| Wrath | Q | L |
| Pause | Esc | Esc |

## Run it

```bash
npm install
npm run dev
```

`npm run build` writes the finished site to `dist`. `npm run check` tests the rules, `npm run bake` redraws the sprites and `npm run sound` rebuilds the sound; the last two need ffmpeg.

## How it is made

All art is drawn by code in `tools/bake`. Music is composed in code in `tools/audio/score.ts`. Sound effects are cut and layered in `tools/audio/foley.ts` from raw recordings made with [ElevenLabs](https://elevenlabs.io).
