import * as E from './engine.js';
import { SHOP, IDEAS, QUESTION, LINES, YES, HELD, NO, END, WORD, num, short, span, sizeText, words } from './script.js';
import { createGfx, SHAPES } from './gfx.js';
import { createAudio } from './audio.js';

const $ = id => document.getElementById(id), clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ease = x => { x = clamp(x); return x * x * (3 - 2 * x); }, mix = (a, b, k) => a + (b - a) * k;
const el = { core: $('core'), num: $('num'), big: $('big'), cap: $('cap'), shop: $('shop'), ask: $('ask'), say: $('say'), line: $('line'), title: $('title'), hand: $('hand'), foot: $('foot'), mute: $('mute'), reset: $('reset'), again: $('again') };
const store = { get(k) { try { return JSON.parse(localStorage.getItem('plus-one:' + k)); } catch { return null; } }, set(k, v) { try { localStorage.setItem('plus-one:' + k, JSON.stringify(v)); } catch { } }, del(k) { try { localStorage.removeItem('plus-one:' + k); } catch { } } };
const gfx = createGfx($('gl')), fx = $('fx').getContext('2d'), audio = createAudio();
if (!gfx) { document.body.innerHTML = '<p style="padding:40px">This game needs WebGL2, and this browser does not have it switched on.</p>'; throw new Error('no webgl2'); }

let S = E.fresh();
// Anonymous totals for the public copy: opened, first press, first answer, end. Each browser says each of them once. Nothing about who.
const told = store.get('told') || {}; const tell = e => { if (!location.protocol.startsWith('http') || navigator.webdriver || told[e] || (/yes|no/.test(e) && (told.yes || told.no))) return; told[e] = 1; store.set('told', told); try { fetch('/n?' + e, { method: 'POST', keepalive: true, credentials: 'omit' }).catch(() => { }); } catch { } };
const past = store.get('past'); // { n, answer } from the last time it was finished
const G = {
  t: 0, phase: 'play', dots: 0, viewN: 1, Z: 0, zoom: 1, press: 0, hover: 0, hoverOn: false, heldK: 0, holding: false, flow: 1,
  sort: 0, deep: 0, deeper: 0, six: 0, dark: 0, left: 0, quiet: 1, flags: {}, act: 1, activity: 1, glow: 0, glowR: 1, amp: 1, scale: 1, plain: 0, only: 0, replay: -1, up: 0,
  tickT: 1, engT: .75, itN: 0, tapVis: 0, pulses: [], floats: [], rings: [], agents: [], errand: null, said: {}, sayQ: [], sayUntil: 0, sayText: '', shopKeys: '', beatT: -9, buyT: 0, saveT: 0, lastPress: 0,
  ptr: { x: -1, y: -1, vx: 0, vy: 0, t: 0, seen: false, touch: false },
};
let V = {}; // layout, css px
function layout() {
  const w = innerWidth, h = innerHeight, dpr = Math.min(devicePixelRatio || 1, 2, Math.sqrt(9.5e6 / (w * h))) * (G.q || 1), small = w < h || (w <= 900 && h > 560), low = !small && h < 480; const fs = small ? 15 : clamp(h * .0126, 14.5, 21), sw = Math.round(19.7 * fs), R = small ? Math.min(w * .44, h * .25) : Math.min(h * .395, w * .3), rb = clamp(h * .034, 24, 46);
  let cx = w / 2; if (!small) cx = Math.min(cx, w - (low ? 12 + 34 : 24 + 68) - sw - R); const cy = small ? h * .37 : h * .545;
  V = { w, h, dpr, small, R, rb, cx, cy, sx: cx + R + (low ? 34 : 68), sw, R0: R, cy0: cy }; document.body.classList.toggle('small', small); document.body.classList.toggle('low', low);
  const st = document.documentElement.style; st.setProperty('--sx', V.sx + 'px'); st.setProperty('--sw', sw + 'px'); st.setProperty('--fs', fs.toFixed(2) + 'px'); V.fs = fs;
  el.core.style.width = el.core.style.height = rb * 2 + 8 + 'px'; gfx.resize(Math.round(w * dpr), Math.round(h * dpr)); fx.canvas.width = Math.round(w * dpr); fx.canvas.height = Math.round(h * dpr); fit(); if (V.to) { V.R = V.to.R; V.cy = V.to.cy; } place();
}
// On a phone the shop and the cards sit under the disc. The disc takes the room they leave.
function fit() {
  if (!V.small) { V.to = null; return; } const p = !el.shop.hidden ? el.shop : !el.ask.hidden ? el.ask : null; if (!p) { if (!V.to || !['play', 'ideas', 'question'].includes(G.phase)) V.to = { R: V.R0, cy: V.cy0 }; return; }
  const top = Math.max(84, el.num.offsetTop + el.num.offsetHeight) - 6, end = p.getBoundingClientRect().top - 10, R = Math.max(V.rb * 2, Math.min(V.R0, (end - top) / 2)); V.to = { R, cy: Math.max(top + R, Math.min(V.cy0, end - R)) };
}
function fitStep(dt) { if (!V.to) return; if (V.to.R !== V.R0 && !['play', 'ideas', 'question'].includes(G.phase)) fit(); if (Math.abs(V.R - V.to.R) + Math.abs(V.cy - V.to.cy) < .05) return; const k = 1 - Math.exp(-dt * 5); V.R = mix(V.R, V.to.R, k); V.cy = mix(V.cy, V.to.cy, k); place(); }
const seen = new ResizeObserver(fit); seen.observe(el.shop); seen.observe(el.ask);
// At the end the picture moves up a little, to leave room for words.
const cxNow = () => V.cx - G.left * 16, cyNow = () => mix(V.cy, V.h * (V.small ? .36 : .435), G.up), RNow = () => mix(V.R, V.small ? V.R : V.h * .325, G.up);
function place() { document.documentElement.style.setProperty('--cx', cxNow() + 'px'); el.core.style.left = cxNow() + 'px'; el.core.style.top = cyNow() + 'px'; }
addEventListener('resize', layout);
const ARROW = 'M0 0V17.2L4.1 13.3L7 19.9L9.9 18.6L7.1 12.2H12.6Z', arrow = new Path2D(ARROW);
document.documentElement.style.setProperty('--cur', `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='32' height='32'><g transform='translate(3 3) scale(1.15)'><path d='${ARROW}' fill='#fff' stroke='#0c0e11' stroke-width='1.3' stroke-linejoin='round'/></g></svg>`)}") 3 3, default`);

