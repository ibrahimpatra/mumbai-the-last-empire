# Project Western Corridor — Master World Map

## Purpose

This is the locked geographical brief for the fictional Mumbai–Pune open world. It is the source of truth for map coordinates, region boundaries, district footprints, roads, rail corridors, airports and major natural landmarks.

The game uses a right-handed Three.js X/Z ground plane:

- **X increases east.**
- **Z increases south** (negative Z is north).
- **1 world unit = 1 metre.**
- Master planning envelope: X = -1,500…10,500 m (12 km), Z = -2,500…7,500 m (10 km).
- Planning envelope area: approximately **120 km²**.

The interactive in-game map reads the same coordinate data from `src/world/map_layout.js`.

## Top-level geography

The world is arranged west-to-east:

1. **Arabian Sea and west coast** — offshore water and Azure Link.
2. **Mira Bay** — dense coastal Mumbai-inspired metropolis.
3. **Valora Hills** — Western Ghats transition with forest, valleys, lakes, ghat roads and resorts.
4. **Deccan City** — Pune-inspired inland metropolis.
5. **Rural Western Maharashtra** — villages, farms, reservoirs and industrial connections to the south/east.

This is a fictional, compressed game geography inspired by western Maharashtra, not a survey-accurate reproduction of real-world coordinates.

## Region footprints

| Region | X range (m) | Z range (m) | Identity |
|---|---:|---:|---|
| Mira Bay | -100 to 3,700 | -2,350 to 2,200 | Coastal megacity |
| Valora Hills | 3,500 to 7,700 | -2,200 to 2,450 | Western Ghats |
| Deccan City | 7,550 to 10,500 | -2,350 to 2,200 | Inland Pune-inspired city |
| Rural Western Maharashtra | 1,800 to 10,500 | 2,350 to 7,500 | Farms, villages and reservoirs |

The regional footprints intentionally overlap slightly at their edges so the terrain and suburbs can blend without visible level borders.

## Mira Bay districts

| District | X range (m) | Z range (m) | Architectural identity |
|---|---:|---:|---|
| Crown Promenade | -40 to 760 | 650 to 1,900 | Curved seafront, promenade, Art Deco apartments, hotels and sea walls |
| Fort Quarter | 650 to 1,550 | -350 to 720 | Victorian/colonial heritage, old offices, markets and narrow streets |
| Palm Crest | 650 to 1,800 | 900 to 2,050 | Bandra/Pali Hill bungalows, villas, apartments, cafés and leafy lanes |
| Meridian Square | 1,550 to 2,850 | -450 to 650 | BKC-style glass towers, corporate plazas and wide arterials |
| Shantinagar | 1,800 to 2,920 | 700 to 1,850 | Chawls, mixed-use apartments, dense lanes, workshops and markets |
| Eastport | 2,920 to 3,700 | -250 to 1,900 | Port, container yards, warehouses and freight access |
| Mira International Airport | 800 to 2,850 | -2,250 to -1,300 | Large terminal, runway, cargo, taxi and parking facilities |

## Valora Hills districts

| District | X range (m) | Z range (m) | Identity |
|---|---:|---:|---|
| Silverpeak | 3,950 to 5,250 | -1,900 to -850 | Mountain resorts and premium villas |
| Mistwood | 3,650 to 5,350 | -700 to 850 | Forested valleys and winding local roads |
| Lakehaven | 5,350 to 6,750 | -1,750 to -350 | Reservoir, dam, lakeside town and resorts |
| Highland Market | 6,200 to 7,550 | -250 to 850 | Ghat town, food stops and small commercial streets |
| Eagle Ridge | 4,650 to 6,000 | 1,000 to 2,350 | Ridge viewpoints and switchback roads |
| Green Valley | 6,000 to 7,700 | 1,050 to 2,450 | Farms, villages and low-density settlements |

## Deccan City districts

| District | X range (m) | Z range (m) | Identity |
|---|---:|---:|---|
| Heritage Peth | 7,650 to 8,800 | -900 to 200 | Pune peth streets, wadas, temples and traditional markets |
| Silicon Gardens | 8,800 to 10,350 | -600 to 600 | Hinjewadi-style IT campuses and modern office parks |
| Emerald Enclave | 8,650 to 10,250 | 650 to 1,850 | Koregaon Park/Kalyani Nagar-style villas, apartments and cafés |
| Scholar's Quarter | 7,650 to 8,700 | 850 to 1,850 | University, hostels, libraries and sports grounds |
| Ironworks Estate | 9,850 to 10,500 | -500 to 850 | Manufacturing, warehouses and freight yards |
| Deccan Gateway Airport | 7,950 to 10,150 | -2,250 to -1,450 | Regional passenger terminal and cargo facilities |

