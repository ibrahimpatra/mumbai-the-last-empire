// The files the game looks for. Put them in public/assets/ with EXACTLY these names.
// Anything missing is simply skipped (the game keeps using its built-in placeholder), so you can add files one at a time.
export const ASSETS = {
  // One Mixamo character, "With Skin". Used for Aarav and (recoloured) for every NPC.
  character: 'assets/characters/aarav.fbx',
  // Mixamo animations, "Without Skin", 30 fps. File name = animation name.
  animations: {
    idle: 'assets/animations/idle.fbx',
    walk: 'assets/animations/walk.fbx',
    run: 'assets/animations/run.fbx',
    jump: 'assets/animations/jump.fbx',
    sit: 'assets/animations/sit.fbx',
    stand: 'assets/animations/stand.fbx',
    dance: 'assets/animations/dance.fbx',
    talk: 'assets/animations/talk.fbx',
    wave: 'assets/animations/wave.fbx',
    clap: 'assets/animations/clap.fbx',
  },
  // Kenney / Quaternius packs: any .glb files, listed by name here once added.
  buildings: [],  // e.g. 'assets/buildings/skyscraper1.glb'
  vehicles: [],   // e.g. 'assets/vehicles/sedan.glb'
  props: [],      // e.g. 'assets/props/streetlight.glb'
};
