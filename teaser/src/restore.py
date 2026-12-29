#!/usr/bin/env python3
# Unpacks every take from takes/*.mkv (lossless) into the PNG frames that edit/build.py reads: out/<size>/<take>/f_00000.png ...
#   python3 restore.py            in place (the frames are ignored by git)
#   python3 restore.py <folder>   into a copy of this folder somewhere else
import os, shutil, subprocess, json, sys
src = os.path.dirname(os.path.abspath(__file__)); dst = os.path.abspath(sys.argv[1]) if len(sys.argv) > 1 else src
if dst != src:
    os.makedirs(dst, exist_ok=True)
    for d in ('lib', 'edit', 'out'): shutil.copytree(f'{src}/{d}', f'{dst}/{d}', dirs_exist_ok=True)
    for f in ('shoot.js', 'music.js', 'music2.js', 'sfxlib.js', 'font.json'): shutil.copy(f'{src}/{f}', dst)
for d in ('shots', 'final'): os.makedirs(f'{dst}/{d}', exist_ok=True)
for k, m in json.load(open(f'{src}/takes/takes.json')).items():
    fmt, take = k.split('-'); d = f'{dst}/out/{fmt}/{take}'; os.makedirs(d, exist_ok=True)
    subprocess.run(['ffmpeg', '-y', '-hide_banner', '-loglevel', 'error', '-i', f'{src}/takes/{k}.mkv', '-start_number', str(m['first']),
                    '-pix_fmt', 'rgb24', f'{d}/f_%05d.png'], check=True)
    print(k, m['frames'], 'frames from', m['first'])