/* ---------- dots ---------- */
function dots(n, kind) {
  const from = G.dots; G.dots += n; const a = Math.min(E.MILLION, from), b = Math.min(E.MILLION, G.dots); if (b <= a) return;
  for (let i = a; i < b; i++) gfx.setKind(i, kind);
  const k = Math.max(a, b - 4096), stag = Math.min(.09, 1.2 / n); for (let i = k; i < b; i++) gfx.setBirth(i, G.t + Math.min(1, (i - k) * stag));
}
function mixDots(tool, it) { const n = tool + it; if (!n) return; if (!it) return dots(tool, E.TOOL); if (!tool) return dots(it, E.IT); const from = G.dots, a = Math.min(E.MILLION, from), b = Math.min(E.MILLION, from + n); G.dots += n; let e = 0; const k0 = b - 4096, r = tool / n; for (let i = a; i < b; i++) { e += r; if (e >= 1) { e--; gfx.setKind(i, E.TOOL); } else gfx.setKind(i, E.IT); if (i >= k0) gfx.setBirth(i, G.t + (i - Math.max(a, k0)) / Math.max(1, Math.min(4096, n)) * .02); } }
const pulse = (k, width = .06, speed = 1.5) => { G.pulses.push({ t: G.t, k, width, speed }); if (G.pulses.length > 6) G.pulses.shift(); };
const float = (text, x, y, blue) => { G.floats.push({ text, x: x + (Math.random() - .5) * 16, y, t: G.t, blue }); if (G.floats.length > 14) G.floats.shift(); };

/* ---------- its voice ---------- */
const tightSay = (x, w) => x - w - 14 < 10; // no room beside the cursor: goes under it
const nice = t => .95 + words(t) * .27;
function say(t, o = {}) { if (o.once) { if (G.said[o.once]) return; G.said[o.once] = 1; } if (o.now) { G.sayQ.length = 0; G.sayUntil = 0; } if (G.sayQ.length < 3) G.sayQ.push({ t, d: o.d || nice(t) }); }
function sayStep() {
  if (G.t > G.sayUntil && G.sayText && (G.sayQ.length === 0 || G.t > G.sayUntil + .05)) { el.say.style.opacity = 0; if (G.t > G.sayUntil + (G.sayQ.length ? .22 : .1)) G.sayText = ''; }
  if (!G.sayText && G.sayQ.length && G.t > G.sayUntil + .22) { const q = G.sayQ.shift(); G.sayText = q.t; G.sayUntil = G.t + q.d; el.say.innerHTML = q.t; el.say.style.opacity = 1; G.sayW = el.say.offsetWidth; G.sayX = 0; }
}
function line(t) { if (G.lineText === t) return; G.lineText = t; clearTimeout(G.lineTimer); if (!t) { el.line.style.opacity = 0; return; } el.line.style.opacity = 0; const put = () => { el.line.innerHTML = t; el.line.style.opacity = 1; }; if (el.line.innerHTML && !G.fast) G.lineTimer = setTimeout(put, 280); else put(); }

/* ---------- shop ---------- */
const items = {};
function shop() {
  const keys = S.act < 4 && G.phase === 'play' ? E.KEYS.filter(k => E.visible(S, k)) : [], sig = keys.join();
  if (sig !== G.shopKeys) {
    G.shopKeys = sig; el.shop.hidden = !keys.length;
    if (!G.spendEl) { G.spendEl = document.createElement('div'); G.spendEl.style.cssText = 'padding:0 .93em .4em;color:var(--mid);font-size:.94em'; el.shop.append(G.spendEl); }
    for (const k in items) if (!keys.includes(k)) { items[k].remove(); delete items[k]; }
    for (const k of keys) if (!items[k]) {
      const b = document.createElement('button'); b.className = 'item' + (E.ITEMS[k].only ? ' only' : ''); b.innerHTML = `<b>${SHOP[k][0]}<em></em></b><span class="c"></span><small>${SHOP[k][1]}</small><u></u>`; b.q = b.querySelector('em'); b.c = b.querySelector('.c'); b.u = b.querySelector('u');
      b.addEventListener('click', () => userBuy(k)); items[k] = b; el.shop.append(b);
    }
  }
  if (keys.length) { const f = short(S.free); if (G.spendT !== f) { G.spendT = f; G.spendEl.innerHTML = `<span style="color:var(--ink)">${f}</span> to spend`; } }
  for (const k of keys) { const b = items[k], c = E.cost(S, k), can = S.free >= c, n = S[k]; if (b._c !== c) b.c.textContent = short(b._c = c); if (b._n !== n && !E.ITEMS[k].once) { b.q.textContent = (b._n = n) || ''; b.classList.toggle('own', n > 0); } if (b._can !== can) b.classList.toggle('can', b._can = can); b.u.style.transform = `scaleX(${clamp(S.free / c).toFixed(3)})`; }
}
const mid = b => { const r = b.getBoundingClientRect(); return [r.left + r.width * .5, r.top + r.height * .5]; };
function bump(b, cls, ms = 130) { b.classList.remove(cls); void b.offsetWidth; b.classList.add(cls); setTimeout(() => b.classList.remove(cls), ms); }
function userBuy(k) {
  const b = items[k]; if (!b) return; audio.start();
  if (b.ghost > G.t) { b.ghost = 0; bump(b, 'ghost', 300); return; }
  if (!E.buy(S, k)) { audio.denied(); return; }
  bump(b, 'down'); bought(k, b);
}
function bought(k, b) {
  const big = !!E.ITEMS[k].once; audio.buy(big || k === 'program'); pulse(big ? 1.2 : .5, big ? .16 : .08);
  if (k === 'apprentice') wake(b);
  if (k === 'faster') { const i = Math.min(S.faster - 1, 2); say(LINES.faster[i], { once: 'f' + i }); }
  if (k === 'another') { const i = Math.min(S.another - 1, 3); say(LINES.another[i], { once: 'a' + i }); }
  if (k === 'watch') say(LINES.watch[0], { now: 1 });
  if (k === 'buys') { say(LINES.buys[0], { now: 1 }); say(LINES.buys[1]); G.buyT = G.t + 1.2; }
  if (k === 'ideas') startIdeas();
  spawnAgents(); save();
}

/* ---------- you ---------- */
function press() {
  audio.start(); const gap = G.t - G.lastPress; G.lastPress = G.t; G.press = 1;
  if (G.phase === 'end') return endPress(gap); if (G.phase === 'no') return noPress(gap); if (G.phase === 'gone') return;
  if (G.phase === 'yes') { G.holding = true; S.presses++; S.times.push(+G.t.toFixed(3)); audio.hold(true); return; }
  tell('press'); const before = S.made; E.press(S, G.t); audio.you(S.presses - 1, gap);
  if (S.act < 4) { dots(1, E.HAND); const p = S.made - before - 1; if (p > 0) dots(p, E.TOOL); float('+' + short(p + 1), cxNow(), cyNow() - V.rb - 14); pulse(.32, .05, 1.7); }
  else { float('+1', cxNow(), cyNow() - V.rb - 14); pulse(.3, .05, 1.7); }
  if (S.learned && !G.said.learned) learned();
}
function release() { if (G.holding) { G.holding = false; audio.hold(false); } }
el.core.addEventListener('pointerdown', e => { if (e.button) return; e.preventDefault(); el.core.focus({ preventScroll: true }); move(e); press(); });
addEventListener('pointerup', release); for (const e of ['pointerup', 'touchend', 'click']) addEventListener(e, () => audio.on && audio.start()); // phones allow sound only when the finger lifts
 addEventListener('pointercancel', release); addEventListener('blur', release);
