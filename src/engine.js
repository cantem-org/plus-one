// The rules. No drawing, no sound, no clock of its own: everything moves through step(s, dt).
// Units: `made` = dots ever made. `free` = dots you can still spend. Nothing ever disappears from the picture.

export const MILLION = 1e6;            // one dot of the next level
export const HAND = 0, TOOL = 1, IT = 2; // who made a dot

// Things you can buy. `only` = the machine will never press this one, whatever happens.
export const ITEMS = {
  hammer:     { base: 12,    grow: 2.1,  show: s => s.made >= 8 },
  wheel:      { base: 20,    grow: 1.18, show: s => s.made >= 14 },
  engine:     { base: 280,   grow: 1.2,  show: s => s.made >= 140 },
  program:    { base: 1500,  grow: 4.2,  show: s => s.made >= 700 },
  apprentice: { base: 6000,  once: true, only: true, show: s => s.made >= 2400 },
  faster:     { base: 7000,  grow: 2.7,  show: s => s.learned },
  another:    { base: 10000, grow: 3.1,  show: s => s.learned },
  watch:      { base: 16000, once: true, only: true, show: s => s.learned && s.faster + s.another >= 1 },
  buys:       { base: 90000, once: true, only: true, show: s => s.watch && (s.beaten >= 3 || s.watchT > 30) },
  ideas:      { base: 1.6e6, once: true, only: true, show: s => s.buys && s.made >= 3e5 },
};
export const KEYS = Object.keys(ITEMS);

export function fresh() {
  return {
    v: 1, act: 1, t: 0,
    made: 0, free: 0, by: [0, 0, 0],
    presses: 0, times: [],             // when you pressed, in seconds. The machine learns from this and so does the ending.
    firstWait: 0,                      // how long you looked at the button before you pressed it
    hammer: 0, wheel: 0, engine: 0, program: 0, apprentice: 0, faster: 0, another: 0, watch: 0, buys: 0, ideas: 0,
    lessons: 0, error: 1, learned: false, beaten: 0, watchT: 0,
    acc: [0, 0, 0],
    // act 4 and later live on a log scale
    L: 0, target: 0, idea: 0, waited: 0, waitedIt: 0, blind: 0, read: 0, answer: null,
    folds: 0,
  };
}

export const cost = (s, k) => Math.ceil(ITEMS[k].base * (ITEMS[k].once ? 1 : Math.pow(ITEMS[k].grow, s[k])));
export const visible = (s, k) => !(ITEMS[k].once && s[k]) && ITEMS[k].show(s);
export const canBuy = (s, k) => s.act < 4 && visible(s, k) && s.free >= cost(s, k);

export const power = s => (1 + s.hammer) * Math.pow(2, s.program);
export const toolRate = s => (s.wheel + s.engine * 14) * Math.pow(2, s.program);
export const cursors = s => (s.apprentice ? Math.pow(2, s.another) : 0);

// Your own rhythm, as the machine sees it: the gaps between your last presses, long breaks removed.
export function gaps(s) {
  const a = s.times, g = [];
  for (let i = Math.max(1, a.length - 80); i < a.length; i++) { const d = a[i] - a[i - 1]; if (d < 1.2) g.push(d); }
  return g.length ? g : [0.25];
}
export const meanGap = s => { const g = gaps(s); return Math.min(0.6, Math.max(0.09, g.reduce((a, b) => a + b, 0) / g.length)); };
export const itPace = s => (s.learned ? s.pace * Math.pow(2, s.faster) : 0); // presses per second, one cursor
export const itRate = s => itPace(s) * cursors(s) * power(s);

export function add(s, n, who) { s.made += n; s.free += n; s.by[who] += n; if (s.made > 0) s.L = Math.log10(s.made); }

export function press(s, now) {
  if (!s.presses) s.firstWait = now;
  s.presses++; if (s.times.length < 6000) s.times.push(+now.toFixed(3));
  if (s.act < 4) { add(s, 1, HAND); const p = power(s); if (p > 1) add(s, p - 1, TOOL); }
  if (s.apprentice && !s.learned) lesson(s, 1);
}
// One press by the machine while it is still learning.
export function itPress(s) { add(s, power(s), IT); }
export function lesson(s, w) {
  s.lessons += w; s.error = Math.exp(-s.lessons / 23);
  if (s.error < 0.055 && !s.learned) { s.learned = true; s.pace = 1 / meanGap(s); s.act = 3; }
}

export function buy(s, k) {
  if (!canBuy(s, k)) return false;
  s.free -= cost(s, k); s[k]++;
  if (k === 'apprentice') { s.act = 3; }
  if (k === 'ideas') { s.act = 4; s.L = Math.log10(s.made); s.target = s.L; }
  return true;
}
// What a careful buyer would do: the best payback, waiting included. Returns null while it is worth saving up.
export function bestBuy(s, hand = 0, patience = 15) {
  const inc = z => toolRate(z) + itRate(z) + hand * power(z), now = Math.max(.1, inc(s)); let best = null, low = Infinity;
  for (const k of ['faster', 'another', 'program', 'engine', 'hammer', 'wheel']) {
    if (!visible(s, k)) continue; const c = cost(s, k), wait = Math.max(0, c - s.free) / now; if (wait > patience) continue;
    const v = c / Math.max(1e-6, inc({ ...s, [k]: s[k] + 1 }) - now) + wait; if (v < low) { low = v; best = k; }
  }
  return best && canBuy(s, best) ? best : null;
}
export const waitFor = (s, k, hand = 0) => Math.max(0, cost(s, k) - s.free) / Math.max(.1, toolRate(s) + itRate(s) + hand * power(s));

// Returns how many whole dots appeared, by maker.
export function step(s, dt) {
  s.t += dt; const out = [0, 0, 0];
  if (s.watch && !s.buys) s.watchT += dt;
  if (s.act < 4) {
    s.acc[TOOL] += toolRate(s) * dt; s.acc[IT] += itRate(s) * dt;
    for (const w of [TOOL, IT]) { const n = Math.floor(s.acc[w]); if (n > 0) { s.acc[w] -= n; add(s, n, w); out[w] = n; } }
  } else if (s.L < s.target) {
    // It could go on. It waits for you: every idea runs dry in about two seconds.
    s.L += (s.target - s.L) * (1 - Math.exp(-dt * 1.9)); s.made = Math.pow(10, Math.min(300, s.L));
  }
  return out;
}
