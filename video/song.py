"""Builds the 30 s "Twinkle Twinkle Little Star" track (public-domain rhyme and tune).
usage: python song.py <folder with speak.ps1 output>   -> writes song.wav, vocals.wav there"""
import sys, json, wave
import numpy as np
D = sys.argv[1] + '/'
SR = 44100; BEAT = 60 / 112; N = int(30 * SR); HOP = 220; NF = 2048
rng = np.random.default_rng(7)
hz = lambda m: 440 * 2 ** ((m - 69) / 12)

# ---- SAPI phoneme ids -----------------------------------------------------
IDS = dict(enumerate('AA AE AH AO AW AX AY B CH D DH EH ER EY F G HH IH IY JH K L M N NG OW OY P R S SH T TH UH UW V W Y Z ZH'.split(), 10))
VOWEL = set('AA AE AH AO AW AX AY EH ER EY IH IY OW OY UH UW'.split())
HISS = set('CH F HH K P S SH T TH'.split())
# syllables per line: (onset, nucleus, coda) phoneme counts are derived from the word split below
SPLIT = [[('Twin',4),('kle',3),('twin',4),('kle',3),('lit',2),('tle',3),('star',4)],
         [('How',2),('I',1),('won',3),('der',3),('what',3),('you',2),('are',2)],
         [('Up',2),('a',1),('bove',3),('the',2),('world',5),('so',2),('high',2)],
         [('Like',3),('a',1),('dia',2),('mond',4),('in',2),('the',2),('sky',3)]]

