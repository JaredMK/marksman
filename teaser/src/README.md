# Turkey Bowl '94 teaser: sources

Made 2026-12-28 from `play/index.html` at main c8431c2. One 29.3 second cut (880 frames at 30 fps), delivered as two files in the folder above this one:

- `turkey-bowl-94-app-preview-886x1920.mp4`: App Store app preview. 886x1920, H.264 High 4.0, AAC stereo 48 kHz. Hard cuts, no price, no call to action, the tagline on the end card.
- `turkey-bowl-94-reel-1080x1920.mp4`: Meta Reels. 1080x1920. Captions sit between y 270 and 1250 (the Reels safe area), tape glitches on the cuts, a "PLAY FREE" end card.

Everything on screen is the game itself, filmed offline (the repository served from disk, Supabase stubbed, nothing written to production). The plays are real results of the simulation. No title menu is shown.

## What is here

- `takes/`: every shot with no captions and no effects, lossless (H.264 RGB in .mkv), at both sizes: `as-*` is 886x1920, `rl-*` is 1080x1920. Takes: `hero` (draw a route, touchdown), `def` (zone and blitz, interception, win screen, trophy), `draft`, `wish` (wishbone), `g2` (Grandma's dinner bell), `legs` (turkey legs), `title` (title art, menu hidden). `takes.json` gives each take's first frame number and length.
- `out/as/<take>/sfx.wav` and `log.json`: the sound of each take in step with its frames, and the frame numbers of its moments (`marks`). The sound is the same at both sizes.
- `out/music-title1`, `out/music-fin2`, `out/sfxlib`: the game's title tune, its championship arrangement, and its sound effects one by one (`at.json` gives the frame each starts on), all rendered by the game's own synth.
- `edit/mix.wav`: the finished soundtrack. `edit/`: the scripts that cut the video and mix the sound.
- `shoot.js`, `lib/`: the scripts that filmed the takes.

## Change captions, timing or sound without filming again

Needs Python 3 with numpy and Pillow, and ffmpeg. Run from this folder.

    python3 restore.py                          # unpacks takes/*.mkv into PNG frames under out/
    python3 edit/build.py rl stills 680 692     # stills of those frames: shots/cut-rl.jpg
    python3 edit/mix.py                         # only when the sound changes, then master it:
    ffmpeg -y -i edit/mix_raw.wav -af "volume=7.4dB,alimiter=limit=0.794:attack=1:release=60:level=disabled" -c:a pcm_s24le edit/mix.wav
    python3 edit/build.py as render final/app-preview.mp4 edit/mix.wav
    python3 edit/build.py rl render final/reel.mp4 edit/mix.wav

`edit/build.py` holds the shot list (`SEG`), every caption (`CAPS`: in, out, text, colour, scale, centre y) and the effects. Captions use the game's own pixel font (`font.json`, drawn by `edit/px.py`).

`edit/mix.py` holds the soundtrack: the game's title tune for bars 1 to 8, its championship arrangement for bars 9 to 16 and the game's own sound effects. 138 bpm, so one bar is 52.17 frames. The touchdown lands on bar 6 (frame 261), the interception on bar 11 (frame 522), the last chord on frame 835. Mastered to about -14 LUFS, peak -1.6 dBFS.

## Film again

Needs Node with Playwright and its Chromium. Run from this folder. The game is served offline from the checkout this folder sits in (or from `TB_REPO=<path to a checkout>`), so nothing reaches the production database.

    node shoot.js <as|rl> <title|hero|def|draft|wish|g2|legs> film      # the wish take needs one more word: semi
    node music.js; node music2.js; node sfxlib.js                       # tunes and effects, rendered offline by the game's own synth

`shoot.js` stages each take with the game's test hooks (`window.BB`) and real touch input, steps the clock one frame at a time and saves a PNG per frame with the sound in step (`lib/`). It stops with an error if the offense play is not a touchdown or the defense play is not an interception, which a change to the simulation or to the computer's play calling can cause. The takes in `takes/` were filmed before any such change.
