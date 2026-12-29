# The soundtrack: the game's own music (title tune, then its championship arrangement) under the sound of each shot, on the same clock as the cut.
import os, wave, json, numpy as np
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SR, FPS, N = 48000, 30, 880; DUR = N / FPS; BAR = 240 / 138; OUT = os.path.join(ROOT, 'out')
def rd(p):
    w = wave.open(p); assert w.getframerate() == SR and w.getnchannels() == 2
    return np.frombuffer(w.readframes(w.getnframes()), np.int16).reshape(-1, 2).astype(np.float32) / 32768
def onset(a, th=0.003): return int(np.nonzero(np.abs(a).max(axis=1) > th)[0][0])
def put(bus, a, t, gain=1.0, fi=0.004, fo=0.03):      # lay a clip at time t (seconds), with short fades so nothing clicks
    a = a.copy() * gain; n = len(a); i, o = int(fi * SR), int(fo * SR)
    if i: a[:i] *= np.linspace(0, 1, i)[:, None]
    if o: a[-o:] *= np.linspace(1, 0, o)[:, None]
    s = int(round(t * SR)); e = min(len(bus), s + n)
    if e > s: bus[s:e] += a[:e - s]
T = lambda v: v / FPS
music = np.zeros((int(DUR * SR) + SR, 2), np.float32); fx = np.zeros_like(music)

# music: the first note 10 ms in; the second half starts on bar 9 and lands its last chord on bar 17 (frame 835)
M0 = 0.010
a = rd(f'{OUT}/music-title1/sfx.wav'); put(music, a[onset(a):], M0, fi=0)
b = rd(f'{OUT}/music-fin2/sfx.wav'); put(music, b[onset(b):], M0 + 8 * BAR, fi=0)

# the sound of each shot, cut with the picture (take frames -> video frames)
def shot(take, f0, f1, v0, gain=1.0, fo=0.03):
    a = rd(f'{OUT}/as/{take}/sfx.wav'); put(fx, a[int(T(f0) * SR):int(T(f1) * SR)], T(v0), gain, fo=fo)
shot('hero', 48, 373, 0, 1.4)        # taps, hike, footsteps, throw, catch, touchdown
shot('def', 32, 270, 325, 1.4)       # lock, hike, footsteps, block, throw, interception
shot('draft', 32, 58, 678)           # the pick
shot('wish', 58, 112, 704, 0.7, fo=0.45)      # the wishbone snaps, the porch cheers (the cheer rings over the next shot)
shot('g2', 50, 80, 730)              # the dinner bell
shot('legs', 104, 130, 756)          # +1, +1

# extra hits from the same sound set
lib = rd(f'{OUT}/sfxlib/sfx.wav'); at = json.load(open(f'{OUT}/sfxlib/at.json'))
def hit(name, v, gain=1.0, sec=1.8):
    s = int((at[name] / FPS - 0.026) * SR); put(fx, lib[s:s + int(sec * SR)], T(v), gain, fi=0.001, fo=0.05)
hit('whistle', 0, 1.2, 0.4)          # the whistle on the first frame
hit('td', 260, 1.4, 0.9); hit('cheer', 265, 2.6)       # the touchdown jingle doubled, and the porch right on it: the loudest moment, not the quietest
hit('int', 521, 0.8, 0.7); hit('cheer', 526, 2.6)      # the same for the interception
hit('bell', 587, 1.6, 0.9)           # "Dinner!"
hit('cheer', 628, 1.8)               # the trophy

# the music steps back under the big moments, as it does in the game
duck = np.ones(len(music), np.float32)
for v, sec, g in [(261, 1.0, 0.5), (522, 1.0, 0.5), (587, 0.7, 0.7)]: duck[int((T(v) - 0.03) * SR):int((T(v) + sec) * SR)] = g
k = np.exp(-1 / (0.07 * SR)); y = np.empty_like(duck); acc = 1.0
for i in range(len(duck)): acc = duck[i] + (acc - duck[i]) * k; y[i] = acc
mix = (music * 1.15 * y[:, None] + fx)[:int(DUR * SR)]
fo = int(0.3 * SR); mix[-fo:] *= np.linspace(1, 0, fo)[:, None] ** 2      # out with the picture
print('peak %.3f' % np.abs(mix).max(), 'rms %.4f' % np.sqrt((mix ** 2).mean()), 'music rms %.4f' % np.sqrt((music[:len(mix)] ** 2).mean()), 'fx rms %.4f' % np.sqrt((fx[:len(mix)] ** 2).mean()))
sec = int(DUR); print('rms per second:', ' '.join('%.3f' % np.sqrt((mix[i * SR:(i + 1) * SR] ** 2).mean()) for i in range(sec)))
pcm = (np.clip(mix, -1, 1) * 32767).astype('<i2').tobytes()
w = wave.open(os.path.join(ROOT, 'edit', 'mix_raw.wav'), 'wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(pcm); w.close()
