# How to add 3D assets (characters, animations, buildings, cars)

Put files in `public/assets/` with the exact names in `src/assets/manifest.js`. Missing files are skipped.

## Character + animations (Mixamo, free Adobe login)
1. mixamo.com > sign in > Characters > pick one adult character > Download: FBX Binary, **With Skin** > save as `aarav.fbx` into `public/assets/characters/`.
2. Animations tab > search each name below > Download: FBX Binary, **Without Skin**, 30 fps, keep "In Place" ticked for walk/run > save into `public/assets/animations/`:
   idle, walk (Walking), run (Running), jump, sit (Sitting Idle), stand (Sit To Stand), dance (any Bollywood/Hip Hop dance), talk (Talking), wave (Waving), clap (Clapping).

## Buildings, cars, props (no login, CC0 licence)
- kenney.nl/assets: "City Kit (Commercial)", "City Kit (Suburban)", "Car Kit", "Roads" > download ZIP > use the `.glb` files.
- quaternius.com: "Ultimate Modular Buildings", "Cars", "Trees" > `.glb`.
- poly.pizza: search "skyscraper", "auto rickshaw", "taxi", "bus" (check each licence is CC0 or CC-BY).
Copy `.glb` files into `public/assets/buildings/`, `vehicles/` or `props/`, then add their paths to the lists in `src/assets/manifest.js` (or tell Claude the file names).

## Upload
GitHub repo page > the folder > Add file > Upload files > Commit. Keep each file under 25 MB.