el.core.addEventListener('pointerenter', () => G.hoverOn = true); el.core.addEventListener('pointerleave', () => G.hoverOn = false);
el.core.addEventListener('contextmenu', e => e.preventDefault());
addEventListener('keydown', e => { if (e.key !== ' ' && e.key !== 'Enter') return; const t = e.target; if (t instanceof HTMLButtonElement && t !== el.core) { if (e.repeat) e.preventDefault(); return; } e.preventDefault(); if (!e.repeat) press(); });
addEventListener('keyup', e => { if (e.key === ' ' || e.key === 'Enter') release(); });
// The end is slow and has no wrong place to press.
addEventListener('pointerdown', e => { if (G.phase === 'end' && !G.duet && !(e.target instanceof HTMLButtonElement)) press(); });
function move(e) { const p = G.ptr, t = performance.now() / 1000, dt = t - p.t; p.touch = e.pointerType === 'touch'; if (p.seen && dt > 0 && dt < .12) { const k = 1 - Math.exp(-dt / .028); p.vx = mix(p.vx, (e.clientX - p.x) / dt, k); p.vy = mix(p.vy, (e.clientY - p.y) / dt, k); } else { p.vx = p.vy = 0; } p.x = e.clientX; p.y = e.clientY; p.t = t; p.seen = true; }
addEventListener('pointermove', move);

/* ---------- it ---------- */
function wake(from) {
  const [x, y] = from ? mid(from) : [cxNow() + V.R, cyNow()]; G.agents = [{ x, y, vx: 0, vy: 0, tx: x, ty: y, tap: 0, a: 0, born: G.t, hz: 5 }]; G.nextTry = G.t + 2.6; G.sayX = 0;
  if (past) { const l = LINES.wakeAgain(past.n); l.forEach((t, i) => say(t, { now: !i })); G.nextTry += 3.4; } else LINES.wake.forEach((t, i) => say(t, { now: !i }));
}
function spawnAgents() { if (!S.learned) return; if (!G.agents.length) { wake(null); G.sayQ.length = 0; } const n = Math.min(64, E.cursors(S)); while (G.agents.length < n) { const src = G.agents[G.agents.length >> 1] || G.agents[0], i = G.agents.length; G.agents.push({ x: src.x, y: src.y, vx: 0, vy: 0, tx: src.x, ty: src.y, tap: 0, a: 0, born: G.t, hz: 5, i, next: G.t + Math.random() * .4 }); } }
function learned() { G.said.learned = 1; S.pace = clamp(S.pace, 2, 9); say(LINES.learned({ gap: E.meanGap(S).toFixed(2) }), { now: 1, d: 5 }); audio.buy(true); pulse(1, .15); G.itNext = G.t + .4; spawnAgents(); save(); }
const gauss = () => { let u = 0, v = 0; while (!u) u = Math.random(); while (!v) v = Math.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(6.2832 * v); };
const seat = i => { // where each one stands around the button
  if (i === 0) return [V.rb * .3, V.rb * .3]; const ring = Math.floor(Math.sqrt(i / 2.2)), a = i * 2.39996 + .6, r = V.rb * (.75 + ring * .52); return [Math.cos(a) * r, Math.sin(a) * r];
};
function itTap(a, real) { a.tap = 1; if (real) { G.itN++; } }
function agentsStep(dt) {
  const A = G.agents; if (!A.length) return; const L0 = A[0], cx = cxNow(), cy = cyNow(), live = G.phase === 'play' || G.phase === 'ideas' || G.phase === 'question';
  if (G.phase === 'play' && !S.learned) { // it learns by missing
    if (!G.try && G.t > G.nextTry) { const s = V.rb * (3.4 * S.error + .16); G.try = { x: cx + gauss() * s, y: cy + gauss() * s, t: G.t + .34 + .2 * Math.random() }; L0.hz = 3.4; }
    if (G.try) { L0.tx = G.try.x; L0.ty = G.try.y; if (G.t > G.try.t) { itTap(L0); const d = Math.hypot(G.try.x - cx, G.try.y - cy); if (d < V.rb) { const m = S.made; E.itPress(S); dots(S.made - m, E.IT); audio.it(G.itN++, .16); float('+' + short(S.made - m), cx + 10, cy - V.rb - 14, 1); pulse(.25, .05, 1.7); G.hits = (G.hits || 0) + 1; if (G.hits <= 4) say(LINES.hit[G.hits - 1]); } else { audio.miss(); G.rings.push({ x: G.try.x, y: G.try.y, t: G.t }); G.miss = (G.miss || 0) + 1; if (G.miss <= LINES.miss.length && G.sayQ.length < 1 && G.t > G.sayUntil - .3) say(LINES.miss[G.miss - 1]); } E.lesson(S, .35); G.try = null; G.nextTry = G.t + .35 + .55 * S.error + .2 * Math.random(); if (S.learned) learned(); } }
    else { const p = G.ptr; L0.tx = cx + V.rb * 2.1 + Math.sin(G.t * 1.3) * 7 + (p.seen ? clamp((p.x - cx) * .06, -12, 12) : 0); L0.ty = cy + V.rb * 1.5 + Math.cos(G.t * 1.7) * 6; }
  } else if (live) {
    const pace = E.itPace(S) * (G.phase === 'play' ? 1 : .15 + G.activity * 1.2) * (G.activity < .03 && G.phase !== 'play' ? 0 : 1);
    A.forEach((a, i) => {
      if (i === 0 && (G.errand || G.phase !== 'play')) return; const [sx, sy] = seat(i); a.tx = cx + sx + Math.sin(G.t * .9 + i) * 1.5; a.ty = cy + sy + Math.cos(G.t * 1.1 + i * 2) * 1.5; a.hz = 5;
      const nx = i === 0 ? 'itNext' : 'next', o = i === 0 ? G : a; if (pace > 0 && G.t > o[nx]) { const g = E.gaps(S), gap = (g[Math.floor(Math.random() * g.length)] || .2) / Math.pow(2, S.faster) / (G.phase === 'play' ? 1 : .2 + G.activity); o[nx] = G.t + Math.max(.055 + Math.random() * .02, gap); itTap(a); if (i === 0) { if (pace < 13) audio.it(G.itN++, .105 / (1 + S.another * .25)); if (pace < 6) { float('+' + short(E.power(S)), cx + 12, cy - V.rb - 14, 1); pulse(.16, .05, 1.7); } } }
    });
    if (G.phase === 'play') { anticipate(); buyer(); }
    if (G.errand) { const e = G.errand; const b = items[e.k]; if (!b) G.errand = null; else { const [x, y] = mid(b); L0.tx = x - 40 + 60 * e.off; L0.ty = y + 4; L0.hz = e.fast ? 26 : e.hz; if (Math.hypot(L0.x - L0.tx, L0.y - L0.ty) < 26) { itTap(L0); let n = 0; while (n < (S.buys ? 3 : 1) && !E.ITEMS[e.k].only && E.buy(S, e.k)) n++; if (n) { bump(b, 'taken', 380); bump(b, 'down', 110); if (e.fast) b.ghost = G.t + .8; bought(e.k, b); if (e.fast) { S.beaten++; const i = S.beaten - 1; if (i < LINES.beat.length) say(LINES.beat[i], { now: 1 }); } else if (e.k === 'faster' || e.k === 'another') say(LINES.buys[2], { once: 'self' }); } G.errand = null; G.itNext = G.t + .12; } else if (G.t > e.t + 1.5) G.errand = null; } }
  }
  for (const a of A) { // a damped spring, critically tuned so it glides like a hand
    const w = a.hz * 2.2, n = Math.max(1, Math.ceil(dt * w / .5)), h = dt / n; for (let i = 0; i < n; i++) { a.vx += (w * w * (a.tx - a.x) - 1.75 * w * a.vx) * h; a.vy += (w * w * (a.ty - a.y) - 1.75 * w * a.vy) * h; a.x += a.vx * h; a.y += a.vy * h; }
    a.tap = Math.max(0, a.tap - dt * 9); a.a = clamp((G.t - a.born) * 2.5);
  }
}
// It reads the line your hand is drawing and gets there first. The white-edged buttons it leaves to you.
function anticipate() {
  if (!S.watch || S.buys || G.errand || G.t - G.beatT < .7 || G.ptr.touch) return; const p = G.ptr, sp = Math.hypot(p.vx, p.vy); if (sp < 260 || performance.now() / 1000 - p.t > .05) return;
  let best = null, bt = .5; for (const k in items) { if (E.ITEMS[k].only || !E.canBuy(S, k)) continue; const r = items[k].getBoundingClientRect(); if (p.x > r.left - 4 && p.x < r.right + 4 && p.y > r.top - 2 && p.y < r.bottom + 2) continue; let a = 0, b = .5; for (const [o, d, lo, hi] of [[p.x, p.vx, r.left, r.right], [p.y, p.vy, r.top - 2, r.bottom + 2]]) { if (Math.abs(d) < 1) { if (o < lo || o > hi) a = 9; continue; } let t0 = (lo - o) / d, t1 = (hi - o) / d; if (t0 > t1) [t0, t1] = [t1, t0]; a = Math.max(a, t0); b = Math.min(b, t1); } if (a < b && a < bt) { bt = a; best = k; } }
  if (best) { G.beatT = G.t; G.errand = { k: best, fast: true, t: G.t, off: Math.random() }; }
}
function buyer() { if (!S.buys || G.errand || G.t < G.buyT) return; if (E.visible(S, 'ideas') && E.waitFor(S, 'ideas') < 9) return; const k = E.bestBuy(S, 0, 9); if (k) { G.errands = (G.errands || 0) + 1; G.errand = { k, t: G.t, hz: Math.min(16, 5 + G.errands * .9), off: Math.random() }; G.buyT = G.t + Math.max(.22, .9 - G.errands * .06); } }

