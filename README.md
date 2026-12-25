# Weaver · Three Lanterns

**English** · [简体中文](README.zh-CN.md)

Weaver is an offline, side-scrolling browser game about getting a child across a flooded river while keeping a loom running. Move and jump with one hand and guide the shuttle with the other. A completed pass can extend a broken bridge and recharge a thread that catches you mid-fall.

![Gameplay screenshot of the glider in Wind Valley](docs/wind-valley.png)

## Play locally

1. Download and extract the repository, or clone it.
2. Open [`index.html`](index.html) in a current desktop Microsoft Edge or Chrome browser. Keep `assets/` and `vendor/` alongside it.
3. Choose **开始上工** (Start story) to begin or **继续旅程** (Continue) to load a checkpoint.

The game interface is in Simplified Chinese. Playing requires a browser with Canvas 2D, pointer events, and Web Audio for sound. All runtime assets ship in the checkout and the game runs offline. On a touchscreen, use landscape orientation and the on-screen controls. The prologue contains an air raid, brief flashes and camera movement. Press **Space** during the prologue to skip or **M** to mute.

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

## Implementation

To follow one action through both systems, start with [shuttle gestures](weft.js), then inspect [piecework](piecework.js) and [the river course](chapter-2d.js). The clock charges only the overdue fraction of a frame. With 0.01 seconds left at the start of a 0.03-second update, the ledger records 0.02 seconds of delay. The [piecework tests](tests/piecework.cjs) exercise that logic independently of drawing the scene.

| Component | Responsibility |
| --- | --- |
| [`chapter-2d.js`](chapter-2d.js) | Route geometry, checkpoint state, collision and movement at a fixed 120 Hz simulation step, gliding and pickups |
| [`piecework.js`](piecework.js) | Piece counts, wages, allowance, deductions and relief |
| [`loom.js`](loom.js), [`theatre.js`](theatre.js), [`weft.js`](weft.js) | Main game loop, input routing, UI and shuttle gestures |
| [`river-view.js`](river-view.js), [`actors.js`](actors.js), [`pigment.js`](pigment.js) | Canvas 2D layer compositing, articulated characters and the final painting |
| [`score.js`](score.js) | Web Audio synthesis and game-event cues, plus bundled dialogue clips |
| [`assets/`](assets/), [`vendor/`](vendor/) | Local illustrations, sounds, font, SAT.js and interface icons |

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
