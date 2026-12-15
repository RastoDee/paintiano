# the tour video: frames (times.json) + the sound blocks placed by their wall-clock time (audio.json, audio_<n>.raw) → mp4 720x1280
import json,sys,os,subprocess,numpy as np
d=sys.argv[1]; outp=sys.argv[2]; ad=sys.argv[3] if len(sys.argv)>3 else d   # ad: the pass the sound comes from (cues line the two up)
J=json.load(open(f'{d}/times.json')); ts=J['times']; fr=sorted(os.listdir(f'{d}/f')); t0=ts[0]
cv=dict((k,t) for k,t in json.load(open(f'{d}/cues.json'))); ca=dict((k,t) for k,t in json.load(open(f'{ad}/cues.json')))
A=json.load(open(f'{ad}/audio.json')); Ja=json.load(open(f'{ad}/times.json')); ta0=(Ja['times'][0] if Ja['times'] else Ja['tRec0']/1000.0)
SR=A[0]['sr'] if A else 48000; dur=ts[-1]-t0+0.1; mix=np.zeros((int(dur*SR)+SR,2),np.float32)
keys=[k for k,_ in json.load(open(f'{d}/cues.json'))]
def map_t(ta):   # sound-pass time (s from its start) → video time, piecewise by the cues
  for i in range(len(keys)-1,-1,-1):
    k=keys[i]
    if ta>=ca[k]: return cv[k]+(ta-ca[k])
  return ta
for ci,c in enumerate(A):
  raw=np.fromfile(f'{ad}/audio_{ci}.raw',dtype=np.int16).reshape(-1,2).astype(np.float32)/32767
  if c['sr']!=SR: print('sr',c['sr'])
  pos=0; cur=None
  for t,n in zip(c['t'],c['n']):
    blk=raw[pos:pos+n//2]; pos+=n//2
    want=int(map_t(t/1000.0-ta0)*SR)
    if cur is None or abs(want-cur)>int(1.5*SR): cur=want   # the processor hands blocks late when the page is busy, but none is lost: they follow each other; only a long real gap moves the cursor
    if 0<=cur<len(mix)-len(blk): mix[cur:cur+len(blk)]+=blk
    cur+=len(blk)
mix=mix[:int(dur*SR)]; pk=np.abs(mix).max(); print('peak',round(float(pk),3))
if pk>0.98: mix*=0.98/pk
(mix*32767).astype(np.int16).tofile(f'{d}/mix.raw')
with open(f'{d}/list.txt','w') as L:
  for i,f in enumerate(fr):
    du=(ts[i+1]-ts[i]) if i+1<len(ts) else 0.05
    L.write(f"file 'f/{f}'\nduration {du:.4f}\n")
  L.write(f"file 'f/{fr[-1]}'\n")
subprocess.run(['ffmpeg','-loglevel','error','-y','-f','concat','-safe','0','-i',f'{d}/list.txt','-f','s16le','-ar',str(SR),'-ac','2','-i',f'{d}/mix.raw',
 '-vf','fps=30,scale=720:1280,format=yuv420p','-c:v','libx264','-crf','27','-preset','slow','-movflags','+faststart','-c:a','aac','-b:a','128k','-shortest',outp],check=True)