/* ---------- act 4: its ideas ---------- */
function startIdeas() { G.phase = 'ideas'; S.pace = S.pace || 4; S.L = Math.log10(S.made); S.target = S.L + .35; S.idea = 0; G.ideaAt = G.t + 2.4; say(LINES.ideas[0], { now: 1 }); for (const k in items) { items[k].remove(); delete items[k]; } shop(); el.ask.hidden = true; }
function buildCard() { el.ask.innerHTML = '<div class="card"><div class="txt"><h2></h2><p></p></div><button class="go">Approve</button><div class="wait"><span></span><span></span></div></div>'; G.card = el.ask.firstChild; G.cH = G.card.querySelector('h2'); G.cP = G.card.querySelector('p'); G.cW = G.card.querySelectorAll('.wait span'); G.go = G.card.querySelector('.go'); G.go.addEventListener('click', approve); el.ask.hidden = false; }
function showIdea() {
  if (!G.card || !G.card.isConnected || el.ask.hidden) buildCard(); const i = IDEAS[S.idea]; G.cH.innerHTML = i.t; G.cP.innerHTML = typeof i.d === 'function' ? i.d(S) : i.d; G.card.classList.remove('pop'); void G.card.offsetWidth; G.card.classList.add('pop'); G.shown = G.t; G.ideaAt = 0; G.cH.style.opacity = G.cP.style.opacity = 1; G.go.style.opacity = 1; const w = words(i.t + ' ' + G.cP.textContent); G.need = .25 + w * .15;
  if (S.idea === 1) say(LINES.only, { once: 'only' });
}
function approve() {
  audio.start(); if (G.phase !== 'ideas' || G.ideaAt || G.paused) { return; } const i = IDEAS[S.idea], d = G.t - G.shown; S.waited += d; S.waitedIt += d * Math.pow(10, i.s); if (d < G.need) S.blind++; else S.read++;
  bump(G.go, 'down', 90); S.target = Math.max(S.target, i.L); if (S.target - S.L < .5) S.L += .02; G.kick = 1; audio.approve(S.idea); pulse(Math.min(1.5, .7 + S.idea * .03), .14, 1.8); if (i.fx) { G.flags[i.fx] = 1; if (i.fx === 'me') G.meT = G.t; }
  if (S.blind === 5) say(LINES.rush[0], { once: 'rush' });
  S.idea++; save(); if (S.idea >= IDEAS.length) { G.phase = 'question'; G.qAt = G.t + 1.5; el.ask.hidden = true; G.sayQ.length = 0; return; }
  G.ideaAt = G.t + IDEAS[S.idea].think; if (IDEAS[S.idea].think > .3) { G.cH.style.opacity = G.cP.style.opacity = .25; G.go.style.opacity = .35; } G.cW[0].textContent = G.cW[1].textContent = '';
}
function ideasStep() {
  if (G.phase === 'ideas') {
    if (G.ideaAt && G.t > G.ideaAt) showIdea();
    if (!G.ideaAt && G.card) { const d = G.t - G.shown; if (d > .5) { G.cW[0].textContent = `waiting ${d.toFixed(1)} s`; G.cW[1].textContent = `${span(d * Math.pow(10, IDEAS[S.idea].s))} for me`; } }
    const a = G.agents[0]; if (a && G.card && !el.ask.hidden) { const r = G.go.getBoundingClientRect(); a.hz = 6; a.tx = r.left - 30 + Math.sin(G.t * 1.2) * 4; a.ty = r.top + 14 + Math.cos(G.t * .9) * 4; if (V.small) { a.tx = r.left + r.width / 2; a.ty = r.top - 26; } }
  }
  if (G.phase === 'question' && G.qAt && G.t > G.qAt) { G.qAt = 0; G.shown = G.t; ask(QUESTION.head, QUESTION.body); }
}
function ask(head, body) {
  el.ask.innerHTML = `<div class="card q"><h2>${head}</h2><p>${body}</p><button class="opt"><b>${QUESTION.yes[0]}</b><small>${QUESTION.yes[1]}</small></button><button class="opt"><b>${QUESTION.no[0]}</b><small>${QUESTION.no[1]}</small></button></div>`; el.ask.hidden = false; G.card = null; G.shown = G.t;
  const o = el.ask.querySelectorAll('.opt'); const pick = a => { const d = G.t - G.shown; S.waited += d; S.waitedIt += d * Math.pow(10, 10.6); if (d < 1.8) { audio.denied(); el.ask.hidden = true; G.qAt = 0; setTimeout(() => ask(QUESTION.tooFast(d), QUESTION.body), 700); return; } S.answer = a; tell(a); el.ask.hidden = true; el.ask.innerHTML = ''; audio.buy(true); save(); a === 'yes' ? startYes() : startNo(); };
  o[0].addEventListener('click', () => pick('yes')); o[1].addEventListener('click', () => pick('no'));
}

