import subprocess,json,sys,os
FPS=30; XF=0.25
def run(a): subprocess.run(['ffmpeg','-loglevel','error','-y']+a,check=True)
def seg(i,s,tmp):
    out=f'{tmp}/s{i}.mp4'; d=s['dur']; k=s['kind']; card=s.get('card')
    zm=s.get('zm',0.06); fx=s.get('fx',0.5); fy=s.get('fy',0.5)
    zoom=lambda n: f"zoompan=z='1+{zm}*pow(on/{n},1.6)':x='iw*{fx}-(iw/zoom*{fx})':y='ih*{fy}-(ih/zoom*{fy})':d=1:s=1080x1920:fps={FPS}"
    if k=='build':
        bd=s.get('bdur',1.5); src=f"img/{s['src']}"; nb=len([f for f in os.listdir(src) if f.startswith('b')])
        hold=d-bd; nh=int(hold*FPS)
        v=f"[0:v]fps={FPS},setpts=PTS*{bd*FPS/nb}/1*{1/FPS}*{FPS},trim=duration={bd},setpts=PTS-STARTPTS,scale=1080:1920,format=yuv420p[b];[1:v]scale=2160:3840,{zoom(nh)},trim=duration={hold},format=yuv420p[h];[b][h]concat=n=2:v=1:a=0[v0]"
        ins=['-framerate',str(nb/bd),'-i',f'{src}/b%03d.png','-loop','1','-t',str(hold),'-i',f'{src}/full.png']
        v=f"[0:v]fps={FPS},scale=1080:1920,format=yuv420p[b];[1:v]scale=2160:3840,{zoom(nh)},trim=duration={hold},format=yuv420p[h];[b][h]concat=n=2:v=1:a=0[v0]"
    elif k=='seq':
        ins=['-framerate',str(FPS),'-i',f"img/{s['src']}/f%03d.png"]; v=f"[0:v]scale=1080:1920,format=yuv420p,fps={FPS}[v0]"
    elif k=='still':
        n=int(d*FPS); ins=['-loop','1','-t',str(d),'-i',f"img/{s['src']}/full.png"]; v=f"[0:v]scale=2160:3840,{zoom(n)},trim=duration={d},format=yuv420p[v0]"
    elif k in ('tri','duo'):
        srcs=s['src']; m=len(srcs); w=1080//m; ins=[]
        for x in srcs: ins+=['-loop','1','-t',str(d),'-i',f'img/{x}/full.png']
        parts=''.join(f"[{j}:v]crop={w}:1920:(iw-{w})/2:0[p{j}];" for j in range(m))
        v=parts+''.join(f'[p{j}]' for j in range(m))+f"hstack={m},format=yuv420p,fps={FPS}[v0]"
        if m==2: v=v  # 540 each
    elif k=='end':
        ins=['-loop','1','-t',str(d),'-i',f"cards/{card}.png"]; v=f"[0:v]scale=1080:1920,format=yuv420p,fps={FPS}[v0]"; card=None
    n_in=len(ins)//(4 if k!='build' else 1)
    if card:
        idx=sum(1 for a in ins if a=='-i')
        ins+=['-loop','1','-t',str(d),'-i',f'cards/{card}.png']
        v+=f";[{idx}:v]format=rgba,fade=t=in:st=0.15:d=0.35:alpha=1[c];[v0][c]overlay=format=auto,format=yuv420p[v]"
    else: v+=";[v0]null[v]"
    run(ins+['-filter_complex',v,'-map','[v]','-t',str(d),'-r',str(FPS),'-c:v','libx264','-crf','16','-preset','medium',out])
    return out
spec=json.load(open(sys.argv[1])); out=sys.argv[2]; tmp=out+'.tmp'; os.makedirs(tmp,exist_ok=True)
files=[seg(i,s,tmp) for i,s in enumerate(spec['segs'])]
# xfade chain
ins=[]; [ins.extend(['-i',f]) for f in files]
f=''; prev='[0:v]'; t=0
for i in range(1,len(files)):
    t+=spec['segs'][i-1]['dur']-XF
    f+=f"{prev}[{i}:v]xfade=transition={spec.get('tr',['fade'])[(i-1)%len(spec.get('tr',['fade']))]}:duration={XF}:offset={t:.3f}[x{i}];"; prev=f'[x{i}]'
total=t+spec['segs'][-1]['dur']
# audio
aud=spec['audio']; base=len(files)
for a in aud: ins+=['-i',a['file']]
af=''
for j,a in enumerate(aud):
    st=a['at']; ln=a['len']; fi=a.get('fin',0.05); fo=a.get('fout',0.3)
    af+=f"[{base+j}:a]atrim=start={a.get('from',0)}:duration={ln},asetpts=PTS-STARTPTS,afade=t=in:st=0:d={fi},afade=t=out:st={ln-fo}:d={fo},adelay={int(st*1000)}|{int(st*1000)}[a{j}];"
af+=''.join(f'[a{j}]' for j in range(len(aud)))+f"amix=inputs={len(aud)}:normalize=0,afade=t=out:st={total-1.2:.2f}:d=1.2,atrim=duration={total:.3f}[au]"
run(ins+['-filter_complex',f+af,'-map',prev,'-map','[au]','-c:v','libx264','-crf','18','-preset','medium','-pix_fmt','yuv420p','-c:a','aac','-b:a','192k','-movflags','+faststart','-t',f'{total:.3f}',out])
print(out,round(total,2))
