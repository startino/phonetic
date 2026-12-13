import json, subprocess, sys, os, shlex
D = sys.argv[1]
marks = {m['name']: m['at'] for m in json.load(open(f'{D}/marks.json'))}
video_offset = float(open(f'{D}/video-offset.txt').read().strip()) if os.path.exists(f'{D}/video-offset.txt') else 0.0
def dur(p):
    return float(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',p]).decode().strip())
raw = f'{D}/raw/demo.webm'
popup = [f'{D}/raw/'+f for f in os.listdir(f'{D}/raw') if f.endswith('.webm') and f != 'demo.webm'][0]
total = dur(raw)
def seg_card(card, audio=None, hold=None):
    return {'kind':'card','card':f'{D}/cards/{card}.png','audio':audio and f'{D}/audio/{audio}.mp3','hold':hold}
def seg_clip(start_mark, end_mark, audio=None, min_len=None, src=None, start_shift=0.0, end_shift=0.0):
    src = src or raw
    t = dur(src)
    s = (marks[start_mark] if isinstance(start_mark, str) else start_mark) - (video_offset if isinstance(start_mark, str) else 0) + start_shift
    e = ((marks[end_mark] if isinstance(end_mark, str) else end_mark) - (video_offset if isinstance(end_mark, str) else 0) if end_mark is not None else t) + end_shift
    return {'kind':'clip','src':src,'start':max(0,s),'end':min(t,e),'audio':audio and f'{D}/audio/{audio}.mp3','min_len':min_len}
def seg_group(segs, audio=None):
    return {'kind':'group','segs':segs,'audio':audio and f'{D}/audio/{audio}.mp3'}
def seg_scene(name, audio=None):
    src = f'{D}/scenes/{name}.mp4'
    return {'kind':'clip','src':src,'start':0.0,'end':dur(src),'audio':audio and f'{D}/audio/{audio}.mp3','min_len':None,'freeze':True}
builders = {'card': seg_card, 'clip': seg_clip, 'scene': seg_scene}
def build(entry):
    kind = entry['kind']
    if kind == 'group':
        return seg_group([build(e) for e in entry['segs']], entry.get('audio'))
    if kind == 'clip' and entry.get('src') == 'popup':
        entry = {**entry, 'src': popup}
    args = {k: v for k, v in entry.items() if k != 'kind'}
    return builders[kind](**args)
plan = [build(e) for e in json.load(open(f'{D}/plan.json'))]
os.makedirs(f'{D}/segs', exist_ok=True)
parts = []
captions = []
timeline = 0.0
def fmt(t):
    h=int(t//3600); m=int(t%3600//60); sec=t%60
    return f"{h:02d}:{m:02d}:{sec:06.3f}".replace('.',',')
def caption_chunks(align_path, offset):
    a = json.load(open(align_path))
    chars = a['characters']; starts = a['character_start_times_seconds']; ends = a['character_end_times_seconds']
    words = []; cur = ''; ws = None
    for ch, st, en in zip(chars, starts, ends):
        if ch.isspace():
            if cur: words.append((cur, ws, en)); cur = ''; ws = None
        else:
            if ws is None: ws = st
            cur += ch
    if cur: words.append((cur, ws, ends[-1]))
    chunks = []; buf = []; bstart = None
    for w, st, en in words:
        if buf and (len(' '.join(x[0] for x in buf)) + len(w) + 1 > 44 or en - bstart > 3.6 or buf[-1][0].endswith(('.', '?', '!'))):
            chunks.append((' '.join(x[0] for x in buf), bstart, buf[-1][2])); buf = []; bstart = None
        if bstart is None: bstart = st
        buf.append((w, st, en))
    if buf: chunks.append((' '.join(x[0] for x in buf), bstart, buf[-1][2]))
    return [(t, offset + st, offset + en + 0.15) for t, st, en in chunks]
pending_card_audio = None
for i, seg in enumerate(plan):
    out = f'{D}/segs/{i:02d}.mp4'
    a = seg['audio']
    if seg['kind'] == 'card':
        length = (dur(a) + 0.9) if a else 3.2
        if a:
            cmd = ['ffmpeg','-y','-loop','1','-framerate','30','-i',seg['card'],'-i',a,'-t',f'{length:.3f}','-vf','scale=1440:900,format=yuv420p','-c:v','libx264','-preset','medium','-crf','18','-c:a','aac','-b:a','160k','-ar','44100','-ac','1','-af','apad','-shortest',out]
        else:
            cmd = ['ffmpeg','-y','-loop','1','-framerate','30','-i',seg['card'],'-f','lavfi','-i','anullsrc=r=44100:cl=mono','-t',f'{length:.3f}','-vf','scale=1440:900,format=yuv420p','-c:v','libx264','-preset','medium','-crf','18','-c:a','aac','-b:a','160k','-ar','44100','-ac','1','-shortest',out]
    else:
        pieces = seg['segs'] if seg['kind'] == 'group' else [seg]
        clip_len = sum(pc['end'] - pc['start'] for pc in pieces)
        target = max(clip_len, dur(a) + 0.6) if a else clip_len
        slow = target / clip_len if clip_len > 0 else 1
        inputs = []; fc = []
        for k, pc in enumerate(pieces):
            inputs += ['-ss', f"{pc['start']:.3f}", '-t', f"{pc['end']-pc['start']:.3f}", '-i', pc['src']]
            fc.append(f"[{k}:v]scale=1440:900,setsar=1,fps=30[v{k}]")
        concat = ''.join(f'[v{k}]' for k in range(len(pieces))) + f"concat=n={len(pieces)}:v=1:a=0[vc]"
        extra = target - clip_len
        if seg.get('freeze') and extra > 0.05:
            vf = f"[vc]tpad=stop_mode=clone:stop_duration={extra:.3f},format=yuv420p[v]"
        else:
            vf = f"[vc]setpts={slow:.5f}*PTS,format=yuv420p[v]" if slow > 1.01 else "[vc]format=yuv420p[v]"
        if a:
            cmd = ['ffmpeg','-y',*inputs,'-i',a,'-filter_complex',';'.join(fc+[concat,vf,f"[{len(pieces)}:a]apad[a]"]),'-map','[v]','-map','[a]','-t',f'{target:.3f}','-c:v','libx264','-preset','medium','-crf','18','-r','30','-c:a','aac','-b:a','160k','-ar','44100','-ac','1',out]
        else:
            cmd = ['ffmpeg','-y',*inputs,'-f','lavfi','-i','anullsrc=r=44100:cl=mono','-filter_complex',';'.join(fc+[concat,vf]),'-map','[v]','-map',f'{len(pieces)}:a','-t',f'{target:.3f}','-c:v','libx264','-preset','medium','-crf','18','-r','30','-c:a','aac','-b:a','160k','-ar','44100','-ac','1',out]
    subprocess.run(cmd, check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    parts.append(out)
    if a:
        align = a.replace('.mp3', '.align.json')
        if os.path.exists(align): captions += caption_chunks(align, timeline + 0.3 if seg['kind'] == 'card' else timeline)
    timeline += dur(out)
    print(i, seg['kind'], f"{dur(out):.1f}s")
with open(f'{D}/segs/list.txt','w') as f:
    for p in parts: f.write(f"file '{p}'\n")
with open(f'{D}/captions.srt','w') as f:
    for n,(t,st,en) in enumerate(captions,1):
        f.write(f"{n}\n{fmt(st)} --> {fmt(en)}\n{t}\n\n")
style = "FontName=Liberation Sans,FontSize=17,PrimaryColour=&H00ECECCB,OutlineColour=&H80000000,BackColour=&H90000000,BorderStyle=4,Outline=0,Shadow=0,MarginV=22,Alignment=2"
subprocess.run(['ffmpeg','-y','-f','concat','-safe','0','-i',f'{D}/segs/list.txt','-vf',f"subtitles={D}/captions.srt:force_style='{style}'",'-c:v','libx264','-preset','medium','-crf','18','-af','aresample=async=1:first_pts=0','-c:a','aac','-b:a','160k','-ar','44100','-ac','1','-movflags','+faststart',f'{D}/final.mp4'], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
print('captions', len(captions))
print('final', f"{dur(f'{D}/final.mp4'):.1f}s")
