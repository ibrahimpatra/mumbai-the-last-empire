# Mumbai: The Last Empire

Browser-based 3D open-world crime story set in a fictional Mumbai, Pune and Lonavala. Player: Aarav Malhotra.

## Run locally
1. Install Node.js (LTS) from nodejs.org
2. In this folder run `npm install`
3. Run `npm run dev` (the game opens in your browser)

## Publish
`npm run build`, then upload the `dist` folder to Netlify, Vercel or GitHub Pages.

## Controls
WASD move, Shift run, Space jump, F get in/out of car, mouse look, E continue dialogue, T skip an hour, G graphics quality.

## v0.3 (this branch)
- Code split into modules: core/, world/, characters/, vehicles/, city/, story/, ui/
- Character system: faces with expressions + lip-flap, emotes (keys 1-6: wave, dance, cheer, clap, shrug, think), sitting on benches/sofas/chairs (F)
- Bandra: walk-in Neon Mahal nightclub (DJ, dancers, bar, procedural music) and Filmistan backlot with a live film shoot
- Cinematic dialogue camera, missions 4 and 5, smartphone (P): messages with replies, contacts, map, bank, missions, camera, settings
- Save/load of progress, position and time

## Done so far (v0.2)
- Third-person Aarav with a procedural skeleton and blended animations (idle, walk, run, jump, land, sit, drive)
- Driveable car, day/night cycle with sunset and lit windows, minimap
- 30 pedestrians and 14 traffic cars with collisions, knockdowns and yielding
- 3 story missions with cinematic dialogue, animated contacts, saved progress
- Marine Drive strip: promenade, sea wall, tetrapods, Art Deco buildings, necklace lights

## Roadmap
1. Split main.js into modules
2. Mixamo/Blender character models with the same animation system
3. Bandra, film studios and nightclubs, then Pune, Lonavala and the expressway
4. Phone, dating, homes, businesses, save/load, polish
