// Asset inventory used by the world loader and diagnostic scan.
// Character animation clips are embedded in the GLB files; the older .fbx
// placeholders are intentionally not listed because they are not in this repo.
export const ASSETS = {
  character: 'assets/characters/aarav.glb',
  animations: {},
  buildings: [],
  vehicles: [
    'assets/vehicles/nissan_gtr.glb',
    'assets/vehicles/nissan_180mx.glb',
    'assets/vehicles/challenger.glb',
    'assets/vehicles/l200.glb',
    'assets/vehicles/hatchback.glb',
    'assets/vehicles/convertible.glb',
    'assets/vehicles/mazda_rx7.glb',
    'assets/vehicles/suv.glb',
    'assets/vehicles/sports_car.glb',
  ],
  props: [
    'assets/props/palm_trees.glb',
    'assets/props/trees.glb',
    'assets/props/traffic_light.glb',
  ],
};