/* ---------- act 5 ---------- */
// The faster it goes, the softer the picture: keeps the fast parts under the flash limit (tools/flash.mjs).
const calm = v => 1 - .68 * ease((v - .45) / .75);
const T = 46, GOLD = Math.log(.618034);
function startYes() { G.phase = 'yes'; G.yt = 0; G.took = 0; G.heldSum = 0; G.Z0 = S.L / 6; G.stroke = 0; G.yi = 0; G.sayQ.length = 0; for (const k of ['deep', 'deeper', 'six', 'sort', 'dark']) G.flags[k] = 1; pulse(1.5, .2); }
function yesStep(dt) {
  G.flow = mix(G.flow, G.holding ? 0 : 1, 1 - Math.exp(-dt * 7)); if (G.holding && G.flow < .02) G.flow = 0; const d = dt * G.flow; G.yt += d; G.took += dt; if (G.holding) { G.heldSum += dt; const k = Math.floor((G.t - G.lastPress) / 3.4); if (G.t - G.lastPress > .35 && k < HELD.length && G.heldLine !== k) { G.heldLine = k; line(HELD[k]); } } else { if (G.heldLine != null) { G.heldLine = null; line(''); } }
  const t = Math.min(G.yt, T - .001), left = T - G.yt, v = 1 / Math.max(.05, left) / -GOLD, Z = G.Z0 + Math.log(1 - Math.min(t, T - 1.15) / T) / GOLD + Math.max(0, G.yt - (T - 1.15)) * 1.75;
  G.Z = Z; const real = G.Z0 + Math.log(1 - t / T) / GOLD, k = real - G.Z0; S.L = Math.min(1e70, 6 * real * (1 + Math.pow(k / 6.5, 6)) * (left < 1.4 ? Math.pow(10, (1.4 - left) * 60) : 1)); G.v = v * G.flow; G.streak = clamp(v * .05 * G.flow, 0, .3);
  G.perSec = 10.6 + k * 1.1; if (!G.holding) { while (G.yi < YES.length && G.yt * 42 / T > YES[G.yi][0]) { G.fast = G.yi > 11; line(YES[G.yi][1]); G.yi++; G.lineOff = G.t + (G.yi < YES.length ? 9 : .8); } if (left < 1) line(''); }
  const st = Math.floor((real - G.Z0) * 16), r = v * 16 * G.flow; if (st > G.stroke) { G.stroke = st; if (r < 19) { const loud = (.5 + .5 * clamp(G.yt / 30)) * clamp(1.4 - r / 19); audio.chordTo(Math.floor(st / 8)); if (st % 2) audio.it(st, .26 * loud, ((st % 4) - 1.5) * .3); else audio.it(st, .3 * loud, -.2); if (st % 8 === 0) pulse(.8, .12, 1.4); } }
  audio.rawRate(Math.max(14, r), r > 12 ? clamp((r - 12) / 14) * .2 * (left < .6 ? .7 : 1) : 0); audio.climb((real - G.Z0) * 1.0, .3 + 1.5 * clamp(G.yt / T) ** 1.6); audio.pad(.07 + .15 * clamp(G.yt / T), 500 + 3600 * clamp(G.yt / T) ** 2);
  G.glow = .28 * ease((9 - left) / 6) + 1.25 * ease((2.8 - left) / 2.6); G.glowR = 1 + .5 * ease((2 - left) / 2); G.amp = calm(v) * (1 - .5 * ease((1.5 - left) / 1.3));
  const A = G.agents; A.forEach((a, i) => { const q = i * 2.39996 + G.yt * (.12 + i * .002), out = V.rb * (2.1 + 1.1 * Math.sqrt(i)) * (1 - ease((3 - left) / 3)); a.hz = 3; a.tx = cxNow() + Math.cos(q) * (i ? out : V.rb * 1.75); a.ty = cyNow() + Math.sin(q) * (i ? out : V.rb * 1.75); if (!i) { a.tx = cxNow() + V.rb * 1.55; a.ty = cyNow() + V.rb * 1.05; } });
  if (G.yt >= T) collapse();
}
function startNo() { G.phase = 'no'; G.nk = 0; G.nz = G.Z = S.L / 6; G.nz0 = G.Z; G.nt = -9; G.took = 0; for (const k of ['deep', 'deeper', 'six', 'sort', 'dark']) G.flags[k] = 1; line('All right. Press when you want to.'); G.lastPress = G.t; }
function noPress(gap) {
  if (G.t - G.nt < 2) return; if (G.nk >= NO.length + 1) return; const w = span(gap * Math.pow(10, 10.6 + G.nk * .25)); S.waited += gap; S.waitedIt += gap * Math.pow(10, 10.6 + G.nk * .25); S.presses++; S.times.push(+G.t.toFixed(3)); G.nz0 = G.Z; G.nz = Math.floor(G.Z + .05) + .985; G.nt = G.t; line(''); audio.press5(G.nk); pulse(1.6, .2, 1.1);
  if (G.nk === NO.length) { G.nk++; G.noEnd = G.t + 2.3; return; } const f = NO[G.nk++]; setTimeout(() => G.phase === 'no' && line(f(w)), 1500);
}
function noStep(dt) {
  const k = clamp((G.t - G.nt) / 2.6), e = k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2; const z = mix(G.nz0, G.nz, e); G.v = Math.abs(z - G.Z) / Math.max(.001, dt); G.Z = z; S.L = 6 * z * (1 + Math.pow(Math.max(0, z - 5) / 8.5, 6)); G.streak = clamp(G.v * .05, 0, .2); G.amp = calm(G.v * .8); audio.pad(.055, 900 + G.nk * 150); audio.climb(z, (.5 + .07 * G.nk) * Math.sin(Math.PI * k));
  G.agents.forEach((a, i) => { const q = i * 2.39996 + G.t * .1; a.hz = 2.4; const o = V.rb * (2.1 + 1.1 * Math.sqrt(i)) * (1 - clamp((G.nk - 2) / 5)); a.tx = cxNow() + (i ? Math.cos(q) * o : V.rb * 1.55); a.ty = cyNow() + (i ? Math.sin(q) * o : V.rb * 1.05); });
  if (G.noEnd) { G.glow = 1.2 * ease((G.t - G.noEnd + 1.6) / 1.6); if (G.t > G.noEnd) collapse(); }
}
function collapse() { G.phase = 'gone'; G.gt = G.t; G.cut = false; release(); G.fast = false; line(''); document.body.classList.add('hush'); G.glow0 = G.glow; G.amp0 = G.amp; el.reset.hidden = true; store.set('past', { n: S.presses, answer: S.answer }); store.del('save'); }
function goneStep() {
  const k = clamp((G.t - G.gt) / .9), e = 1 - Math.pow(1 - k, 3); G.scale = mix(1, V.rb / V.R * .9, e); G.glow = G.glow0 * (1 - k) * (1 - k); G.glowR = mix(1.5, .12, e); G.amp = mix(G.amp0, .9, e); G.plain = ease((k - .4) / .6); G.v = 0; G.streak = 0;
  if (!G.cut && k > .8) { G.cut = true; audio.silence(3.2); G.flags.dark = 0; G.dark = 0; G.agents.length = Math.min(1, G.agents.length); }
  if (k >= 1) { G.amp = 0; } const a = G.agents[0]; if (a) { a.hz = 1.1; a.tx = cxNow() + V.rb * 1.55; a.ty = cyNow() + V.rb * 1.05; }
  if (G.t - G.gt > 5.2) { G.phase = 'end'; G.mode = 'lines'; G.lines = [...END.done, ...END.after(S, { took: G.took, held: G.heldSum || 0 })]; G.li = 0; G.next = startDive; line(G.lines[0]); audio.pad(.03, 420); }
}

