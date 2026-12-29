# The cut: python3 build.py <as|rl> stills <frame...> | render <out.mp4> [audio.wav]
# One timeline for both sizes (frames at 30 fps, cut to the music at 138 bpm: a beat is 13.04 frames, a bar 52.17).
import sys, os, subprocess, numpy as np
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); sys.path.insert(0, os.path.join(ROOT, 'edit'))
from PIL import Image
from px import text, up, width, PAL, hexrgb

FMT = sys.argv[1]; W, H = {'as': (886, 1920), 'rl': (1080, 1920)}[FMT]; RL = FMT == 'rl'
OUT = os.path.join(ROOT, 'out'); FPS = 30; N = 880; os.makedirs(os.path.join(ROOT, 'shots'), exist_ok=True)
CREAM, GOLD, DARK = PAL['w'], PAL['glow'], PAL['k']
beat = lambda b, k=1: round(((b - 1) * 4 + (k - 1)) * 60 / 138 * FPS)      # bar b (from 1), beat k (from 1) -> frame

# ---- picture: (first frame, end frame, take, the take's frame shown first) ----
SEG = [(0, 325, 'hero', 48),        # tie game, 0:40: draw the route, pick the target, hike; touchdown on the downbeat of bar 6 (frame 261)
       (325, 587, 'def', 32),       # 4th down, 0:20: drag a zone, draw a blitz, lock; the interception on the downbeat of bar 11 (frame 522)
       (587, 626, 'def', 375),      # "Dinner! You win!"
       (626, 678, 'def', 456),      # the trophy
       (678, 704, 'draft', 32), (704, 730, 'wish', 58), (730, 756, 'g2', 50), (756, 783, 'legs', 104),      # four quick looks
       (783, N, 'title', 20)]       # the title card
CUTS = [s[0] for s in SEG[1:]]
def src(v):
    for a, b, take, t0 in SEG:
        if a <= v < b: return take, t0 + v - a
def load(v):
    take, f = src(v); return Image.open(f'{OUT}/{FMT}/{take}/f_{f:05d}.png').convert('RGB')

