// Master geographical blueprint for the fictional Mumbai–Pune open world.
// Coordinates are metres in the existing Three.js X/Z plane (north = negative Z).
// This is a 120 km² planning envelope; districts marked "planned" are not yet playable.
export const MASTER_MAP = Object.freeze({
  title: 'PROJECT WESTERN CORRIDOR',
  extent: { x0: -1500, x1: 10500, z0: -2500, z1: 7500 },
  metresPerUnit: 1,
  plannedAreaKm2: 120,
  currentPlayable: [
    { id: 'mumbai-prototype-grid', name: 'Existing Mumbai prototype grid', bounds: [0, 0, 560, 560] },
    { id: 'existing-ghat-road', name: 'Existing ghat-road segment', path: 'ghat' },
  ],
  regions: [
    { id: 'mira-bay', name: 'MIRA BAY', subtitle: 'Mumbai-inspired coastal metropolis', bounds: [-100, -2350, 3700, 2200], fill: '#b9a58a' },
    { id: 'valora-hills', name: 'VALORA HILLS', subtitle: 'Western Ghats · Lonavala-inspired', bounds: [3500, -2200, 7700, 2450], fill: '#819a76' },
    { id: 'deccan-city', name: 'DECCAN CITY', subtitle: 'Pune-inspired inland metropolis', bounds: [7550, -2350, 10500, 2200], fill: '#bdad91' },
    { id: 'rural-belt', name: 'RURAL WESTERN MAHARASHTRA', subtitle: 'Villages · farms · reservoirs', bounds: [1800, 2350, 10500, 7500], fill: '#c4bd91' },
  ],
  districts: [
    { id: 'crown-promenade', name: 'Crown Promenade', city: 'Mira Bay', inspiration: 'Marine Drive · Queen’s Necklace', bounds: [-40, 650, 760, 1900], kind: 'coast', color: '#4b8b9a' },
    { id: 'fort-quarter', name: 'Fort Quarter', city: 'Mira Bay', inspiration: 'Fort · Colaba', bounds: [650, -350, 1550, 720], kind: 'heritage', color: '#ba9066' },
    { id: 'palm-crest', name: 'Palm Crest', city: 'Mira Bay', inspiration: 'Bandra · Pali Hill · Juhu', bounds: [650, 900, 1800, 2050], kind: 'residential', color: '#77966b' },
    { id: 'meridian-square', name: 'Meridian Square', city: 'Mira Bay', inspiration: 'BKC · Nariman Point', bounds: [1550, -450, 2850, 650], kind: 'business', color: '#7796a8' },
    { id: 'shantinagar', name: 'Shantinagar', city: 'Mira Bay', inspiration: 'Central Mumbai · chawls', bounds: [1800, 700, 2920, 1850], kind: 'dense', color: '#b47a62' },
    { id: 'eastport', name: 'Eastport', city: 'Mira Bay', inspiration: 'Eastern docks · industrial belt', bounds: [2920, -250, 3700, 1900], kind: 'industrial', color: '#8b8980' },
    { id: 'mira-airport', name: 'Mira International Airport', city: 'Mira Bay', inspiration: 'Major international hub', bounds: [800, -2250, 2850, -1300], kind: 'airport', color: '#7d91a0' },

    { id: 'silverpeak', name: 'Silverpeak', city: 'Valora Hills', inspiration: 'Mountain resorts', bounds: [3950, -1900, 5250, -850], kind: 'resort', color: '#a6b28b' },
    { id: 'mistwood', name: 'Mistwood', city: 'Valora Hills', inspiration: 'Forest valleys', bounds: [3650, -700, 5350, 850], kind: 'forest', color: '#5f8668' },
    { id: 'lakehaven', name: 'Lakehaven', city: 'Valora Hills', inspiration: 'Lake · dam · hillside stays', bounds: [5350, -1750, 6750, -350], kind: 'lake', color: '#5793a8' },
    { id: 'highland-market', name: 'Highland Market', city: 'Valora Hills', inspiration: 'Ghat town · roadside bazaars', bounds: [6200, -250, 7550, 850], kind: 'town', color: '#c09a68' },
    { id: 'eagle-ridge', name: 'Eagle Ridge', city: 'Valora Hills', inspiration: 'Viewpoints · ridge roads', bounds: [4650, 1000, 6000, 2350], kind: 'viewpoint', color: '#778b66' },
    { id: 'green-valley', name: 'Green Valley', city: 'Valora Hills', inspiration: 'Farms · small villages', bounds: [6000, 1050, 7700, 2450], kind: 'rural', color: '#9aab79' },

    { id: 'heritage-peth', name: 'Heritage Peth', city: 'Deccan City', inspiration: 'Old Pune · wada streets', bounds: [7650, -900, 8800, 200], kind: 'heritage', color: '#b98d65' },
    { id: 'silicon-gardens', name: 'Silicon Gardens', city: 'Deccan City', inspiration: 'Hinjewadi · IT campuses', bounds: [8800, -600, 10350, 600], kind: 'business', color: '#7899ad' },
    { id: 'emerald-enclave', name: 'Emerald Enclave', city: 'Deccan City', inspiration: 'Koregaon Park · Kalyani Nagar', bounds: [8650, 650, 10250, 1850], kind: 'residential', color: '#78966f' },
    { id: 'scholars-quarter', name: 'Scholar’s Quarter', city: 'Deccan City', inspiration: 'University · student district', bounds: [7650, 850, 8700, 1850], kind: 'education', color: '#b7a66f' },
    { id: 'ironworks-estate', name: 'Ironworks Estate', city: 'Deccan City', inspiration: 'Manufacturing · freight yards', bounds: [9850, -500, 10500, 850], kind: 'industrial', color: '#8d8982' },
    { id: 'deccan-airport', name: 'Deccan Gateway Airport', city: 'Deccan City', inspiration: 'Regional airport', bounds: [7950, -2250, 10150, -1450], kind: 'airport', color: '#7d91a0' },
  ],
  roads: [
    { id: 'western-corridor', name: 'Western Corridor Expressway', kind: 'expressway', status: 'planned', points: [[1650,300],[2150,470],[2750,570],[3350,430],[3900,80],[4350,-420],[4850,-760],[5350,-660],[5850,-240],[6300,310],[6850,590],[7350,470],[7900,220],[8500,160]] },
    { id: 'azure-link', name: 'Azure Link', kind: 'bridge', status: 'planned', points: [[360,520],[190,410],[-120,300],[-470,280],[-790,430],[-1030,690],[-1160,970]] },
    { id: 'mira-ring', name: 'Mira Bay orbital arterial', kind: 'arterial', status: 'planned', points: [[250,-1100],[1150,-1250],[2550,-950],[3250,50],[3150,1250],[2150,2100],[850,2050],[180,1500],[-80,800],[250,-1100]] },
    { id: 'deccan-ring', name: 'Deccan City ring road', kind: 'arterial', status: 'planned', points: [[7800,-1150],[9000,-1250],[10250,-650],[10300,1050],[9300,2050],[7900,1700],[7550,350],[7800,-1150]] },
    { id: 'pune-approach', name: 'Deccan City approach', kind: 'arterial', status: 'planned', points: [[8500,160],[8800,450],[9300,750],[9900,1050]] },
  ],
  railways: [
    { id: 'mumbai-local', name: 'Mira Bay suburban rail', status: 'planned', points: [[300,-30],[420,-430],[650,-750],[950,-820],[1300,-540],[1600,-150],[1900,450],[2300,950],[2650,1450]] },
    { id: 'western-intercity', name: 'Western Ghats intercity rail', status: 'planned', points: [[2650,-500],[3400,-820],[4250,-1050],[5100,-1150],[5950,-850],[6800,-500],[7550,-350],[8300,-450]] },
  ],
  airports: [
    { id: 'mira-airport-runway', name: 'Mira International Airport', bounds: [1050,-1950,2650,-1850], heading: 'east-west', status: 'planned' },
    { id: 'deccan-airport-runway', name: 'Deccan Gateway Airport', bounds: [8150,-1930,9850,-1830], heading: 'east-west', status: 'planned' },
  ],
  lakes: [
    { id: 'lakehaven-lake', name: 'Lakehaven Reservoir', center: [6100,-1150], radius: [430,270] },
    { id: 'green-valley-dam', name: 'Green Valley Dam', center: [7100,2050], radius: [300,160] },
  ],
  liveLandmarks: [
    { name: 'Crawford Bazaar', x: 175, z: 105, kind: 'market' },
    { name: 'Neon Mahal', x: 258, z: 231, kind: 'club' },
    { name: 'Filmistan Backlot', x: 297, z: 241, kind: 'studio' },
    { name: 'Mumbai Central (prototype)', x: 300, z: -19, kind: 'rail' },
    { name: 'Skyline Point', x: 1650, z: 300, kind: 'viewpoint' },
  ],
});