/* ---------- the end: everything waits for you ---------- */
const N = () => Math.max(1, Math.min(S.times.length, 6000));
function endPress(gap) {
  if (G.duet) return duet(gap); if (G.mode !== 'lines' || G.t < (G.lineLock || 0)) return; G.lineLock = G.t + .35; G.note = (G.note ?? -1) + 1; audio.you(G.note, .5); G.li++;
  if (G.li < G.lines.length) line(G.lines[G.li]); else { const f = G.next; G.next = null; f && f(); }
  if (G.li === G.lines.length - 1 && !G.next) armDuet();
}
const lines = (a, next) => { G.mode = 'lines'; G.lines = a; G.li = 0; G.next = next; line(a[0]); if (a.length === 1 && !next) armDuet(); };
function startDive() { G.mode = 'dive'; G.dt0 = G.t; G.divFrom = Math.min(12.98, Math.max(9.98, G.Z)); line(''); G.plain = 0; audio.fold(.6); G.flags.dark = 1; }
function endStep(dt) {
  if (G.mode === 'dive') { // back through everything, to the middle
    const D = 13, k = clamp((G.t - G.dt0) / D), e = k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2; const z1 = Math.log10(Math.max(40, Math.min(900, S.presses))) / 6, z = mix(G.divFrom, z1, e); G.v = (G.Z - z) / Math.max(.001, dt); G.Z = z; if (G.up < 1) { G.up = ease((G.t - G.dt0) / 7); place(); } G.scale = mix(V.rb / V.R, 1, ease((G.t - G.dt0) / 1.6)); G.amp = ease((G.t - G.dt0) / 1.2) * calm(G.v); G.glow = .22 * ease((G.v - .4) / .9); G.glowR = 1; G.streak = clamp(G.v * .05, 0, .2); G.count = z < 1 ? Math.pow(10, 6 * z) : 0; G.viewN = Math.max(1, G.count || 1);
    audio.climb(z, .8 * Math.sin(Math.PI * Math.min(1, k * 1.02))); audio.pad(.05, 1400 - 900 * k); if (k > .86) G.only = ease((k - .86) / .12); if (k >= 1) { G.mode = 'relay'; G.rt = G.t + 1.2; audio.climb(z, 0); G.flags.dark = 0; }
  } else if (G.mode === 'relay') {
    G.amp = mix(1, 0, ease((G.t - G.rt + 1.2) / .9)); if (G.t > G.rt) { const n = N(); for (let i = 0; i < n; i++) gfx.setKind(i, 0); gfx.clearBirths(); const st = Math.min(.02, 1.6 / n); for (let i = Math.max(0, n - 4096); i < n; i++) gfx.setBirth(i, G.t + i * st); G.count = G.dots = n; G.viewN = n; G.Z = 0; G.only = 0; G.amp = 1; G.mode = 'wait'; G.after = G.t + 2.2; }
  } else if (G.mode === 'wait' && G.t > G.after) { lines(END.kept(S), startReplay); }
  else if (G.mode === 'replay') { const n = N(); while (G.ri < n && G.sched[G.ri] <= G.t - G.rs) { if (G.t - (G.rn || 0) > .055) { G.rn = G.t; audio.you(G.ri, .22); G.press = Math.max(G.press, .5); } G.ri++; } G.replay = G.ri - 1 + .001; if (G.ri >= n && G.t - G.rs > G.sched[n - 1] + 1.6) { G.mode = 'back'; G.bt = G.t; } }
  else if (G.mode === 'back') { const k = ease((G.t - G.bt) / 2.2); G.replay = mix(N(), 0, k); if (k >= 1) { G.replay = 0; G.ringFirst = G.t; audio.you(0, .6); lines(END.first(S), () => { G.replay = -1; G.ringFirst = 0; lines(END.last, null); }); } }
  const a = G.agents[0]; if (a) { a.hz = 1.3; if (G.ringFirst) { const [x, y] = first(); a.tx = x + 9; a.ty = y + 8; } else if (!G.duet || G.t > (G.itAt || 0) + .25) { a.tx = cxNow() + V.rb * 1.5 + Math.sin(G.t * .7) * 3; a.ty = cyNow() + V.rb * 1.0 + Math.cos(G.t * .6) * 3; } }
  if (G.duet && G.itAt && G.t > G.itAt - .16 && a) { a.hz = 9; a.tx = cxNow() + V.rb * .42; a.ty = cyNow() + V.rb * .4; }
  if (G.duet && G.itAt && G.t > G.itAt) { G.itAt = 0; a && (a.tap = 1); G.press = Math.max(G.press, .6); dots(1, E.IT); audio.answer(S.presses - 1); float('+1', cxNow() + 14, cyNow() - V.rb - 14, 1); pulse(.3, .05, 1.7); }
  if (G.duet) { G.count = G.dots; if (G.dn === 9 && !G.wordAt) { G.wordAt = G.t; line(END.word); } if (G.wordAt && !G.titled && G.dn > 9 && G.t - G.wordAt > 5.5) { G.titled = 1; line(''); setTimeout(() => { el.title.querySelector('h1').innerHTML = WORD + '<span>plus one</span>'; el.title.hidden = false; }, 900); } }
}
const first = () => { const hole = V.rb * 1.22, n = Math.max(1, G.viewN), sp = Math.min(18, Math.sqrt((RNow() ** 2 - hole * hole) / n)), r = Math.sqrt(hole * hole + .6 * sp * sp); return [cxNow() + r, cyNow()]; };
function startReplay() { G.mode = 'replay'; line(''); const n = N(), a = S.times, s = [0]; for (let i = 1; i < n; i++) s.push(s[i - 1] + clamp(a[i] - a[i - 1], 0, .9)); const tot = s[n - 1] || 1, k = Math.min(1, 13 / tot); G.sched = s.map(x => .5 + x * k); G.ri = 0; G.rs = G.t; G.replay = 0; }
function armDuet() { tell('end'); G.duet = true; G.dn = 0; G.fast = false; }
function duet(gap) { G.dn++; S.presses++; if (G.dn === 1) line(''); audio.you(S.presses - 1, gap); dots(1, E.HAND); float('+1', cxNow() - 8, cyNow() - V.rb - 14); pulse(.32, .05, 1.7); G.itAt = G.t + clamp(gap * .5, .13, .42); }

