import json,sys,os,subprocess
d=sys.argv[1]; outp=sys.argv[2]
J=json.load(open(f'{d}/times.json')); ts=J['times']
a0=float(open(f'{d}/audio_t0.txt').read())/1000.0
fr=sorted(os.listdir(f'{d}/f'))
t0=ts[0]
with open(f'{d}/list.txt','w') as L:
  for i,f in enumerate(fr):
    dur=(ts[i+1]-ts[i]) if i+1<len(ts) else 0.05
    L.write(f"file 'f/{f}'\nduration {dur:.4f}\n")
  L.write(f"file 'f/{fr[-1]}'\n")
off=a0-t0  # audio starts this many s after first frame
print('audio offset',round(off,3),'video len',round(ts[-1]-t0,2))
subprocess.run(['ffmpeg','-loglevel','error','-y','-f','concat','-safe','0','-i',f'{d}/list.txt','-itsoffset',f'{off:.3f}','-i',f'{d}/audio.webm',
 '-vf','fps=30,scale=1080:1920,format=yuv420p','-c:v','libx264','-crf','18','-preset','medium','-c:a','aac','-b:a','192k','-map','0:v','-map','1:a',outp],check=True)
