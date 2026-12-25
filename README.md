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

Choose **Play** or **Options** with the mouse, arrow keys or gamepad. The menu shows the church at the normal gameplay zoom. After choosing Play, press Enter again to skip the camera move.

On your first visit, fight south, dash through an archer’s shot and cast Judgment to reach camp. Esc then G skips the tutorial. On later visits you start at the church. Click the altar or press R to toggle personal bests. Press E or click **Return to camp** to teleport to the courtyard.

The lit gate in the northeast starts a run. Head north between the broken pillars to revisit the church and see your personal bests. Click **Church** for a shortcut.

The knight runs automatically. Dashes recharge on the move. To compare the lighting on his armour, press Tab then B in camp or during a run.

## Tune the game

Press **Tab** in camp, the intro or a fight to open the full-screen console. It freezes the game on that frame. **F** resumes or freezes it, **.** advances one frame and **Tab** closes the console and resumes play. Collapse the console with the backtick key to play with the controls along the top.

- Choose **A** or **B** and click a preset. Hold **V** to hide the console and HUD, then tap **C** to compare the same frame. **A → B** replaces B with a copy of A and switches to B.
- Drag a slider to preview just that row, click a number to edit it or click a switch to cycle it. Arrow keys select and adjust rows. Right-click a setting to restore its default. **Undo** reverses an edit.
- Press **Enter** or **/** to filter by name or enter a command. Try `preset vespers`, `angle -55`, `bloom 120%`, `runSpeed 115`, `pass normals`, `pass final`, `reset shade` or `opacity 65%`. Percentages also accept a multiplier in the command line, so `bloom 1.2` means 120%. Use **↑** and **↓** for history, **Esc** to leave the prompt and `help` for more commands.
- To try builds, click **grant all** under **TALENTS**: every class gets all its points and the talent tree all the ash it costs. Spend them in camp, at Class and Talents. Your own progress waits untouched and comes back with **reset** or when you reload.
- Click **diff** to show only edits. **Copy setup** includes the selected look, shared FX and gameplay changes. Use **paste** to import a setup. Both lighting slots and FX save on this device. Play changes last until you reload or reset the group. Runs still award progress.

Click **replay intro** or press **0** with the console open to replay the opening. During a run, repeat the action to confirm leaving it. Replay does not change your save.

## Run it

```bash
npm install
npm run dev
```

`npm run build` writes the finished site to `dist`. `npm run check` tests the rules, `npm run bake` redraws the sprites and `npm run sound` rebuilds the sound; the last two need ffmpeg.

## How it is made

All art is drawn by code in `tools/bake`. Music and sounds are made with [ElevenLabs](https://elevenlabs.io), then cut, layered and mixed by `tools/audio/tracks.ts` and `tools/audio/foley.ts`.