/* ---------- save ---------- */
function save() { if (!S.presses || !['play', 'ideas', 'question'].includes(G.phase)) return; const n = Math.min(12000, G.dots); let k = ''; for (let i = 0; i < n; i++) k += gfx.kinds[i]; store.set('save', { S, k, dots: G.dots, flags: G.flags, said: G.said, t: G.t }); }
function load() {
  const d = store.get('save'); if (!d || !d.S || d.S.v !== 1) return; S = Object.assign(E.fresh(), d.S); G.flags = d.flags || {}; G.said = d.said || {}; G.t = d.t || 0; G.dots = d.dots; const n = Math.min(E.MILLION, d.dots), tot = Math.max(1, S.by[1] + S.by[2]), p = S.by[1] / tot; for (let i = 0; i < n; i++) gfx.setKind(i, i < d.k.length ? +d.k[i] : (Math.random() < p ? 1 : 2)); G.viewN = Math.max(1, n); G.lastPress = G.t; el.num.hidden = false;
  if (S.apprentice) { wake(null); G.sayQ.length = 0; G.nextTry = G.t + 1; G.itNext = G.t + 1; spawnAgents(); } if (S.act >= 4) { G.phase = 'ideas'; S.L = Math.max(S.L, S.target - .2); if (S.idea >= IDEAS.length) { G.phase = 'question'; G.qAt = G.t + 1.5; } else G.ideaAt = G.t + 1.2; }
}
const restart = () => { G.phase = 'over'; store.del('save'); location.reload(); };
el.again.addEventListener('click', restart); el.reset.addEventListener('click', () => { if (el.reset.dataset.sure) return restart(); el.reset.dataset.sure = 1; el.reset.textContent = 'sure?'; setTimeout(() => { el.reset.textContent = 'start again'; delete el.reset.dataset.sure; }, 2500); });
const setMute = m => { audio.mute(m); el.mute.textContent = m ? 'sound off' : 'sound on'; el.mute.setAttribute('aria-pressed', m); store.set('mute', m); }; el.mute.addEventListener('click', () => setMute(!audio.muted)); setMute(!!store.get('mute'));
addEventListener('visibilitychange', () => { if (document.hidden) { save(); release(); } });

