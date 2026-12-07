"""Beat-synced score for the cut2 teaser. 75 bpm, A minor: a dark pad, a heartbeat kick on the beat from the
second bar, a music-box motif over the quiet passages, sub hits on the big cuts, a riser into the white flash,
and a final boom and chord under the end card. Everything is synthesised, so it is free to use anywhere.
Usage: python3 score2.py <out.wav> '<json: beat, cuts, end, total, titles>'"""
import json, sys, wave
import numpy as np
out = sys.argv[1]; P = json.loads(sys.argv[2])
SR = 44100; B = P['beat']; END = P['end']; TOT = P['total']
N = int(SR * TOT); t = np.arange(N) / SR; L = np.zeros(N); R = np.zeros(N)
rng = np.random.default_rng(7)
def put(s, at, g=1., pan=0.):
    i = int(at * SR); j = min(N, i + len(s))
    if j > i: L[i:j] += s[:j - i] * g * np.sqrt((1 - pan) / 2); R[i:j] += s[:j - i] * g * np.sqrt((1 + pan) / 2)
def lp(x, fc):
    fc = np.broadcast_to(np.asarray(fc, float), x.shape); a = np.exp(-2 * np.pi * fc / SR); y = np.empty_like(x); acc = 0.
    for k in range(len(x)): acc = (1 - a[k]) * x[k] + a[k] * acc; y[k] = acc
    return y
note = lambda n: 440 * 2 ** ((n - 69) / 12)           # midi to Hz
def kick(at, g=.9):
    n = int(.5 * SR); tt = np.arange(n) / SR; f = 45 + 80 * np.exp(-tt * 28)
    put(np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-tt / .16), at, g)
def boom(at, g=1.):
    n = int(3 * SR); tt = np.arange(n) / SR; f = 26 + 50 * np.exp(-tt * 2.5)
    put(np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-tt / .9), at, g)
    put(lp(rng.standard_normal(n), 900) * np.exp(-tt / .35), at, g * .25)
def musicbox(n_, at, g=.12, pan=0.):
    f = note(n_); n = int(3 * SR); tt = np.arange(n) / SR
    s = (np.sin(2 * np.pi * f * tt) + .45 * np.sin(2 * np.pi * f * 3.01 * tt) * np.exp(-tt * 3) + .25 * np.sin(2 * np.pi * f * 5.4 * tt) * np.exp(-tt * 6)) * np.exp(-tt / .9)
    put(s * np.minimum(1, tt / .002), at, g, pan)
def pad(notes, at, dur, g=.08):
    n = int(dur * SR); tt = np.arange(n) / SR; s = np.zeros(n)
    for m in notes:
        for det in (-.12, .12): s += np.sign(np.sin(2 * np.pi * note(m) * (1 + det / 100) * tt)) * .5 + np.sin(2 * np.pi * note(m) * tt)
    env = np.minimum(1, tt / 1.2) * np.minimum(1, (dur - tt) / 1.2)
    put(lp(s, 380 + 250 * np.sin(np.pi * tt / dur)) * env, at, g)
def riser(at, dur, g=.35):
    n = int(dur * SR); tt = np.arange(n) / SR; k = tt / dur
    put(lp(rng.standard_normal(n), 200 + 7000 * k ** 2) * k ** 2.4 + np.sin(2 * np.pi * (80 + 600 * k ** 2) * tt) * k ** 3 * .3, at, g)

# harmony: Am - F - C - E, one chord per bar of four beats
bars = int(np.ceil(END / (4 * B)))
prog = [[45, 52, 57, 60], [41, 48, 53, 57], [48, 55, 60, 64], [40, 47, 52, 56]]
for b in range(bars): pad(prog[b % 4], b * 4 * B, 4 * B + 1.2, .05 if b == 0 else .07)
# the heartbeat: from the second bar, on every beat, a softer double-hit
for k in range(4, int(END / B)):
    kick(k * B, .75 if k % 2 == 0 else .45)
    if k % 4 == 3: kick(k * B + B * .5, .3)
# sub hits where the film changes act
for c in P['cuts']:
    if c > 0 and abs(c / (4 * B) - round(c / (4 * B))) < .01: boom(c, .55)
# a music-box motif over the opening and the couple, one note a beat, falling away
motif = [81, 84, 88, 86, 84, 83, 81, 76]
for k, m in enumerate(motif): musicbox(m, k * B + B * .5, .1, (-.4, .4)[k % 2])
couple = P['cuts'][6] if len(P['cuts']) > 6 else END / 2
for k, m in enumerate([76, 81, 84, 83, 81, 79, 77, 76, 72, 74, 76]): musicbox(m, couple + k * B, .085, (-.3, .3)[k % 2])
# a soft chime under each title
for tt_ in P['titles']: musicbox(93, tt_, .05)
# into the white, then the end card lands
riser(END - 4 * B, 4 * B, .4)
boom(END, 1.1)
for k, m in enumerate([57, 60, 64, 69, 72]): musicbox(m, END + .15 + k * .11, .09, (k - 2) * .25)
pad([45, 52, 57, 60, 64], END, TOT - END, .06)

def verb(x, seed):
    g = np.random.default_rng(seed); n = int(2.8 * SR); ir = g.standard_normal(n) * np.exp(-np.arange(n) / SR / .8); ir[0] = 0
    size = 1 << int(np.ceil(np.log2(len(x) + n))); return np.fft.irfft(np.fft.rfft(x, size) * np.fft.rfft(ir, size), size)[:len(x)] / np.max(np.abs(ir)) * .01
L, R = L + verb(L, 1), R + verb(R, 2)
mix = np.stack([L, R], 1); mix = np.tanh(mix / np.max(np.abs(mix)) * 1.3) / np.tanh(1.3) * .9
mix *= np.clip((TOT - t) / 1.2, 0, 1)[:, None] * np.clip(t / .3, 0, 1)[:, None]
with wave.open(out, 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((mix * 32767).astype('<i2').tobytes())
print('score ->', out)
