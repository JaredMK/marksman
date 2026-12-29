# Pixel text in the game's own 5x7 font, for captions.
import os, json, numpy as np
from PIL import Image
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))      # the folder that holds edit/, out/ and font.json
_F = json.load(open(os.path.join(ROOT, 'font.json')))
F5, PAL = {k: v.split('/') for k, v in _F['F5'].items()}, _F['PAL']
def hexrgb(h): h = h.lstrip('#'); return tuple(int(h[i:i+2], 16) for i in (0, 2, 4))
def norm(s): return s.upper().replace('’', "'")
def mask(s, bold=False):
    """1x bitmap of a line of text. bold: every stroke one pixel wider, letters one pixel further apart."""
    s = norm(s); adv = 7 if bold else 6; m = np.zeros((7, max(1, len(s) * adv - 1)), bool)
    for i, ch in enumerate(s):
        g = F5.get(ch)
        if not g: continue
        for r in range(7):
            for k in range(5):
                if g[r][k] == '#':
                    m[r, i * adv + k] = True
                    if bold: m[r, i * adv + k + 1] = True
    return m
def text(s, fill=PAL['w'], outline=PAL['k'], shadow=PAL['k'], sh=(1, 1), pad=2, bold=False):
    """RGBA image at 1x: fill, 1px outline, hard shadow."""
    m = mask(s, bold); h, w = m.shape; H, W = h + pad * 2 + sh[1], w + pad * 2 + sh[0]
    a = np.zeros((H, W, 4), np.uint8)
    if outline:
        big = np.zeros((h + 2, w + 2), bool)
        for dy in (0, 1, 2):
            for dx in (0, 1, 2): big[dy:dy + h, dx:dx + w] |= m
        ys, xs = np.nonzero(big)
        if shadow: a[ys + pad - 1 + sh[1], xs + pad - 1 + sh[0]] = (*hexrgb(shadow), 255)
        a[ys + pad - 1, xs + pad - 1] = (*hexrgb(outline), 255)
    elif shadow:
        ys, xs = np.nonzero(m); a[ys + pad + sh[1], xs + pad + sh[0]] = (*hexrgb(shadow), 255)
    ys, xs = np.nonzero(m); a[ys + pad, xs + pad] = (*hexrgb(fill), 255)
    return Image.fromarray(a, 'RGBA')
def width(s, sc, bold=False): return (len(s) * (7 if bold else 6) - 1) * sc
def up(im, sc):
    """nearest-neighbour scale (sc may be fractional for a pop)"""
    return im.resize((max(1, round(im.width * sc)), max(1, round(im.height * sc))), Image.NEAREST)
