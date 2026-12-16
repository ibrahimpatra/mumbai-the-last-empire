// node tools/convert-run.cjs  (needs the dev server on :5199 and `npm i -g playwright`)
const { chromium } = require('playwright'); const fs = require('fs');
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage(); p.on('pageerror', (e) => console.log('ERR', e.message)); p.on('console', (m) => { if (m.type() === 'error') console.log('console', m.text().slice(0, 200)); });
  await p.goto('http://localhost:5199/tools/convert.html'); await p.waitForFunction(() => window.ready);
  const A = (n) => '/source-assets/animations/' + n + '.fbx';
  const r = await p.evaluate(([c, a]) => window.convert(c, a), ['/source-assets/characters/aarav.fbx', { idle: A('idle'), walk: A('walk'), run: A('run'), jump: A('jump'), sit: A('sit'), greet: A('greet'), die: A('die'), swim: A('swim') }]);
  console.log(r.log.join('\n'), '\n', r.clips.join(', '), '\n bytes', r.bytes);
  fs.writeFileSync(process.argv[2], Buffer.from(r.b64, 'base64')); await b.close();
})();
