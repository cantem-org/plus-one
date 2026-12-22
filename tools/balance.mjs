// A patient but human bot plays acts 1 to 3 with no picture. Prints when things happen.
import * as E from '../src/engine.js';
const run = (cps, lazy, react) => {
  const s = E.fresh(), dt = 1 / 60, log = []; let next = 2.5, look = 0, seen = {}; const mark = (m) => log.push([s.t.toFixed(0).padStart(4), m, Math.round(s.made)]);
  let tapIt = 0;
  while (s.act < 4 && s.t < 3000) {
    E.step(s, dt);
    if (s.t >= next) { E.press(s, s.t); const tired = s.act === 1 || !s.wheel ? 1 : s.act < 3 ? lazy : s.learned ? lazy * .6 : 1; next = s.t + (1 / (cps * tired)) * (.7 + .6 * Math.random()); }
    if (s.apprentice && !s.learned && s.t > tapIt) { tapIt = s.t + .9; if (Math.random() > s.error) E.itPress(s); E.lesson(s, .25); }
    for (const k of E.KEYS) if (!seen[k] && E.visible(s, k)) { seen[k] = 1; mark('  see ' + k); }
    if (s.learned && !seen.l) { seen.l = 1; mark('LEARNED pace ' + s.pace.toFixed(1)); }
    if (s.made >= 1e6 && !seen.f) { seen.f = 1; mark('FOLD'); }
    if (s.t > look) {
      look = s.t + react; let k = null;
      for (const o of ['ideas', 'buys', 'watch', 'apprentice']) if (E.canBuy(s, o)) k = o;
      const goal = ['apprentice', 'watch', 'buys', 'ideas'].find(o => E.visible(s, o)), hand = cps * (s.act < 3 ? lazy : lazy * .6);
      if (!k && !(goal && E.waitFor(s, goal, hand) < 12)) k = E.bestBuy(s, hand);
      if (k) { const fl = s[k] === 0; E.buy(s, k); if (s.watch) s.beaten++; if (fl || E.ITEMS[k].once) mark(k); }
    }
  }
  return { log, s };
};
const v = process.argv[2] === 'v';
for (const [n, a] of Object.entries({ keen: [7, .8, .7], normal: [5, .5, 1.4], slow: [3.5, .3, 2.5] })) {
  const { log, s } = run(...a); console.log(`\n${n}: act 4 at ${(s.t / 60).toFixed(1)} min, ${s.presses} presses, h${s.hammer} w${s.wheel} e${s.engine} p${s.program} f${s.faster} a${s.another}, tools ${Math.round(E.toolRate(s))}/s it ${Math.round(E.itRate(s))}/s`);
  if (v || n === 'normal') console.log(log.map(l => l.join('  ')).join('\n'));
}
