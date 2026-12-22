"""Loudness, peaks and tone balance of a recorded playthrough, by section.  ml-python tools/listen.py yes"""
import json, sys, numpy as np
from scipy.io import wavfile
from scipy.signal import stft
a = sys.argv[1] if len(sys.argv) > 1 else 'yes'
sr, x = wavfile.read(f'out/play-{a}.wav'); x = x.astype(np.float32); x = x if np.abs(x).max() <= 1.5 else x / 32768
m = [k for k in json.load(open(f'out/play-{a}.json')) if not k[1].startswith('rate')]; T = len(x) / sr
print(f'{T:.0f} s, peak {20*np.log10(np.abs(x).max()+1e-9):.1f} dBFS, clipped samples {(np.abs(x)>=.999).sum()}')
db = lambda v: 20 * np.log10(np.sqrt(np.mean(v ** 2)) + 1e-9)
for i, (t, n) in enumerate(m):
    e = m[i + 1][0] if i + 1 < len(m) else T; s = x[int(t * sr):int(e * sr)]
    if len(s) < sr * .3: continue
    f, _, Z = stft(s.mean(1), sr, nperseg=8192); P = (np.abs(Z) ** 2).mean(1); tot = P.sum() + 1e-20
    band = lambda lo, hi: 100 * P[(f >= lo) & (f < hi)].sum() / tot; w = [db(s[j:j + sr // 2]) for j in range(0, max(1, len(s) - sr // 2), sr // 2)]
    print(f'{t:6.1f} {n:16s} {e-t:6.1f}s  rms {db(s):6.1f}  loudest {max(w):6.1f}  quietest {min(w):6.1f}  peak {20*np.log10(np.abs(s).max()+1e-9):5.1f} | <120 {band(0,120):3.0f}%  120-500 {band(120,500):3.0f}%  500-2k {band(500,2000):3.0f}%  2k-6k {band(2000,6000):3.0f}%  >6k {band(6000,24000):3.0f}%')
