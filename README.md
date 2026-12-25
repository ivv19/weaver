# Weaver · Three Lanterns

**English** · [简体中文](README.zh-CN.md)

Weaver is an offline, side-scrolling browser game about getting a child across a flooded river while keeping a loom running. Move and jump with one hand and guide the shuttle with the other. A completed pass can extend a broken bridge and recharge a thread that catches you mid-fall.

[Play locally](#play-locally) · [Modes](#modes-and-progress) · [Work ticket](#reading-the-work-ticket) · [Controls](#controls) · [Technology stack](#technology-stack) · [Tests](#development-and-verification)

![Gameplay screenshot of the glider in Wind Valley](docs/wind-valley.png)

## Play locally

1. Download and extract the repository, or clone it.
2. Open [`index.html`](index.html) in a current desktop Microsoft Edge or Chrome browser. Keep `assets/` and `vendor/` alongside it.
3. Choose **开始上工** (Start story) to begin or **继续旅程** (Continue) to load a checkpoint.

The game interface is in Simplified Chinese. Playing requires a browser with Canvas 2D, pointer events, and Web Audio for sound. All runtime assets ship in the checkout and the game runs offline. On a touchscreen, use landscape orientation and the on-screen controls. The prologue contains an air raid, brief flashes and camera movement. Press **Space** during the prologue to skip or **M** to mute.

## Modes and progress

| Title screen option | When to use it | Progress and results |
| --- | --- | --- |
| 开始上工 · Start story | Start at the prologue and learn the loom controls. | Clears the previous story save. At the river, the loom stays at the bottom of the screen so you can weave while moving. |
| 继续旅程 · Continue | Resume the previous story. | Appears when the browser finds a save. Restores the checkpoint, bridge progress and collectibles. |
| 风谷试飞 · Flight practice | Practice takeoff, altitude control and landing. | Fly three consecutive legs. A missed landing restarts the current leg. A successful landing advances to the next. Practice leaves the story save intact. |

**Flight practice.** Choose the title screen option or open [试飞.html](试飞.html). Hold **Space** to launch and keep the sail open. Steer vertically with **W / S**. On touchscreens, hold 按住滑翔 with one hand and use the up and down controls with the other. Each leg has one lantern and three paper swallows. The results screen counts these separately. 再飞一次 restarts at the first leg.

**Story results.** Pause to inspect garments, earnings, deductions, spending and the remaining balance. The ending screen also shows gold threads collected this run and your best count. After a normal finish, 重选最后一梭 returns to the final choice without replaying the river route.

## From the loom to the river

**Make the first pass.** Look for the gold ring opposite the shuttle. Follow a straight guide for plain weave. For twill, follow the bend into the next channel and release inside the ring. If you miss, press **R** at the loom to bring the shuttle back.

| Following a twill pattern | Taking the ferry in the second valley |
| --- | --- |
| ![The gold thread bends between channels on the loom](docs/images/loom.webp) | ![Both characters on a boat with the working loom below the river](docs/images/raft.webp) |
| Switch channels at the bend and finish the pass at the far ring. | Fold the sail, land on the boat and wait for the next jump. |

**Cross the gap.** Finish a pass at the broken bridge and watch where the new section appears before jumping. If you jump too soon, press **Q** to spend a red-thread jump. Even with an empty charge, you can press **Q** while falling and finish a pass within half a second to catch yourself.

**Work with the child.** At the gate, wait until the child slips through and pulls the rope taut, then hold **E** to help. In the second valley, hold **Space** to stay on the upper route or release it to drop toward the ferry. Each lantern you light changes which paper boats glow in the final painting.

## Reading the work ticket

| Event | Effect |
| --- | --- |
| Complete a pass | Add 6 seconds to the work clock, up to 12 seconds. If overdue, up to 3 seconds of the refill go toward the delay. Holding the shuttle still earns no time. |
| Complete a pair of passes | Finish one garment and earn 3 coins. |
| Run out of time | The flood speeds up. Lose 1 coin after 4 seconds overdue, then 1 every 6 seconds. The balance never falls below zero. |
| Hire cover | Spend 4 coins to freeze the clock for 7 seconds. Work must be active and the previous relief period must have ended. |
| Synchronize with the child | Finish a pass while launching a paper boat or collecting the gold thread to earn 4 seconds of relief. |

For example, four passes from a fresh start earn 6 coins for two garments if there are no deductions. Hiring cover once leaves 2 coins. Movement continues during those seven seconds, so you can spend them lining up a jump.

### On-screen prompts and troubleshooting

| Symptom | What to do |
| --- | --- |
| The shuttle reaches the other side but springs back. | Twill requires a change of channel. Follow the first straight section, turn at the bend, then approach the ring along the last section. A diagonal shortcut misses the turn. |
| The label reads 补一梭 or 快送梭. | The first means the jump charge is empty. The second means a recovery jump is waiting for you to finish a pass. Complete the current pass before landing. |
| Fallen rocks block the route. | Finish a pass or move close to the rocks and hold **E** when prompted. |
| The gate stays shut. | Wait until the child pulls the rope taut. When the winch is ready, hold **E** or complete a shuttle pass. |
| Movement stops after switching tabs. | Hiding the page pauses the game automatically. Choose 继续 to resume or 操作指引 to review the illustrated controls. |

## Controls

| Action | Keyboard and pointer |
| --- | --- |
| Weave | Drag the shuttle from one end of its guide to the other and release inside the target ring. Follow the bend in diagonal patterns. |
| Run and jump | Hold **A/D** or the left/right arrows to move. Press **Space**, **W**, or **↑** to jump. |
| Glide or take the ferry | Hold **Space** to deploy the sail. Use **W/S** to rise or descend. At the second wind valley, release the sail to land on the ferry. |
| Work with the child | Hold **E** when prompted to lift, pull, or use the child's help. |
| Recover a missed jump | Press **Q** to spend a red-thread jump. A completed shuttle pass refills its single charge. |
| Cover the loom | Press **F** or use the work ticket to spend 4 coins for 7 seconds of relief. |
| Pause, help, retry and mute | **Esc** pauses, **H** opens the guide when available, **R** resets the shuttle or returns to the riverbank checkpoint, and **M** toggles audio. |

## Checkpoints and retries

Press **Esc** to inspect the ledger or enable assist mode. The browser stores the checkpoint, shuttle count, work ticket and collectibles locally. **继续旅程** resumes at the saved riverbank. Starting a new story with **开始上工** clears the previous save.

If Continue is missing after reopening the game, check that you used the same browser profile and file location. Some browsers restrict storage for local HTML files. Clearing site data also removes progress.

### Assist mode

Enable 舒缓模式 from the pause menu. The jump window extends to 190 ms after stepping off an edge. A jump pressed up to 215 ms before landing is buffered. Fragile platforms take 45% longer to break, and the game gives you more room to deploy the sail and light lanterns. The browser remembers this setting separately.

## Technology stack

The browser loads HTML, styles, scripts and assets from the checkout. Playing requires no Node.js process, account or online service. Development dependencies support automated checks.

| Technology | Responsibility | Source |
| --- | --- | --- |
| JavaScript and Pointer Events | Track each pointer independently for shuttle and touch controls. Remember the grip offset, check the path and validate the release point. Canceled gestures earn no credit. | [Main loop and input](loom.js) · [Touch controls](theatre.js) |
| Canvas 2D and requestAnimationFrame | Composite scenery, articulated characters, the loom and the final painting at the display cadence. Lit lanterns determine which paper boats appear. | [River](river-view.js) · [Characters](actors.js) · [Loom](weft.js) · [Painting](pigment.js) |
| Fixed-step simulation and SAT.js | Advance motion in 1/120-second steps. Foot polygons test platform contact. A body polygon and circles detect thread pickups. Rendering can run at a different rate. | [Movement and collision](chapter-2d.js) · [Third-party notices](THIRD_PARTY_NOTICES.md) |
| Web Audio API | Synthesize cues with AudioContext and play local dialogue. The player hears distinct cues for resistance, touching the ring and completing a pass. | [Sound](score.js) |
| Web Storage and JSON | Store story progress, best collection count and assist preference separately in localStorage. Recalculate earnings from completed passes and deduct fines and spending when loading. | [Save handling](theatre.js) · [Ledger](piecework.js) |
| Node.js 20+, node:test and Playwright Core 1.66.1 | Check game rules independently, then replay keyboard and emulated touch input in a browser. | [Dependencies and scripts](package.json) · [Tests](tests/) |

### How a pass is scored

1. [Input handling](loom.js) checks travel distance, the release point and the turn for a twill pattern. An invalid pass springs back and leaves the count unchanged.
2. During river play, [the course](chapter-2d.js) checks whether weaving is available. A pass can refill the thread, extend the bridge or clear an obstacle. The first pass within 2.6 seconds of a cooperative action can trigger synchronized relief.
3. [Piecework](piecework.js) updates time and pay. [The interface](theatre.js) refreshes the countdown, balance and save. Only the overdue fraction of a frame counts as delay. With 0.01 seconds left at the start of a 0.03-second update, the ledger records 0.02 seconds overdue. Run `node --test tests/piecework.cjs` to inspect these rules in isolation.

## Development and verification

Node.js 20 or later and npm are needed for the checks. The game itself has no build step.

```sh
npm ci
npm test
npm run test:flight
npm run test:playthrough
```

On Windows, the browser checks use installed Microsoft Edge. On macOS or Linux, install Playwright Chromium before running the browser checks.

```sh
npx playwright-core install chromium
```

- `npm test` runs 23 routing and piecework tests. Coverage includes behavior at 24, 60 and 144 Hz, checkpoint restoration, fines, lantern state and both endings.
- `npm run test:flight` flies all three practice legs with keyboard and emulated touch input in offline browser contexts.
- `npm run test:playthrough` exercises the story route, checkpoint handling, artwork and ending choices. Set `LANTERNS=1` to verify the upper route with all lanterns. Set `LOW_ROUTE=1` to verify the ferry branch.
- Browser scripts write screenshots to the system temporary directory by default. Pass a directory after `--` to retain them elsewhere.

Verification for this checkout used Windows and Microsoft Edge. Touch was exercised through browser emulation. The cover image is a game screenshot.

## Credits and reuse

See [third-party notices](THIRD_PARTY_NOTICES.md) for the licenses of bundled components and the provenance of the project art and audio. Contact the project owner about reuse of project-specific code and assets.