def envelope(x):
    """Smooth spectral envelope + minimum phase for every 5 ms frame."""
    win = np.hanning(1100); pad = np.pad(x, (550, 1100))
    idx = np.arange(0, len(x), HOP)[:, None] + np.arange(1100)
    S = np.abs(np.fft.rfft(pad[idx] * win, NF)) * 2 / win.sum()
    L = np.log(S + 1e-6); E = L.copy(); lift = np.zeros(NF)
    c = 95; lift[:c] = 1; lift[c:c + 40] = np.cos(np.linspace(0, np.pi / 2, 40)) ** 2
    lift[-c - 39:] = lift[1:c + 40][::-1]
    for _ in range(14):
        C = np.fft.irfft(np.maximum(L, E)) * lift
        E = np.fft.rfft(C).real
    fold = C.copy(); fold[:, 1:NF // 2] *= 2; fold[:, NF // 2 + 1:] = 0
    return np.exp(E), np.fft.rfft(fold).imag

LINES = []
for i, l in enumerate(json.load(open(D + 'ph.json', encoding='utf-8-sig'))):
    w = wave.open(D + f'line{i}.wav'); x = np.frombuffer(w.readframes(w.getnframes()), np.int16) / 32768
    t = 0; ph = []
    for p in l['ph']:
        code = int(p['p'].split()[0], 16)
        if code in IDS: ph.append((IDS[code], t, t + p['d']))
        t += p['d']
    LINES.append((x, ph, *envelope(x)))
if '--phones' in sys.argv:
    for l in LINES: print(len(l[1]), ' '.join(p[0] for p in l[1]))
    sys.exit()

MEL = [[60, 60, 67, 67, 69, 69, 67], [65, 65, 64, 64, 62, 62, 60], [67, 67, 65, 65, 64, 64, 62]]
STRETCH = 1.6                                       # longer consonants keep sung words clear
KEY = -3                                            # A major: words stay clearer than in a higher key
SONG = [(0, 0), (1, 1), (2, 2), (3, 2), (0, 0), (1, 1)]   # (lyric line, tune line)

def sing(line, notes, t0, formant, cents, shift, vib):
    x, ph, E, P = LINES[line]; out = np.zeros(int(4.9 * SR)); lead = .4
    # ---- place every phoneme on the beat grid
    seg = []; k = 0; syl = []
    for _, n in SPLIT[line]: syl.append(ph[k:k + n]); k += n
    on = [lead + j * BEAT + shift for j in range(7)] + [lead + 7.75 * BEAT + shift]
    def parts(s):
        v = next(j for j, p in enumerate(s) if p[0] in VOWEL or j == len(s) - 1)
        return s[:v], s[v], s[v + 1:]
    cl = lambda p: min(p[2] - p[1], .13) if p[0] in HISS else min((p[2] - p[1]) * STRETCH, .12)
    pre = [sum(cl(p) for p in parts(s)[0]) for s in syl] + [0]
    for j, s in enumerate(syl):
        a, v, b = parts(s); t = on[j] - pre[j]
        for p in a: seg.append((p, t, t + cl(p))); t += cl(p)
        end = on[j + 1] - pre[j + 1]; tail = sum(cl(p) * (1.5 if j == 6 else 1) for p in b)
        seg.append((v, t, end - tail)); t = end - tail
        for p in b:
            d = cl(p) * (1.5 if j == 6 else 1); seg.append((p, t, t + d)); t += d
    if not shift: SEG[line] = [(p[0], a - lead, b - lead) for p, a, b in seg]
    # ---- control curves
    F = len(out) // HOP; tt = np.arange(F) * HOP / SR
    src = np.zeros(F); voiced = np.zeros(F)
    for (name, a, b), s, e in seg:
        m = (tt >= s) & (tt < e); u = (tt[m] - s) / max(e - s, .01)
        if name in VOWEL: u = np.interp(u, [0, .15, .72, 1], [0, .3, .6, 1])
        src[m] = a + u * (b - a); voiced[m] = 0 if name in HISS else 1
        if name in HISS:                               # breathy sounds: use the recording itself
            n = int((b - a) * SR); n0 = int((e - s) * SR); st = int(b * SR) - n0
            c = x[st:st + n0].copy(); f = min(200, n0 // 3)
            c[:f] *= np.linspace(0, 1, f); c[-f:] *= np.linspace(1, 0, f)
            q = int(s * SR); out[q:q + n0] += c * 1.15
    sm = lambda v, n: np.convolve(np.pad(v, n, 'edge'), np.hanning(n * 2 + 1) / n, 'same')[n:-n]
    voiced = sm(voiced, 3)
    f0 = np.zeros(F)
    for j, m in enumerate(notes): f0[tt >= on[j] - pre[j] * .7] = m + KEY
    f0[f0 == 0] = notes[0] + KEY; f0 = sm(f0, 7)
    held = np.clip((tt - on[6] - .25) / .3, 0, 1)
    f0 = hz(f0 + cents / 100 + sm(rng.normal(0, .25, F), 9) + .22 * held * np.sin(2 * np.pi * vib * tt))
    fr = np.clip(src * SR / HOP, 0, len(E) - 1.001); i0 = fr.astype(int); fx = (fr - i0)[:, None]
    env = E[i0] * (1 - fx) + E[i0 + 1] * fx
    # soften loudness differences between vowels so that the tune stays even
    lev = np.sqrt((env[:, 5:230] ** 2).sum(1)); ref = np.median(lev[voiced > .9])
    gain = np.clip((ref / (lev + ref * .15)) ** .55, .4, 1.7) * voiced
    gain *= np.interp(tt, [on[0] - .3, on[0] - .02, on[7] - .12, on[7] + .03], [0, 1, 1, 0]) 
    n = F * HOP; ts = np.arange(n); tf = tt * SR
    phase = 2 * np.pi * np.cumsum(np.interp(ts, tf, f0)) / SR
    row = np.arange(F)
    for h in range(1, int(9500 / f0.min())):
        q = np.clip(h * f0 / formant * NF / SR, 0, NF // 2 - 1); a = env[row, q.astype(int)]
        a = a * gain * np.clip((10500 - h * f0) / 1500, 0, 1); p = P[i0, q.astype(int)]
        out[:n] += np.interp(ts, tf, a * np.cos(p)) * np.cos(h * phase) - np.interp(ts, tf, a * np.sin(p)) * np.sin(h * phase)
    # a little air
    air = np.fft.irfft(np.fft.rfft(rng.normal(0, 1, n)) * (np.fft.rfftfreq(n, 1 / SR) > 3500), n)
    out[:n] += air * np.interp(ts, tf, gain * lev) * .006
    q = int((t0 - lead) * SR); return q, out

def add(bus, q, y, pan=0., g=1.):
    if q < 0: y = y[-q:]; q = 0
    y = y[:max(0, N - q)]; a = (pan + 1) * np.pi / 4
    bus[q:q + len(y), 0] += y * g * np.cos(a) * 1.41; bus[q:q + len(y), 1] += y * g * np.sin(a) * 1.41

vox = np.zeros((N, 2)); cache = {}; LIPS = []; SEG = {}           # LIPS: every sung sound with its start and end, for the lip-sync
VOICES = [(1.02, 0, 0, 5.6, 0, 1.), (1.18, 7, .008, 6.1, -.6, .17), (1.14, -8, -.006, 5.2, .6, .17), (1.25, 4, .012, 5.9, .25, .1)]
for bar, (line, tune) in enumerate(SONG):
    for v, (fo, c, sh, vib, pan, g) in enumerate(VOICES):
        if v and bar < 1: g *= .55                     # the choir joins in after the first line
        k = (line, tune, v)
        if k not in cache: cache[k] = sing(line, MEL[tune], 0, fo, c, sh, vib)
        q, y = cache[k]; add(vox, q + int((4 + 8 * bar) * BEAT * SR), y, pan, g)
for bar, (line, tune) in enumerate(SONG): LIPS += [[p, round((4 + 8 * bar) * BEAT + a, 3), round((4 + 8 * bar) * BEAT + b, 3)] for p, a, b in SEG[line]]
json.dump(LIPS, open(D + 'lips.json', 'w'))
vox /= np.abs(vox).max()

# ---- instruments -----------------------------------------------------------
mus = np.zeros((N, 2))
def bell(m, d=1.4):
    t = np.arange(int(d * SR)) / SR; f = hz(m)
    return sum(a * np.sin(2 * np.pi * f * r * t) * np.exp(-t * k) for r, a, k in [(1, 1, 3.2), (2.76, .35, 6), (5.4, .12, 11)] if f * r < 16000) * np.minimum(1, t * 900)
def pluck(m, d=1.1, bright=.5):
    f = hz(m); p = int(SR / f); n = int(d * SR); b = rng.uniform(-1, 1, p)
    for _ in range(2): b = bright * b + (1 - bright) * np.roll(b, 1)
    out = np.zeros(n); r = 0
    while r < n:
        out[r:r + p] = b[:n - r]; b = .4975 * (b + np.roll(b, 1)); r += p
    return (out - out.mean()) * np.minimum(1, np.arange(n) / 60) * np.minimum(1, (n - np.arange(n)) / 2000)
def bass(m):
    t = np.arange(int(.62 * SR)) / SR; f = hz(m)
    return (np.sin(2 * np.pi * f * t) + .35 * np.sin(4 * np.pi * f * t) + .1 * np.sin(6 * np.pi * f * t)) * np.exp(-t * 3.6) * np.minimum(1, t * 250) * np.minimum(1, (.62 - t) * 30)
def noise(d, lo, hi, k):
    n = int(d * SR); X = np.fft.rfft(rng.normal(0, 1, n)); f = np.fft.rfftfreq(n, 1 / SR)
    y = np.fft.irfft(X * ((f > lo) & (f < hi)), n); return y / y.std() * np.exp(-np.arange(n) / SR * k)
def kick():
    t = np.arange(int(.22 * SR)) / SR; return np.sin(2 * np.pi * (52 * t + 3.2 * (1 - np.exp(-t * 34)))) * np.exp(-t * 17)
at = lambda b: int(b * BEAT * SR)
C, FF, G = (48, [60, 64, 67, 72]), (41, [60, 65, 69, 72]), (43, [59, 62, 67, 71])
CH = [[C, C, FF, C], [FF, C, G, C], [C, FF, C, G]]
pat = [0, 2, 1, 3]
def comp(b0, chords, full):
    for i, (r, ch) in enumerate(chords):
        add(mus, at(b0 + 2 * i), bass(r + KEY), 0, .34)
        add(mus, at(b0 + 2 * i + 1), bass(r + KEY + (7 if r < 45 else -5)), 0, .2)
        for e in range(4):
            add(mus, at(b0 + 2 * i + e / 2) + rng.integers(0, 180), pluck(ch[pat[e]] + KEY), -.35, .34)
            if e == 2:
                for s, m in enumerate(ch): add(mus, at(b0 + 2 * i + 1) + s * 420, pluck(m + KEY, .5), .38, .17)
    for b in range(8):
        add(mus, at(b0 + b), kick(), 0, .34 if b % 2 == 0 else 0)
        for e in (0, .5): add(mus, at(b0 + b + e), noise(.07, 6500, 14000, 65), .3, .03 if e else .018)
        if b % 2 and full:
            for s in (0, .009, .02): add(mus, at(b0 + b) + int(s * SR), noise(.11, 900, 4200, 42), -.12, .05)
for i, m in enumerate([60, 64, 67, 72, 76, 79, 84, 88]): add(mus, at(i / 2), bell(m + KEY + 12, 1.8), -.6 + i * .17, .15)
for b in (0, 2): add(mus, at(b), bass(48 + KEY), 0, .3); [add(mus, at(b) + s * 500, pluck(m + KEY, 1.1), .1, .25) for s, m in enumerate(C[1])]
for bar, (_, tune) in enumerate(SONG):
    b0 = 4 + 8 * bar; comp(b0, CH[tune], bar > 0)
    for i, m in enumerate(MEL[tune]): add(mus, at(b0 + i), bell(m + KEY + 12, 1.2), .15, .075)
    if bar in (2, 3, 5):
        for i, m in enumerate([84, 88, 91, 96]): add(mus, at(b0 + 6.5 + i / 4), bell(m + KEY, 1), .5 - i * .3, .05)
for i, m in enumerate([72, 76, 79, 84, 88, 91]): add(mus, at(52 + i / 4), bell(m + KEY, 2.2), -.5 + i * .2, .12)
add(mus, at(52), bass(48 + KEY), 0, .34); add(mus, at(52), kick(), 0, .3)
for s, m in enumerate([48, 55, 60, 64, 67, 72]): add(mus, at(53.5) + s * 650, pluck(m + KEY, 1.35, .6), 0, .34)

# ---- room + master ---------------------------------------------------------
def room(x, d, wet):
    n = int(d * SR); L = N + n; out = x.copy()
    for c in range(2):
        ir = rng.normal(0, 1, n) * np.exp(-np.arange(n) / SR * 6.9 / d); ir[:500] *= np.linspace(0, 1, 500)
        f = np.fft.rfftfreq(L, 1 / SR); H = np.fft.rfft(ir, L) / (1 + (f / 5200) ** 2)
        out[:, c] += np.fft.irfft(np.fft.rfft(x[:, c] * .6 + x[:, 1 - c] * .4, L) * H, L)[:N] * wet
    return out
rms = lambda x: np.sqrt((x ** 2).mean())
vox = room(vox, .9, .013); mus = room(mus, 1.4, .012)
vox *= .115 / rms(vox); mus *= .058 / rms(mus)
mix = np.tanh((vox + mus) * 1.15); mix *= .125 / rms(mix)
fade = np.interp(np.arange(N), [0, 200, N - int(.35 * SR), N - 1], [0, 1, 1, 0])[:, None]
def save(p, x):
    w = wave.open(D + p, 'wb'); w.setparams((2, 2, SR, 0, 'NONE', '')); w.writeframes((np.clip(x, -1, 1) * 32767).astype('<i2').tobytes()); w.close()
save('song.wav', mix * fade); save('vocals.wav', vox / np.abs(vox).max() * .8)
