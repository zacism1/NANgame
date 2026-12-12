# Escape from Nan’s Jail

A standalone WebGL 2 arcade escape for Zac and Nan. Clear the intake yard, cross the cell block, beat Warden Nan and run through the last gate. The forest and storm are the setting for the prison break.

## Play on iPhone

[Play the hosted game](https://zacism1.github.io/NANgame/games/shooter/) in Safari.

### Local preview

Run `npm ci`, `npm run build`, then `npm run preview`. Open the Network link in Safari on an iPhone on the same local network. Keep the Mac awake and the preview server running. Stop it with Control-C. Portrait and landscape are supported. If the phone runs hot, turn off High resolution in Settings to lower the render resolution and disable dynamic shadows.

Move with the left thumb and drag on the right to look. Hold the crosshair to fire and drag it to aim. Tap the circular arrow to reload. Green kits restore health. Blue cells instantly refill ammo. The edge arrow points toward a guard or an unlocked gate.

On desktop, use WASD, mouse or arrow keys, click or Space to fire, R to reload and P or Escape to pause. If pointer lock is unavailable, drag to look.

Music begins on the first interaction. The score adds percussion during play and changes in each area. In Settings, use Music volume to adjust the score separately from the effects. Master sound mutes both.

## Development

Run `npm run dev` for Vite. The production build in `dist/` uses relative paths and can be served as a static site under a subdirectory. It includes the original face PNGs and three new face textures. The full HEICs are excluded. The production build and included textures are public on GitHub Pages.

Cycle through Zac, the Warden, Yard Patrol, Cell Block Officer and Night Shift in Characters. Drag to rotate. The heads in `src/models.js` and `src/portraits.js` use facial contours, feature relief and texture coordinates fitted to the supplied portraits. The profiles, ears, hidden hair and backs of each head are estimated from a single view.

Run `npx playwright install webkit` once and `npm test` to exercise WebKit. Use `CHROME=1 npm test` with Google Chrome installed for the Chromium pass. The test uses a fixed simulation clock and synthetic multi-touch input to play the escape. Inspect mobile layouts with `WEBKIT=1 node tests/look.mjs 390x844 title '#play' @1200 yard`. Screenshots go to `test-output/`.

With the production preview running, run `node tests/music.mjs` or `CHROME=1 node tests/music.mjs` to check sound output, volume, pause and settings persistence.

## Update GitHub Pages

The arcade serves `games/shooter/` from `main`. From this `_source` directory, run `npm ci`, `npm run build` and `cp -R dist/. ../`. Remove obsolete hashed bundles from the parent assets folder. Commit the updated source and static build together. Keep private photos and test captures outside the published directories.
