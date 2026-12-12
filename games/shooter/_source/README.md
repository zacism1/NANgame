# Escape from Nan’s Jail

A standalone WebGL 2 arcade escape for Zac and Nan. Clear the intake yard, cross the cell block, beat Warden Nan and run through the last gate. The forest and storm are the setting for the prison break.

## Play on iPhone

[Play the hosted game](https://zacism1.github.io/NANgame/games/shooter/) in Safari. Turn the phone sideways for landscape play. With Portrait Orientation Lock on, tap the phone icon below Pause during play. Tap it again to return to portrait.

On touch devices the game adapts resolution to frame rate and starts with dynamic shadows off. For less GPU load, turn off High resolution in Settings. You can enable Dynamic shadows separately.

Tap Pause to stop the run. Switching apps or hiding the tab also pauses the game. Tap Resume to continue where you left off. Restart and Main menu ask before discarding progress. You can rotate the phone while paused.

Move with the left thumb and drag on the right to look. Hold the crosshair to fire and drag it to aim. Tap the circular arrow to reload. Green kits restore health. Blue cells instantly refill ammo. The edge arrow points toward a guard or an unlocked gate.

On desktop, use WASD, mouse or arrow keys, click or Space to fire, R to reload and P or Escape to pause. If pointer lock is unavailable, drag to look.

Music begins on the first interaction. The score adds percussion during play and changes in each area. In Settings, use Music volume to adjust the score separately from the effects. Master sound mutes both.

### Local preview

Run `npm ci`, `npm run build`, then `npm run preview`. Open the Network link in Safari on an iPhone on the same local network. Keep the Mac awake and the preview server running. Stop it with Control-C.

## Development

Run `npm run dev` for Vite. The production build in `dist/` uses relative paths and can be served as a static site under a subdirectory. The public build includes eight WebP images. The full HEICs are excluded. The menu preloads the 3D module and seven scene textures. Both gameplay and the character viewer wait for those textures to decode. Failed images get two automatic retries, then a manual retry option.

Cycle through Zac, the Warden, Yard Patrol, Cell Block Officer and Night Shift in Characters. Drag to rotate. The heads in `src/models.js` and `src/portraits.js` use facial contours, feature relief and texture coordinates fitted to the supplied portraits. The profiles, ears, hidden hair and backs of each head are estimated from a single view.

Run `npx playwright install webkit` once and `npm test` to exercise WebKit. Use `CHROME=1 npm test` with Google Chrome installed for the Chromium pass. The test uses a fixed simulation clock and synthetic multi-touch input to play the escape. Inspect mobile layouts with `WEBKIT=1 node tests/look.mjs 390x844 title '#play' @1200 yard`. Screenshots go to `test-output/`.

With the production preview running, run `node tests/music.mjs` to check sound output, volume, pause and settings persistence. Run `node tests/transitions.mjs` for focus changes, rotation during pause, cancelled exits and accidental swipes. Prefix either command with `CHROME=1` to use Chrome.

Run `node tests/mobile.mjs` against the preview to test dropped and delayed image requests, retry, touch controls and rotation. Use `node tests/profile.mjs` to sample WebKit draw calls, triangles and download sizes in the opening yard. Set `URL` to test a different server.

Run `node tests/zoom.mjs` with Chrome installed to test simultaneous thumb movement, forced browser magnification, touch alignment and pause in both landscape modes. The playthrough also checks the camera and doorframe clearance at each new zone.

## Update GitHub Pages

The arcade serves `games/shooter/` from `main`. From this `_source` directory, run `npm ci`, `npm run build` and `cp -R dist/. ../`. Remove obsolete hashed bundles from the parent assets folder. Commit the updated source and static build together. Keep private photos and test captures outside the published directories.
