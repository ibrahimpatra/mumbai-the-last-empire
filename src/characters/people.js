// One place that creates people. Uses the real 3D models when they loaded, otherwise the built-in blocky rig.
import { makeChar, SKINS } from './rig.js';
import { makeActor, hasModels, models, MEN, WOMEN } from './actor.js';

function pick(female, seed) {
  const list = (female ? WOMEN : MEN).filter((k) => models[k]);
  return list.length ? list[seed % list.length] : (seed % 2 ? 'worker' : 'businessman');
}
// role: 'hero' | 'npc'.  opts: {seed, shirt, pants, hair, skin, female, dress}
export function makePerson(role, opts = {}) {
  const seed = opts.seed ?? 0;
  if (hasModels()) {
    const a = role === 'hero' ? makeActor('aarav', { seed }) : makeActor(pick(opts.female, seed), { seed });
    if (a) return a;
  }
  return makeChar(opts.shirt ?? 0x2f5d9e, opts.pants ?? 0x2b2f3a, opts.hair ?? 0x151515, { skin: opts.skin ?? SKINS[seed % SKINS.length], female: opts.female, dress: opts.dress });
}
