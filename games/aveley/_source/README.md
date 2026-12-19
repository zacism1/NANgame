# Aveley Drive

A Three.js free-roam driving game for NAN Arcade. The starting block, distances and houses are fictional. The layout is in src/layout.js. The game uses no geolocation, map service or remote model loader. English and Thai follow the arcade language selection.

Use WASD or the arrow keys and drag to orbit. Shift runs, E enters or leaves the car and Space brakes. On a touchscreen use the left stick to walk or steer, the two arrows to accelerate and reverse, and drag elsewhere to look. Hold both pedals to brake. Hard hits topple trees and smash houses. A return to the driveway from Pause repairs the neighbourhood and keeps your collected stars. Gold stars can be collected in any order.

Run npm ci, npm test, then npm run dev. For Pages run npm run build and copy the contents of dist into the parent directory, removing obsolete hashed assets. Deploy from a clean environment using the default layout.

The Nan head geometry and smile portrait are adapted from Embervale and Escape from Nan's Jail. The foliage atlas comes from Embervale. The cover, reflection panorama and orthographic vehicle textures, distant hills, garage and window materials and silk brocade are generated game art. The car body, wheels, glass, scenery, movement and sounds are generated in code. Third-party licenses are in public/THIRD-PARTY-NOTICES.txt.
