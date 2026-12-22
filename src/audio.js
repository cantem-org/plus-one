// All sound is made here. Each of your presses plays the next note of one tune, so the rhythm is yours.
// The machine plays the same tune an octave up. When it gets too fast to be a rhythm it becomes a pitch, for real: a pulse train at its press rate.
const D = 62; // D4
const TUNE = [4, 7, 12, 14, 16, 14, 12, 7, 4, 9, 12, 16, 19, 16, 14, 12, 5, 9, 12, 17, 16, 12, 9, 12, 2, 7, 11, 14, 12, 11, 7, 2].map(x => x + D);
const CHORDS = [[-24, -5, 2, 4, 7], [-27, -8, 0, 4, 7], [-31, -7, 0, 4, 9], [-29, -5, 2, 7, 11]].map(c => c.map(x => x + D));
const hz = m => 440 * Math.pow(2, (m - 69) / 12);

export function createAudio() {
  let ac = null, out, duck, dry, wet, lp, pads = [], padG, padF, pulse, pulseG, pulseF, shep = [], shepG, noise, muted = false, chord = 0, vol = .9, held = false;
  const now = () => ac.currentTime;
  function start(ctx) {
    if (ac) { if (ac.state === 'suspended' && ac.resume) ac.resume(); return; }
    ac = ctx || new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' });
    const lim = ac.createDynamicsCompressor(); lim.threshold.value = -9; lim.knee.value = 6; lim.ratio.value = 12; lim.attack.value = .003; lim.release.value = .18;
    out = ac.createGain(); out.gain.value = muted ? 0 : vol; lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 19000; lp.Q.value = .4; duck = ac.createGain(); lp.connect(duck); duck.connect(lim); lim.connect(out); out.connect(ac.destination);
    dry = ac.createGain(); dry.connect(lp); wet = ac.createGain(); wet.gain.value = .55;
    const n = Math.floor(ac.sampleRate * 3.4), ir = ac.createBuffer(2, n, ac.sampleRate); for (let c = 0; c < 2; c++) { const b = ir.getChannelData(c); let y = 0; for (let i = 0; i < n; i++) { const t = i / ac.sampleRate, k = Math.exp(-t * 2.1) * Math.min(1, t * 90); y += ((Math.random() * 2 - 1) - y) * (.75 * Math.exp(-t * 1.1) + .06); b[i] = y * k; } }
    const cv = ac.createConvolver(); cv.buffer = ir; wet.connect(cv); cv.connect(lp);
    noise = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); { const b = noise.getChannelData(0); for (let i = 0; i < b.length; i++) b[i] = Math.random() * 2 - 1; }
    padG = ac.createGain(); padG.gain.value = 0; padF = ac.createBiquadFilter(); padF.type = 'lowpass'; padF.frequency.value = 420; padF.Q.value = .5; padF.connect(padG); padG.connect(dry); padG.connect(wet);
    CHORDS[0].forEach((m, i) => { for (const d of [-5, 6]) { const o = ac.createOscillator(), g = ac.createGain(), p = ac.createStereoPanner(); o.type = i ? 'sawtooth' : 'triangle'; o.frequency.value = hz(m); o.detune.value = d + i; g.gain.value = i ? .11 : .3; p.pan.value = i ? Math.sign(d) * (.2 + i * .13) : 0; o.connect(g); g.connect(p); p.connect(padF); o.start(); pads.push({ o, i }); } });
    const H = 48, re = new Float32Array(H), im = new Float32Array(H); for (let i = 1; i < H; i++) re[i] = 1 / (1 + i * .12);
    pulse = ac.createOscillator(); pulse.setPeriodicWave(ac.createPeriodicWave(re, im)); pulseF = ac.createBiquadFilter(); pulseF.type = 'lowpass'; pulseF.frequency.value = 900; pulseG = ac.createGain(); pulseG.gain.value = 0; pulse.connect(pulseF); pulseF.connect(pulseG); pulseG.connect(dry); pulseG.connect(wet); pulse.start();
    shepG = ac.createGain(); shepG.gain.value = 0; shepG.connect(dry); shepG.connect(wet);
    for (let i = 0; i < 8; i++) for (const q of [0, 7]) { const o = ac.createOscillator(), g = ac.createGain(); o.type = 'triangle'; g.gain.value = 0; o.connect(g); g.connect(shepG); o.start(); shep.push({ o, g, i, q }); }
  }
  const voice = (f, t, a, dec, type, to, pan = 0, send = .5) => { const o = ac.createOscillator(), g = ac.createGain(), p = ac.createStereoPanner(); o.type = type; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(a, t + .004); g.gain.setTargetAtTime(0, t + .004, dec / 3.2); p.pan.value = pan; o.connect(g); g.connect(p); p.connect(dry); if (send) { const s = ac.createGain(); s.gain.value = send; p.connect(s); s.connect(wet); } o.start(t); o.stop(t + dec * 2.2); return o; };
  const burst = (t, a, dec, f, q = 1, type = 'bandpass', send = .2, pan = 0) => { const s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(), p = ac.createStereoPanner(); s.buffer = noise; b.type = type; b.frequency.value = f; b.Q.value = q; g.gain.setValueAtTime(a, t); g.gain.setTargetAtTime(0, t, dec / 3); p.pan.value = pan; s.connect(b); b.connect(g); g.connect(p); p.connect(dry); if (send) { const x = ac.createGain(); x.gain.value = send; p.connect(x); x.connect(wet); } s.start(t, Math.random()); s.stop(t + dec * 2.5); return b; };
  const setChord = i => { i = ((i % 4) + 4) % 4; if (i === chord) return; chord = i; for (const p of pads) p.o.frequency.setTargetAtTime(hz(CHORDS[i][p.i]), now(), .12); };
  const soft = (m, a, pan = 0, dec = 1.3, at = 0) => { const t = now() + at, f = hz(m); voice(f, t, a, dec, 'sine', 0, pan, .55); voice(f * 2.004, t, a * .3, dec * .45, 'sine', 0, pan, .4); voice(f * 5.4, t, a * .13, .11, 'sine', 0, pan, .2); };
  const glass = (m, a, pan = 0, dec = .55, at = 0) => { const t = now() + at, f = hz(m + 12); voice(f, t, a, dec, 'sine', 0, pan, .6); voice(f * 3.01, t, a * .14, dec * .3, 'sine', 0, pan, .5); };
  const ok = () => ac && !muted;

  return {
    start, get on() { return !!ac; }, get ctx() { return ac; }, get out() { return out; }, get muted() { return muted; },
    mute(m) { muted = m; if (ac) out.gain.setTargetAtTime(m ? 0 : vol, now(), .03); },
    you(i, gap = .3) { if (!ok()) return; setChord(Math.floor((i % 32) / 8)); const a = .165 * Math.min(1, .5 + gap * 1.6); soft(TUNE[i % 32], a, -.12, Math.min(1.5, .7 + gap)); burst(now(), .05, .018, 3000, .7); },
    it(i, a = .13, pan = .2) { if (!ok()) return; glass(TUNE[i % 32], a, pan); },
    answer(i) { if (!ok()) return; const m = TUNE[i % 32], c = CHORDS[Math.floor((i % 32) / 8)].slice(1).map(x => { while (x < m + 3) x += 12; return x; }).sort((a, b) => a - b); glass(c[0] - 12, .15, .25, 1.1); },
    miss() { if (!ok()) return; burst(now(), .12, .05, 420, 1.4); voice(150, now(), .1, .07, 'sine', 0, .2, .1); },
    tick(k, a = 1) { if (!ok() || a <= 0) return; if (k === 'wheel') { burst(now(), .06 * a, .03, 3600, 3, 'bandpass', .25, .3); } else { const t = now(), o = voice(hz(CHORDS[chord][0] + 12), t, .17 * a, .22, 'sine', 0, 0, .1); o.frequency.setValueAtTime(o.frequency.value * 1.8, t); o.frequency.setTargetAtTime(hz(CHORDS[chord][0] + 12), t, .018); burst(t, .02 * a, .04, 900, 1); } },
    buy(big) { if (!ok()) return; const c = CHORDS[chord]; soft(c[2] + 12, .13, 0, .8); soft(c[4] + 12, .13, .1, 1, .07); if (big) { soft(c[3] + 24, .1, -.1, 1.6, .15); voice(hz(c[0]), now(), .3, 1.6, 'sine', 0, 0, .3); } },
    denied() { if (!ok()) return; voice(120, now(), .07, .08, 'sine', 0, 0, .1); },
    approve(i) { if (!ok()) return; setChord(i); const c = CHORDS[((i % 4) + 4) % 4], up = Math.min(12, Math.floor(i / 8) * 12); c.slice(1).forEach((m, k) => glass(m + up, .1 + .0025 * i, (k - 1.5) * .3, 1.4, k * .028)); voice(hz(c[0] + 12), now(), .17, .9, 'sine', 0, 0, .25); burst(now(), .03, .5, 5000, .6, 'highpass', .6); },
    fold(big = 1) { if (!ok()) return; const t = now(); const o = voice(110, t, .34 * big, 2.6, 'sine', 0, 0, .3); o.frequency.setTargetAtTime(27, t, .5); const b = burst(t, .09 * big, 2.2, 3000, .7, 'bandpass', .7); b.frequency.setTargetAtTime(140, t, .5); CHORDS[chord].slice(1).forEach((m, k) => soft(m + 12, .1 * big, (k - 1.5) * .3, 3, .05 + k * .05)); },
    press5(i) { if (!ok()) return; setChord(i); CHORDS[((i % 4) + 4) % 4].forEach((m, k) => { soft(m + (k ? 12 : 12), k ? .12 : .3, (k - 2) * .25, 4, k * .06); }); this.fold(.7); },
    chordTo(i) { if (ac) setChord(i); },
    pad(g, bright = 420) { if (!ac) return; padG.gain.setTargetAtTime(g, now(), .6); padF.frequency.setTargetAtTime(bright, now(), .6); },
    // presses per second, once they are too many to hear one by one
    rate(r, a) { if (!ac) return; if (r > 30) { const m = 69 + 12 * Math.log2(r / 440); let k = Math.round(m); const pc = CHORDS[chord].map(x => x % 12); while (!pc.includes(((k % 12) + 12) % 12)) k--; r = hz(Math.min(k, 57)); } pulse.frequency.setTargetAtTime(Math.max(8, r), now(), .05); pulseG.gain.setTargetAtTime(a, now(), .12); pulseF.frequency.setTargetAtTime(Math.min(2600, 500 + r * 7), now(), .1); },
    rawRate(r, a) { if (!ac) return; pulse.frequency.setTargetAtTime(r, now(), .03); pulseG.gain.setTargetAtTime(a, now(), .05); pulseF.frequency.setTargetAtTime(Math.min(5000, 700 + r * 9), now(), .05); },
    // a scale that climbs for ever. z in octaves
    climb(z, a) { if (!ac) return; shepG.gain.setTargetAtTime(a, now(), .15); if (a <= 0) return; const f = z - Math.floor(z); for (const s of shep) { const x = s.i + f, m = 26 + 12 * x + s.q, w = Math.exp(-Math.pow((x - 3.6) / 1.7, 2)); s.o.frequency.setTargetAtTime(hz(m), now(), .02); s.g.gain.setTargetAtTime(w * .15, now(), .03); } },
    hold(on) { if (!ac || on === held) return; held = on; duck.gain.setTargetAtTime(on ? .22 : 1, now(), on ? .16 : .1); lp.frequency.cancelScheduledValues(now()); lp.frequency.setTargetAtTime(on ? 210 : 19000, now(), on ? .09 : .16); for (const o of [...pads.map(p => p.o), ...shep.map(s => s.o), pulse]) o.detune && o.detune.setTargetAtTime(on ? -900 : 0, now(), on ? .22 : .12); if (!on) pads.forEach((p, k) => p.o.detune.setTargetAtTime((k % 2 ? 6 : -5) + p.i, now() + .5, .1)); },
    silence(sec) { if (!ac) return; const t = now(); for (const g of [padG, pulseG, shepG]) { g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(0, t, .02); } dry.gain.cancelScheduledValues(t); dry.gain.setTargetAtTime(0, t, .025); lp.frequency.setTargetAtTime(60, t, .05); out.gain.setTargetAtTime(0, t, .04); dry.gain.setTargetAtTime(1, t + sec, .02); lp.frequency.setTargetAtTime(19000, t + sec, .02); if (!muted) out.gain.setTargetAtTime(vol, t + sec, .05); },
    TUNE, CHORDS,
  };
}
