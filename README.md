# Judgment

A hard, fast survivors-style action game for the browser. Dodge enemy attacks, choose your powers and beat the Abbot.

Needs a computer with a keyboard and mouse, or a gamepad. Best with sound on.

| | Mouse and keyboard | Keyboard only |
|---|---|---|
| Run | W A S D | W A S D or arrows |
| Attack | Left click | J |
| Dash | Space | Space |
| Judgment | Right click | K |
| Wrath | Q | L |
| Zoom out / in during a run | Scroll down / up | − / + |
| Reset camera | 0 | 0 |
| Pause | Esc | Esc |

First Play opens at the ruined church. Fight south, dash through an archer’s shot and cast Judgment to reach camp. Enter skips the opening shot. Esc then G skips to camp. Later visits go straight to camp.

The lit gate in the northeast starts a run. Head north between the broken pillars to revisit the church and see your personal bests. Click **Church** for a shortcut. Press E at the altar to return.

The knight runs automatically. Dashes recharge on the move. To compare the lighting on his armour, press Tab then B in camp or during a run.

For a replay, open the debug panel with Tab and choose **0 · Replay intro**. During a run, press 0 twice to confirm leaving it. Replay does not change your save.

## Run it

```bash
npm install
npm run dev
```

`npm run build` writes the finished site to `dist`. `npm run check` tests the rules, `npm run bake` redraws the sprites and `npm run sound` rebuilds the sound; the last two need ffmpeg.

## How it is made

All art is drawn by code in `tools/bake`. Music and sounds are made with [ElevenLabs](https://elevenlabs.io), then cut, layered and mixed by `tools/audio/tracks.ts` and `tools/audio/foley.ts`.
