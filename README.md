# Weaver · Three Lanterns

**English** · [简体中文](README.zh-CN.md)

Weaver is an offline 2D browser game built with JavaScript, Canvas 2D, and Web Audio. It combines side-scrolling movement with pointer-driven weaving.

![Gameplay screenshot of the glider in Wind Valley](docs/wind-valley.png)

## Play locally

1. Download and extract the repository, or clone it.
2. Open [`index.html`](index.html) in a current desktop Microsoft Edge or Chrome browser. Keep `assets/` and `vendor/` alongside it.
3. Choose **开始上工** (Start story) to begin or **继续旅程** (Continue) to load a checkpoint.

The game interface is in Simplified Chinese. Playing requires a browser with Canvas 2D, pointer events, and Web Audio for sound. All runtime assets ship in the checkout and the game runs offline. On a touchscreen, use landscape orientation and the on-screen controls. The prologue contains an air raid, brief flashes and camera movement. Press **Space** during the prologue to skip or **M** to mute.

### Controls

| Action | Keyboard and pointer |
| --- | --- |
| Weave | Drag the shuttle from one end of its guide to the other and release inside the target ring. Follow the bend in diagonal patterns. |
| Run and jump | Hold **A/D** or the left/right arrows to move. Press **Space**, **W**, or **↑** to jump. |
| Glide or take the ferry | Hold **Space** to deploy the sail. Use **W/S** to rise or descend. At the second wind valley, release the sail to land on the ferry. |
| Work with the child | Hold **E** when prompted to lift, pull, or use the child's help. |
| Recover a missed jump | Press **Q** to spend a red-thread jump. A completed shuttle pass refills its single charge. |
| Cover the loom | Press **F** or use the work ticket to spend 4 coins for 7 seconds of relief. |
| Pause, help, retry and mute | **Esc** pauses, **H** opens the guide when available, **R** resets the shuttle or returns to the riverbank checkpoint, and **M** toggles audio. |

## Implementation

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
