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

## Tune the game

Press **Tab** in camp, during the intro or in a fight. Press **F** to freeze a frame, hold **V** to hide the interface and tap **C** to alternate between A and B. On a fresh install, A starts with the original Candlelit and B starts with Vespers. Press **.** to advance one frame at 60 fps. Closing the panel resumes play.

- Pick a preset in **Looks** or use **A → B** to copy A and start editing B. **Light**, **Shade**, **Air** and **Color** belong to that slot. For a first experiment, try rotating the key light in Vespers and watching the shadow at the knight’s feet.
- Drag a slider or scroll over it. Click its label to decrease or its value to increase. Arrow keys select and adjust rows. Hold Shift for bigger steps. Right-click a row to restore its preset value. **Undo** or Cmd/Ctrl+Z reverses an edit.
- Tap **I** to cycle through the render passes. Shift+I goes back. **Tools → Final view** restores the composite. **H** hides the game HUD while keeping the panel open.
- Both lighting slots and shared **FX** settings save on this device. **Play** changes apply to camp and runs until you reload or reset that tab. Runs still award progress.
- Click **Copy setup** and paste the text into chat to share the active look, FX and gameplay settings. Paste it with the panel open or choose **Tools → Import setup** to restore it into the active slot and update the shared settings.

For a replay choose **Tools → Replay intro** or press **0** with the panel open. During a run, press 0 twice to confirm leaving it. Replay does not change your save.

## Run it

```bash
npm install
npm run dev
```

`npm run build` writes the finished site to `dist`. `npm run check` tests the rules, `npm run bake` redraws the sprites and `npm run sound` rebuilds the sound; the last two need ffmpeg.

## How it is made

All art is drawn by code in `tools/bake`. Music and sounds are made with [ElevenLabs](https://elevenlabs.io), then cut, layered and mixed by `tools/audio/tracks.ts` and `tools/audio/foley.ts`.