## Primary transport corridors

### Western Corridor Expressway

The planned route leaves the eastern edge of Mira Bay near the existing ghat-road end (about X=1,650, Z=300), crosses the Valora Hills through a sequence of broad curves, tunnel approaches and elevated valley bridges, then reaches the west edge of Deccan City around X=8,500, Z=160.

The mapped centreline is stored as points in `MASTER_MAP.roads`. Final road engineering must add realistic gradients, cuttings, retaining walls, interchanges, toll plazas, emergency shoulders, lighting and service areas.

### Azure Link

A planned cable-stayed coastal bridge and approach system connects the Mira Bay coastal districts across the western water. It should be a landmark route with high pylons, cable arrays, ocean views and multi-lane approaches.

### Rail

- The current prototype railway is a short straight segment near Z=-14 in the existing 560 m city grid.
- The planned Mira Bay suburban rail should connect central, residential and airport-side districts.
- A separate intercity rail corridor should pass through/along Valora Hills and link Mira Bay to Deccan City.
- Railway stations must be located at district centres and connected to streets and bus/metro interchanges.

### City roads

Mira Bay and Deccan City each receive an orbital arterial, inner boulevards, local streets and service lanes. Road hierarchy must be visible on the map and reflected in traffic density: expressway traffic is fast and sparse; market/heritage streets are slow and dense; premium neighbourhood streets are slower and greener.

## Airports and water

- Mira International Airport gets the larger terminal and runway footprint.
- Deccan Gateway Airport is smaller and serves regional traffic.
- Lakehaven Reservoir and Green Valley Dam are major inland water features.
- The west coast must stay irregular and curved; do not make it a straight vertical map boundary.
- Eastport's harbour frontage is separate from the premium promenade.

## Current playable scope versus planned scope

**Current prototype content** is limited to the 560×560 m city grid, its current landmarks (Crawford Bazaar, Neon Mahal, Filmistan, the prototype railway segment) and the existing ghat-road spline ending near X=1,650, Z=300.

The current terrain mesh bounds are approximately 2.308×2.4 km (about 5.54 km² of terrain coverage), not a completed 120 km² world. The master map intentionally draws future districts and corridors as dashed/soft overlays. They are geographic commitments for future production, not claims that those areas are already walkable or drivable. Click-to-route is enabled only in the existing city grid and near the current ghat-road spline.

A 120 km² implementation will require chunked terrain/building streaming, distance-based LOD, traffic/NPC simulation budgets, airport/industrial set-piece streaming and route-graph expansion. Do not create the whole region as one dense scene.

## Production order — geography before assets

1. **Lock this coordinate plan.** Keep district boundaries and primary road centre-lines stable once mission routes depend on them.
2. **Build macro terrain and coastline.** Establish sea level, coastal shelf, Mumbai/Pune lowlands, Ghats ridgelines, valleys, lakes and dam basins.
3. **Engineer transport.** Build expressway, Azure Link, railway, airport access, ring roads, bridges, tunnels and interchanges before placing buildings.
4. **Block out district parcels.** Street hierarchy, block sizes, parks, plazas, industrial yards, airport plots and village clusters.
5. **Add district architecture.** Apply each district's own building grammar; do not scatter identical skyscrapers across all regions.
6. **Populate life and detail.** Traffic density, transit, pedestrians, shops, signage, vegetation, props, lighting and sound.

## Non-negotiable map rules

- Do not distribute identical road grids across both cities.
- Do not place skyscrapers in every district.
- Keep sea-facing districts oriented toward the coast.
- Separate the port, airports and factories from premium residential zones using credible buffers and freight access.
- Pune must read as more spread-out and inland than Mira Bay.
- Valora Hills must be a real terrain transition, not a green-painted flat strip.
- Keep the expressway curved and grade-separated where appropriate.
- Every district must have a distinctive silhouette, street width, building height range, vegetation and traffic profile.
- All future assets must be placed after the roads, terrain and district footprints are approved.