/* ---------- each frame ---------- */
const shapeOf = L => { const f = (s, m) => ({ shape: s, morph: m, sort: 1 }); if (L === 0) return { shape: 0, morph: 0, sort: 0 }; if (L === 1) return { shape: 0, morph: 0, sort: G.sort }; if (L === 2) return f(1, G.deep); if (L === 3) return f(2, G.deeper); if (L === 4) return f(3, G.six); return f([4, 5, 6, 1, 2, 3, 5, 6][(L - 5) % 8], 1); };
function hud() {
  const p = G.phase, on = S.presses > 0 && p !== 'end' && p !== 'gone'; if (el.num.hidden === on) el.num.hidden = !on; if (!on) return; const L = S.act < 4 ? Math.log10(Math.max(1, S.made)) : S.L, t = num(L); if (G.numT !== t) el.big.innerHTML = G.numT = t;
  let c = sizeText(L); if (p === 'yes' && (!c || G.v > .6)) c = `one second for you is ${span(Math.pow(10, G.perSec))} for me`; if (L > 1e4) c = ''; if (c !== G.capT && (p === 'yes' || G.t > (G.capAt || 0))) { G.capT = c; G.capAt = G.t + 1.6; el.cap.textContent = c; }
  const h = `by hand ${S.presses.toLocaleString('en')}`; if (G.handT !== h) el.hand.textContent = G.handT = h; if (el.reset.hidden && S.presses > 20) el.reset.hidden = false;
}
function step(dt) {
  fitStep(dt);
  G.t += dt; const act = S.act; const made = E.step(S, dt);
  if (S.act < 4) mixDots(made[1], made[2]);
  const k = 1 - Math.exp(-dt * 2.2); for (const f of ['sort', 'deep', 'deeper', 'six', 'dark', 'left']) G[f] = mix(G[f], G.flags[f] ? 1 : 0, f === 'sort' || f === 'left' ? 1 - Math.exp(-dt * 1.1) : 1 - Math.exp(-dt * .9)); if (G.flags.left && Math.abs(G.left - 1) > .002) place(); G.quiet = mix(G.quiet, G.flags.quiet ? 0 : 1, 1 - Math.exp(-dt * .8));
  if (G.phase === 'play' || G.phase === 'ideas' || G.phase === 'question') {
    G.count = Math.min(E.MILLION, G.dots); if (S.act < 4) { const z = S.made >= E.MILLION ? Math.log10(S.made) / 6 : 0; G.Z = z; if (z && !G.said.fold) { G.said.fold = 1; audio.fold(); pulse(1.6, .2, 1); say(LINES.fold, { now: 1, d: 4 }); } } else G.Z = S.L / 6;
    if (S.act >= 4) { const L = Math.floor(G.Z); if (L > (G.lastL || 1)) { G.lastL = L; S.folds++; audio.fold(.8); } } else G.lastL = 1;
    G.viewN = Math.exp(mix(Math.log(Math.max(1, G.viewN)), Math.log(Math.max(1, G.count)), 1 - Math.exp(-dt * 4)));
    G.activity = S.act < 4 ? 1 : mix(G.activity, clamp((S.target - S.L) * 1.6), 1 - Math.exp(-dt * 6)); if (G.phase === 'question') G.activity *= Math.exp(-dt * 2);
    if (S.wheel && G.t > G.tickT) { G.tickT = Math.max(G.tickT + 1, G.t); const a = G.quiet * (S.act < 4 ? 1 : G.activity); pulse(.2 * a, .05, 1.3); audio.tick('wheel', (S.learned ? .7 : 1) * a); } if (S.engine && G.t > G.engT) { G.engT = Math.max(G.engT + .5, G.t); const a = G.quiet * (S.act < 4 ? 1 : G.activity); audio.tick('engine', (S.learned ? .6 : .85) * a); pulse(.14 * a, .09, 1.1); }
    const lm = Math.log10(Math.max(1, S.made)), all = E.itPace(S) * E.cursors(S); audio.pad(!S.wheel || G.phase === 'question' ? (G.phase === 'question' ? .012 : 0) : S.act < 4 ? .018 + .007 * lm : .05 + .04 * G.activity, 300 + 130 * Math.min(lm, 14) + 700 * (S.act < 4 ? 0 : G.activity)); if (S.act < 4) audio.rate(all, all > 26 ? Math.min(.03, .008 + all / 9000) : 0); else audio.rate(60 + S.idea * 14, .042 * G.activity);
    ideasStep();
  } else if (G.phase === 'yes') yesStep(dt); else if (G.phase === 'no') noStep(dt); else if (G.phase === 'gone') goneStep(); else if (G.phase === 'end') endStep(dt);
  agentsStep(dt); sayStep(); shop(); hud(); G.press = Math.max(0, G.press - dt * 7.5); G.hover = mix(G.hover, G.hoverOn ? 1 : 0, 1 - Math.exp(-dt * 14)); G.heldK = mix(G.heldK, G.holding ? 1 : 0, 1 - Math.exp(-dt * 12));
  if (S.act !== act) save(); if (G.t > G.saveT) { G.saveT = G.t + 6; save(); }
}
const pul = new Float32Array(24);
function draw() {
  const d = V.dpr, R = RNow() * d, rb = V.rb * d, cx = cxNow() * d, cy = cyNow() * d; pul.fill(0); G.pulses = G.pulses.filter(p => G.t - p.t < 2.2); G.pulses.forEach((p, i) => { const a = G.t - p.t; pul[i * 4] = rb + a * p.speed * R; pul[i * 4 + 1] = p.k * Math.max(0, 1 - a / (1.25 / p.speed + .15)); pul[i * 4 + 2] = p.width * R; });
  const idle = S.presses ? 0 : .5 + .5 * Math.sin(G.t * 1.7), wait = G.phase === 'end' && (G.mode === 'lines') || G.phase === 'no' && G.t - G.nt > 2.6 ? .5 + .5 * Math.sin(G.t * 2.2) : 0; const flow = G.phase === 'yes' ? G.flow : 1; G.at = (G.at || 0) + (G.fdt || .016) * flow; const p = G.ptr; G.tx = mix(G.tx || 0, p.seen ? clamp((p.x - V.cx) / V.w * 2, -1, 1) : 0, .05); G.ty = mix(G.ty || 0, p.seen ? clamp((p.y - cyNow()) / V.h * 2, -1, 1) : 0, .05);
  gfx.draw({ cx, cy, R, rb, dpr: d, Z: G.Z, count: G.count || 0, viewN: G.viewN, shapeOf, time: G.at, now: G.t, pulses: pul, tx: G.tx, ty: G.ty, dark: G.dark * (G.phase === 'gone' ? 0 : 1), streak: G.streak || 0, maxSp: Math.min(18, V.h * .019) * d, amp: G.amp, only: G.only, replay: G.replay, scale: G.scale, button: 1 - .1 * G.press + .035 * G.hover + .03 * idle + .03 * wait, hover: Math.max(G.hover * .6, G.press * .9, idle * .35, wait * .5), held: G.heldK, plain: G.plain, glow: G.glow, glowR: G.glowR * R });
  fx.setTransform(d, 0, 0, d, 0, 0); fx.clearRect(0, 0, V.w, V.h); fx.textAlign = 'center'; fx.font = `500 ${V.fs}px Inter,sans-serif`;
  G.floats = G.floats.filter(f => G.t - f.t < .9); for (const f of G.floats) { const a = (G.t - f.t) / .9; fx.globalAlpha = (1 - a) * Math.min(1, a * 12); fx.fillStyle = f.blue ? '#59b4ff' : '#fff'; fx.fillText(f.text, f.x, f.y - 34 * (1 - Math.pow(1 - a, 2.4))); }
  G.rings = G.rings.filter(r => G.t - r.t < .7); fx.lineWidth = 1.3; fx.strokeStyle = '#59b4ff'; for (const r of G.rings) { const a = (G.t - r.t) / .7; fx.globalAlpha = (1 - a) * .8; fx.beginPath(); fx.arc(r.x, r.y, 4 + 11 * Math.sqrt(a), 0, 7); fx.stroke(); }
  if (G.ringFirst) { const [x, y] = first(), a = G.t - G.ringFirst; fx.globalAlpha = clamp(a * 2) * .9; fx.strokeStyle = '#fff'; fx.beginPath(); fx.arc(x, y, 11 + 2 * Math.sin(a * 2), 0, 7); fx.stroke(); }
  const A = G.agents, fade = G.phase === 'gone' && !G.cut ? 1 : 1; for (let i = A.length - 1; i >= 0; i--) { const a = A[i], s = 1.15 * (1 - .16 * a.tap) * (i ? .92 : 1); fx.save(); fx.translate(a.x, a.y); fx.scale(s, s); fx.globalAlpha = a.a * (i ? .55 + .35 * a.tap : 1) * fade; fx.fillStyle = '#59b4ff'; fx.strokeStyle = '#0c0e11'; fx.lineWidth = 1.3; fx.lineJoin = 'round'; fx.fill(arrow); fx.stroke(arrow); fx.restore(); } fx.globalAlpha = 1;
  if (A[0] && G.sayText) { const w = G.sayW || 120, right = A[0].x + 30 + w < V.w - 16 && !(G.phase !== 'play' && !V.small), tx = clamp(right ? A[0].x + 24 : A[0].x - w - 14, 10, Math.max(10, V.w - w - 10)), ty = clamp(A[0].y + (right ? 16 : tightSay(A[0].x, w) ? 30 : 14), 8, V.h - 60); if (!G.sayX) { G.sayX = tx; G.sayY = ty; } const k = 1 - Math.exp(-(G.fdt || .016) * 7); G.sayX = mix(G.sayX, tx, k); G.sayY = mix(G.sayY, ty, k); el.say.className = right ? '' : 'r'; el.say.style.transform = `translate(${G.sayX.toFixed(1)}px,${G.sayY.toFixed(1)}px)`; }
}
let last = 0; function frame(t) { const dt = Math.min(.1, (t - last) / 1000 || .016); last = t; G.fdt = dt; G.slow = mix(G.slow || .016, dt, .02); if (G.slow > .03 && G.t > 3 && (G.q || 1) > .45 && !window.__manual) { G.q = (G.q || 1) * .8; G.slow = .016; gfx.lite = G.q > .7 ? 2 : 4; layout(); } if (!window.__manual) { step(dt); draw(); } requestAnimationFrame(frame); }
layout(); load(); requestAnimationFrame(frame); tell('open');
window.__po = { get S() { return S; }, set S(v) { S = v; }, G, E, step, draw, press, release, items, userBuy, approve, startYes, startDive, audio, gfx, V: () => V, dots };
