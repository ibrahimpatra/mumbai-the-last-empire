# Cinematic realism upgrade plan

This branch is a focused quality pass on top of the existing playable prototype. It deliberately preserves the current Three.js/Vite architecture and existing gameplay modules.

## What changed in this pass

- Character animation clip discovery now supports common Mixamo and marketplace naming variants instead of requiring one exact clip name.
- Model actors can select dedicated driving, sitting, standing, talking and dancing clips when the imported rig provides them.
- Model actors now animate supported facial morph targets (blink, jaw/mouth open, smile/frown, brows and surprised eyes) and blend them over time. Rigs without facial morphs remain supported.
- The start screen, mission HUD, dialogue, map and interaction prompts now use a restrained cinematic palette and less playful typography/surface treatment.

## Animation production standard

The current procedural fallback is useful for prototyping but is not a substitute for authored character animation. Production characters should be skinned GLB/glTF assets with consistent humanoid rigs and authored clips. Prefer a single validated rig family for Aarav and principal story characters; NPCs may use compatible variants.

Required core clips:
- Idle breathing / weight shift
- Walk and run cycles (in-place)
- Start, stop and 90/180-degree turns
- Jump, fall and landing recovery
- Sit, stand and vehicle enter/exit
- Seated driving / steering
- Conversation gestures, wave and reactions
- Dance loop and one-shot emotional gestures

Implementation rules:
- Cross-fade locomotion and one-shot actions; never teleport an actor between poses.
- Scale locomotion playback rate to actual movement speed.
- Keep root motion disabled for in-place locomotion unless a clip is explicitly authored for root motion.
- Use AnimationMixer actions with explicit priorities and interruption rules.
- Use morph targets or a facial rig for expressions and speech where the asset supports them.
- Add foot placement / IK only after the core skeleton and animation set are validated.
- Use distance-based animation update rates and NPC pooling to protect browser frame time.

## Environment art direction

Move away from uniform primitive blocks toward authored modular Mumbai streets:
- Distinct street profiles: Marine Drive promenade, Fort/Colaba heritage blocks, Bandra mixed-use streets, dense market lanes and BKC towers.
- Break up building silhouettes with balconies, setbacks, roof equipment, shopfronts, signage, awnings and varied facade materials.
- Add convincing street furniture, road markings, curbs, drains, cables, utility poles, bus stops, vendors and local vehicle silhouettes.
- Use baked/atlas textures and instancing for repeated details; reserve dynamic shadows for nearby objects.
- Stream districts around the player and use simplified distant silhouettes.

## Validation checklist for the next development pass

- Run `npm ci` and `npm run build`.
- Test the game in Chromium at 1080p and a modest laptop graphics profile.
- Verify every imported GLB's rig, scale, forward axis, animation clip names and licensing.
- Test Aarav's walk/run/jump/land transitions, vehicle entry/exit and steering, seated states, dialogue gestures, facial morphs and NPC distance culling.
- Capture before/after screenshots and a short gameplay recording; do not call a feature complete based only on a successful build.

## Next implementation order

1. Validate Aarav's GLB rig and available animation clips; create a small animation preview/debug screen.
2. Replace the placeholder protagonist with a production-quality adult Indian male character and authored animation set.
3. Upgrade vehicle entry/exit to staged approach, door interaction, sit/stand and exit placement; preserve collision safety.
4. Replace a small, contiguous Bandra/Fort block with modular, textured streetscape assets and local props.
5. Add NPC route variety, sidewalk navigation, avoidance and ambient actions.
6. Profile and optimise before expanding the playable district.

## Scope honesty

This branch does not claim to deliver GTA-scale photorealism, a complete Mumbai/Pune/Lonavala world, licensed motion-capture content or finished cinematic cutscenes. Those require proper source assets, animation authoring, iterative visual review and performance testing. The aim is to establish a stronger technical and visual foundation without breaking the existing playable prototype.
