"""A beat-cut teaser from real footage, described in cut2.json: every cut lands on the beat of the score.
Renders a widescreen master (1920x1080, 2.39:1 letterbox) or a vertical cut (1080x1920).
Usage: python3 tools/teaser/cut2.py <footageDir> <workDir> <out.mp4> [wide|tall]"""
import json, os, subprocess, sys
HERE = os.path.dirname(os.path.abspath(__file__))
C = json.load(open(os.path.join(HERE, 'cut2.json')))
src, work, out = sys.argv[1:4]; fmt = sys.argv[4] if len(sys.argv) > 4 else 'wide'
os.makedirs(work, exist_ok=True)
W, H = (1920, 1080) if fmt == 'wide' else (1080, 1920)
FPS, BEAT = C['fps'], 60 / C['bpm']
LOOKS = {'day': 'eq=contrast=1.06:saturation=0.92:gamma=0.98,colorbalance=rs=0.02:bs=-0.015',
         'dusk': 'eq=contrast=1.1:saturation=0.86:gamma=0.95,colorbalance=rs=0.06:gs=-0.015:bs=-0.01:rm=0.04:bm=-0.02'}
LOOK = ('eq=contrast=1.12:brightness=-0.03:saturation=0.8:gamma=0.94,'
        'colorbalance=rs=0.1:gs=-0.03:bs=-0.02:rm=0.07:gm=-0.025:bm=-0.035:rh=0.04:bh=-0.02')
def run(args): subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', *args], check=True)

segs, t = [], 0.
for i, sh in enumerate(C['shots']):
    d = sh['beats'] * BEAT; sp = sh.get('speed', 1); need = d * sp + .2
    z0, z1 = sh.get('zoom', [1, 1]); z = f"({z0}+({z1}-{z0})*t/{d})"
    if fmt == 'wide':
        frame = f"scale={W}:{H}:force_original_aspect_ratio=increase:flags=lanczos,crop={W}:{H}"
    else:
        frame = f"scale=-2:{H}:flags=lanczos,crop={W}:{H}:x='(iw-ow)*{sh.get('x', .5)}':y=0"
    slow = f",setpts=PTS/{sp},minterpolate=fps={FPS}:mi_mode=blend" if sp != 1 else ''
    ins = ['-ss', str(sh['ss']), '-t', str(need), '-i', os.path.join(src, sh['src'])]
    f = [f"[0:v]fps={FPS}{slow},{frame},scale=w='trunc({W}*{z}/2)*2':h='trunc({H}*{z}/2)*2':eval=frame:flags=bicubic,crop={W}:{H},setsar=1,{LOOKS.get(sh.get('look'), LOOK)}[b0]"]
    last, k = 'b0', 1
    for name in ('embers', 'mist'):
        op = sh.get(name, 0)
        if not op: continue
        ins += ['-stream_loop', '-1', '-ss', str(i * 1.3), '-t', str(d + .2), '-i', os.path.join(src, C['overlays'][name]['src'])]
        f.append(f"[{k}:v]fps={FPS},scale={W}:{H}:force_original_aspect_ratio=increase,crop={W}:{H},setsar=1,format=gbrp[o{k}];"
                 f"[{last}]format=gbrp[g{k}];[g{k}][o{k}]blend=all_mode=screen:all_opacity={op}[m{k}]"); last = f'm{k}'; k += 1
    f.append(f"[{last}]trim=duration={d:.4f},setpts=PTS-STARTPTS,format=yuv420p[v]")
    seg = os.path.join(work, f'seg{i:02d}.mp4')
    run([*ins, '-filter_complex', ';'.join(f), '-map', '[v]', '-an', '-r', str(FPS), '-c:v', 'libx264', '-crf', '12', '-preset', 'medium', seg])
    segs.append((seg, t, d)); t += d
    print(f'{i + 1:2d} {sh["note"]} ({d:.1f}s)')

cut_end = t; END = C['end_beats'] * BEAT; total = cut_end + END
lst = os.path.join(work, 'list.txt'); open(lst, 'w').write(''.join(f"file '{s}'\n" for s, _, _ in segs))
body = os.path.join(work, 'body.mp4'); run(['-f', 'concat', '-safe', '0', '-i', lst, '-c', 'copy', body])

# titles and end card, rendered in the site fonts at this size
cues = []
for c in C['titles']:
    s0 = segs[c['from']][1]; cues.append({'t0': s0 + c['beats'][0] * BEAT, 't1': s0 + c['beats'][1] * BEAT, 'pos': c.get('pos', 'center'), 'label': '', 'text': c['text']})
tl = os.path.join(work, 'timeline.json'); json.dump({'cues': cues}, open(tl, 'w'))
subprocess.run(['node', os.path.join(HERE, 'titles.cjs'), work], check=True, env={**os.environ, 'TIMELINE': tl, 'TW': str(W), 'TH': str(H), 'TSTYLE': 'quiet'}, stdout=subprocess.DEVNULL)
subprocess.run([sys.executable, os.path.join(HERE, 'score2.py'), os.path.join(work, 'score.wav'), json.dumps({'beat': BEAT, 'cuts': [s for _, s, _ in segs], 'end': cut_end, 'total': total, 'titles': [q['t0'] for q in cues]})], check=True)

# assemble: body, a rush to white at the end of the cut, the end card from white to black, titles, letterbox, grain
ins = ['-i', body, '-loop', '1', '-framerate', str(FPS), '-t', str(END), '-i', os.path.join(work, 'end.png')]
for k in range(len(cues)): ins += ['-loop', '1', '-framerate', str(FPS), '-t', str(total), '-i', os.path.join(work, f'cue{k}.png')]
ins += ['-i', os.path.join(work, 'score.wav')]
f = [f"[0:v]fade=t=in:st=0:d=1.2,fade=t=out:st={cut_end - 0.7:.3f}:d=0.7:color=white[body]",
     f"[1:v]scale={W}:{H},setsar=1,format=yuv420p,fade=t=in:st=0:d=1.4:color=white[endc]",
     "[body][endc]concat=n=2:v=1:a=0[x0]"]
prev = 'x0'
for k, q in enumerate(cues):
    f.append(f"[{2 + k}:v]format=rgba,fade=t=in:st={q['t0']:.3f}:d=0.6:alpha=1,fade=t=out:st={q['t1'] - 0.5:.3f}:d=0.5:alpha=1[c{k}];[{prev}][c{k}]overlay=format=auto[y{k}]"); prev = f'y{k}'
bars = f",drawbox=x=0:y=0:w={W}:h={(H - round(W / 2.39)) // 2}:color=black:t=fill,drawbox=x=0:y={H - (H - round(W / 2.39)) // 2}:w={W}:h={(H - round(W / 2.39)) // 2}:color=black:t=fill" if fmt == 'wide' else ''
f.append(f"[{prev}]vignette=angle=PI/4.6,noise=alls=5:allf=t+u{bars},format=yuv420p[vout]")
run([*ins, '-filter_complex', ';'.join(f), '-map', '[vout]', '-map', f'{2 + len(cues)}:a', '-t', f'{total:.3f}',
     '-c:v', 'libx264', '-preset', 'slow', '-crf', '16', '-pix_fmt', 'yuv420p', '-profile:v', 'high', '-c:a', 'aac', '-b:a', '256k', '-movflags', '+faststart', out])
print(f'teaser -> {out} ({total:.1f}s, {W}x{H})')