# ---- captions: (in, out, text, colour, scale, centre y), per size ----
def row(t, out, a, ca, b, cb, sc, yc):      # one line in two colours
    full = width(a + ' ' + b, sc); return [(t, out, a, ca, sc, yc, (width(a, sc) - full) // 2, full), (t, out, b, cb, sc, yc, (full - width(b, sc)) // 2, full)]
def two(t1, t2, out, a, ca, b, cb, sc, yc):      # two lines stacked about yc, each arriving on its own beat
    d = sc * 5; return [(t1, out, a, ca, sc, yc - d), (t2, out, b, cb, sc, yc + d)]
if RL:      # Reels: everything that must be read sits between y 270 and 1250, clear of the right-hand buttons
    CAPS = (two(-9, 13, 39, 'TIE GAME.', CREAM, '0:40 LEFT.', GOLD, 13, 440)
        + [(39, 102, 'DRAW THE PLAY', CREAM, 11, 440), (104, 131, 'PICK YOUR TARGET', CREAM, 9, 440), (133, 166, 'HIKE!', GOLD, 18, 440),
           (261, 322, 'TOUCHDOWN!', GOLD, 15, 430)]
        + two(327, 340, 363, 'ONE STOP', CREAM, 'WINS IT.', GOLD, 13, 440)
        + [(365, 394, 'DROP A ZONE', CREAM, 10, 1195), (396, 431, 'SEND THE BLITZ', CREAM, 10, 1195), (522, 565, 'PICKED OFF!', GOLD, 14, 830)]
        + row(680, 703, 'DRAFT YOUR', CREAM, 'FAMILY', GOLD, 9, 450) + two(706, 706, 729, 'PULL THE', CREAM, 'WISHBONE', GOLD, 12, 800)
        + two(732, 732, 755, 'BEAT THE', CREAM, 'DINNER BELL', GOLD, 12, 800) + two(758, 758, 782, 'POWER UP', CREAM, 'YOUR CREW', GOLD, 12, 570))
else:       # App Store: captions sit on open grass or in the empty part of a screen, never on the controls
    CAPS = (two(-9, 13, 39, 'TIE GAME.', CREAM, '0:40 LEFT.', GOLD, 12, 1335)
        + [(39, 102, 'DRAW THE PLAY', CREAM, 9, 1335), (104, 131, 'PICK YOUR TARGET', CREAM, 8, 1335), (133, 166, 'HIKE!', GOLD, 16, 1300),
           (261, 322, 'TOUCHDOWN!', GOLD, 13, 985)]
        + two(327, 340, 363, 'ONE STOP', CREAM, 'WINS IT.', GOLD, 12, 1335)
        + [(365, 394, 'DROP A ZONE', CREAM, 10, 1335), (396, 431, 'SEND THE BLITZ', CREAM, 9, 1335), (522, 565, 'PICKED OFF!', GOLD, 12, 830)]
        + two(680, 680, 703, 'DRAFT YOUR', CREAM, 'FAMILY', GOLD, 9, 1630) + two(706, 706, 729, 'PULL THE', CREAM, 'WISHBONE', GOLD, 9, 1630)
        + two(732, 732, 755, 'BEAT THE', CREAM, 'DINNER BELL', GOLD, 9, 1630) + two(758, 758, 782, 'POWER UP', CREAM, 'YOUR CREW', GOLD, 9, 1630)
        + [(787, N, 'CALL THE PLAYS.', CREAM, 9, 1150)] + two(809, 809, N, 'OUT-GUESS', CREAM, 'YOUR COUSIN.', CREAM, 9, 1345) + two(835, 835, N, 'WIN THE', GOLD, 'TURKEY BOWL.', GOLD, 9, 1585))
POP = [1.32, 1.14, 1.05]      # a caption stamps in: big and white for a frame, settling in three
_cache = {}
def cap_img(s, col, sc):
    k = (s, col, sc)
    if k not in _cache: _cache[k] = up(text(s, fill=col), sc)
    return _cache[k]
def draw_caps(im, v):
    for t0, t1, s, col, sc, yc, *more in CAPS:
        dx, wf = more if more else (0, width(s, sc))      # a row's two halves stamp in as one line
        if not (t0 <= v < t1): continue
        k = v - t0; f = POP[k] if k < len(POP) else 1; f = max(1, min(f, (W - 36) / (wf + 3 * sc)))      # the stamp never runs off the picture
        t = cap_img(s, col, sc) if (f == 1 and k > 0) else up(text(s, fill='#ffffff' if k == 0 else col), sc * f)
        im.paste(t, ((W - t.width) // 2 + round(dx * f), round(yc - t.height / 2)), t)

# ---- the Reels title card: one gold button, in the game's own button colours ----
def button(s, sc):
    t = up(text(s, fill=DARK, outline=None, shadow=None, pad=0), sc); px, py = sc * 4, sc * 3; b = sc      # padding, border
    w, h = t.width + px * 2, t.height + py * 2
    im = Image.new('RGBA', (w + b, h + b), (0, 0, 0, 0))
    im.paste(Image.new('RGBA', (w, h), (*hexrgb(DARK), 255)), (b, b))                       # hard shadow
    im.paste(Image.new('RGBA', (w, h), (*hexrgb(DARK), 255)), (0, 0))                       # border
    im.paste(Image.new('RGBA', (w - 2 * b, h - 2 * b), (*hexrgb(GOLD), 255)), (b, b))       # face
    im.paste(Image.new('RGBA', (w - 2 * b, b), (*hexrgb(CREAM), 255)), (b, b))              # top light
    im.alpha_composite(t, (px, py)); return im
CTA = ('PLAY FREE', 12, 1212, beat(16, 3))      # text, scale, centre y, in
def draw_cta(im, v):
    s, sc, yc, t0 = CTA
    if v < t0: return
    k = v - t0; f = POP[k] if k < len(POP) else (1.06 if 0 <= v - beat(17) < 3 else 1)      # stamps in, and bumps once more on the last chord
    b = button(s, sc); b = b if f == 1 else b.resize((round(b.width * f), round(b.height * f)), Image.NEAREST)
    im.paste(b, ((W - b.width) // 2, round(yc - b.height / 2)), b)

# ---- moments ----
FLASH = {261: [0.85, 0.5, 0.26, 0.1], 522: [0.85, 0.5, 0.26, 0.1]}      # touchdown, interception
def flash(im, v):
    for t0, al in FLASH.items():
        if 0 <= v - t0 < len(al): return Image.blend(im, Image.new('RGB', im.size, hexrgb(CREAM)), al[v - t0])
    return im
SHAKE = {261: [(0, 14), (-9, -10), (7, 6), (-4, -4), (2, 2)], 522: [(0, 12), (8, -8), (-6, 5), (3, -3), (-1, 1)]}      # Reels only: the picture jolts
def shake(im, v):
    for t0, d in SHAKE.items():
        if 0 <= v - t0 < len(d): out = im.copy(); out.paste(im, d[v - t0]); return out
    return im
GLITCH = {}      # Reels only: a worn-tape jump over each change of scene
for c, big in [(325, 1), (587, 1), (626, 0), (678, 1), (704, 0), (730, 0), (756, 0), (783, 1)]:
    for k, s in ([(-2, 0.35), (-1, 0.8), (0, 1.0), (1, 0.45)] if big else [(-1, 0.4), (0, 0.6)]): GLITCH[c + k] = s
GLITCH.update({1: 0.7, 2: 0.45, 3: 0.2})      # the tape catches just after the first frame (the first frame itself stays clean: it is the cover)
def glitch(im, v):
    s = GLITCH.get(v)
    if not s: return im
    r = np.random.default_rng(1994 + v); a = np.asarray(im).copy(); h = a.shape[0]
    for _ in range(int(4 + 10 * s)):                                   # bands of lines slip sideways
        y0 = int(r.integers(0, h - 130)); hh = int(r.integers(6, 120)); a[y0:y0 + hh] = np.roll(a[y0:y0 + hh], int(r.normal(0, 70 * s)), axis=1)
    d = int(3 + 9 * s); a[..., 0] = np.roll(a[..., 0], d, axis=1); a[..., 2] = np.roll(a[..., 2], -d, axis=1)      # colour comes apart
    y0 = int(r.integers(0, h - 260)); hh = int(60 + 180 * s * r.random())                                            # a bar of snow
    n = r.integers(0, 256, (hh // 4 + 1, W // 4 + 1), dtype=np.uint8).repeat(4, 0).repeat(4, 1)[:hh, :W, None]
    a[y0:y0 + hh] = (a[y0:y0 + hh] * (1 - 0.6 * s) + n * (0.6 * s)).astype(np.uint8)
    return Image.fromarray(a)

def frame(v):
    im = load(v)
    if RL: im = shake(im, v)
    im = flash(im, v)
    draw_caps(im, v)      # after the flash, so the word lands crisp on it
    if RL and v >= 783: draw_cta(im, v)
    if RL: im = glitch(im, v)
    if v >= N - 8: im = Image.blend(im, Image.new('RGB', im.size, (0, 0, 0)), (v - (N - 9)) / 9 * 0.85)      # the last quarter second dips toward black
    return im

if __name__ == '__main__':
    mode = sys.argv[2]
    if mode == 'stills':
        vs = [int(x) for x in sys.argv[3:]]; ims = [frame(v).resize((W * 640 // H, 640), Image.LANCZOS) for v in vs]
        s = Image.new('RGB', (sum(i.width for i in ims), 640)); x = 0
        for im in ims: s.paste(im, (x, 0)); x += im.width
        s.save(f'{ROOT}/shots/cut-{FMT}.jpg', quality=88); print(s.size, vs)
    elif mode == 'one':
        frame(int(sys.argv[3])).save(f'{ROOT}/shots/cut-{FMT}-{sys.argv[3]}.png')
    elif mode == 'render':
        out = sys.argv[3]; wav = sys.argv[4] if len(sys.argv) > 4 else None
        vb = ['-b:v', '11M', '-maxrate', '12M', '-bufsize', '24M'] if not RL else ['-b:v', '14M', '-maxrate', '18M', '-bufsize', '36M']
        cmd = ['ffmpeg', '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-'] + (['-i', wav] if wav else []) + [
            '-vf', 'scale=in_range=pc:out_range=tv:out_color_matrix=bt709:flags=accurate_rnd+full_chroma_int,format=yuv420p',
            '-c:v', 'libx264', '-profile:v', 'high', '-level:v', '4.0' if not RL else '4.2', '-preset', 'slow', *vb, '-g', '30', '-bf', '2',
            '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709', '-color_range', 'tv'] + (['-c:a', 'aac', '-b:a', '256k', '-ar', '48000', '-ac', '2'] if wav else []) + [
            '-movflags', '+faststart', '-t', f'{N / FPS:.6f}', out]
        p = subprocess.Popen(cmd, stdin=subprocess.PIPE)
        for v in range(N): p.stdin.write(frame(v).tobytes())
        p.stdin.close(); p.wait(); print('wrote', out, 'exit', p.returncode)
