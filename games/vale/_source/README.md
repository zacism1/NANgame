# Embervale

A single-player WebGL 2 adventure for the [NAN Arcade](https://zacism1.github.io/NANgame/). [Play Embervale](https://zacism1.github.io/NANgame/games/vale/).

## Playing

Move with WASD or the left thumbstick. Turn with the arrow keys or drag the camera. Scroll to zoom. Hold Shift or the footprint button to sprint. Walk up to Guardian Nan and press E, use the action button or tap her name. M opens the map and J opens the journal. Press Escape to close a window or pause the game.

Win a seal from each of the five keepers and take all five to the Elder at the Temple of Dawn. Gold diamonds mark 30 optional vaults with randomized trials. Find jade shards and befriend animals for extra gold. Merchant Nan sells trail boots, a stamina flask, a purse that doubles jade income and a glowing crown. Return to any discovered camp from the map. Use Return to camp in the pause menu if you get stuck.

Chess Nan sits at a table beside each campfire. Play White for 60 gold on a win or 5 on a draw. The opponent searches one move and the possible replies, with randomized errors to approximate beginner play. The ~800 Elo label is an uncalibrated difficulty target. Leave a game and continue at any table. Saved positions use the full move history so repetition, castling and en passant still work after a reload.

Progress and chess moves are stored in localStorage on this browser. A trial in progress restarts when you leave it. Start over in the pause menu clears this game's progress after confirmation.

## Graphics

Pause → Graphics switches between Auto, High detail and Performance in English or Thai. This browser remembers the choice in `vale-graphics`, independently of the adventure save.

- Auto starts with a 1.75 megapixel budget. It reduces resolution, shadow cost and draw distance when performance stays below 40 fps over a 2.25 second window. Three consecutive windows above 54 fps restore one level of detail. Touch screens start without dynamic shadow maps.
- High detail uses the farthest view, a 1536 pixel shadow map and up to 3.4 megapixels. At standard desktop pixel density it can render at 1.25× and scale down for sharper edges.
- Performance uses a shorter view and up to 0.85 megapixels. Contact shadows and painted light remain active.

The foliage and decorative textures add about 1.15 MiB on first entering the world. Curved leaf clusters sway in a vertex shader. The renderer shares terrain grid samples with contact shadows, streams nearby scenery and combines clothing and equipment by animated joint.

Run `node tests/adaptive.mjs` for synthetic frame pacing tests, then `node tests/graphics.mjs` after building for Chrome and touch WebKit checks. Run `SHOTS=auto node tests/profile.mjs` and `MODE=quality SHOTS=high node tests/profile.mjs` separately to compare the same 1280 × 800 route. These short samples measure local browser frame intervals after startup. Hardware, screen size and thermal limits affect results.

## Development

From this directory run `npm ci` and `npm run dev`. Run `npm run build` to generate a static site with relative URLs. Three.js loads on entering the world. Geometry is generated locally in batches with distance culling.

Install Google Chrome and run `npx playwright install webkit` once. Run `npm test` after building to exercise the production output in WebKit and Chrome. The tests use fresh browser profiles and staged saves to reach encounters. Run `node tests/look.mjs title '#play' @4000 camp` for screenshots. Set WEBKIT=1 for touch mode or URL to use a hosted build.

The Pages branch serves the parent directory. Copy dist contents to its parent, remove stale hashed bundles there and commit the source and web build together. Do not publish node_modules or test-output. Keep the site paths relative for subdirectory hosting.

See ART.md for menu artwork and public/THIRD-PARTY-NOTICES.txt for dependencies.

## Language

Select English or ไทย in the arcade header or on the Embervale title screen. Both pages use the browser preference `nan-arcade-language`, separate from the adventure save. The title screen also accepts `?lang=th` and `?lang=en`. Return to the title screen from Pause to switch mid-adventure. Run `node tests/language.mjs` after building to test both languages in the full arcade checkout.

## Expeditions

Open Map → Expeditions. Choose a letter to see the game and its reward, then follow the compass. Winning unlocks fast travel, the permanent relic, 65 gold and 85 XP. Replays earn 15 gold and 15 XP. The original six camp IDs and the save key are unchanged.

| Site | Game | Reward |
|---|---|---|
| A · Rootwell | Connect the roots | Automatically collect jade within 7 m |
| B · Parrot Court | Four in a row against Nan | A flying macaw companion |
| C · Tide Garden | Sliding tiles | Swim at 125% of land speed |
| D · Amber Spire | Break the three-digit code | Show jade on the maps |
| E · Cloud Market | Race to 40 against Nan | Triple sprint duration |
| F · Moon Archive | Nonogram | An extra 18% movement speed |

After building, run `node tests/expeditions.mjs` to check the six games, reward persistence and return trips. Use `WEBKIT=1` to exercise the mobile layout. Run `node tests/profile.mjs` for a local starting-camp rendering sample.

## Milestone cards

Earn a card at 25%, 50%, 75% and 100% of the adventure. Each of the five keeper seals, lighting the Temple of Dawn, and each of the six expedition relics counts once. Vaults, gold, chess and replays do not affect this percentage. The reward screen offers each new card. The journal shows progress and all unlocked cards, including those earned on existing saves.

Pick English or Thai in the preview and optionally enter a name. The game renders the PNG locally using the title artwork. The name stays out of the save. Players choose a recipient in their device's share sheet, or copy or download the image and attach it in a chat. The game never sends a card automatically.

Run `node tests/cards.mjs` after building. It checks unlocks, the journal, PNG downloads and the sharing payload in Chrome and WebKit. The native share sheet is simulated to avoid sending messages.

## Coral Cove and the Island Games

Choose Map → Cove and head east from Cinder Hollow for 80 m. Visiting unlocks fast travel. Three games are at the lagoon. Play chess at any camp. Each distinct first victory adds 25% to Island Games. Prior chess victories count automatically. All four wins unlock a one-time 100 gold bonus. The journal has separate English and Thai milestone cards for Island Games and adventure progress.

| Game | Win | Rules |
|---|---|---|
| Chess | 60 gold, 80 XP | Draws earn 5 gold and 10 XP. Save the board with Leave & save, or confirm Resign & restart for a fresh board without rewards. |
| Tic-tac-toe | 10 gold, 15 XP | Zac plays X. Make a line of three before Nan. |
| Lagoon 21 | 15 gold, 20 XP | Draw or stand. Beat Nan without going over 21. She stands at 17. Aces count as 1 or 11. No bets. |
| Reef Pairs | 20 gold, 25 XP | Match six pairs by rank in ten turns. |

Play again after a result for another round. Repeated wins earn the listed payout. The beach games reset when closed. Only chess stores unfinished rounds. Run `node tests/island.mjs` after building for the route, first wins, repeated rewards, restarting chess, bonus, journal and card export tests.

## Character art

Character faces come from the original cast. Role, fabric and pose are chosen separately in `src/wardrobe.js`. Keep the role and pose in the batch cache key when adding another costume. Sunbeams and butterflies share the existing world clock. Performance mode skips both effects.

Run `node tests/wardrobe.mjs` to see the six models from three angles. Use `PORTRAITS=1 node tests/wardrobe.mjs` to regenerate the dialogue portraits before rebuilding when the models change. After building, run `node tests/dialogue.mjs` to check the portraits at camp in English and Thai.

Each of the four Nan looks uses a shared head profile and measurements for its own photo in `src/portraits.js`. Run `node tests/faces.mjs` to check the front, three-quarter, side and rear views with identical lighting. The portraits in the conversation frame are rendered from these models. Run `PORTRAITS=1 node tests/wardrobe.mjs` after changing them and refresh the image version in the CSS for returning players.
