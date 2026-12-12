import numpy as np,subprocess,mido,sys
def load(f):
    raw=subprocess.run(['ffmpeg','-loglevel','error','-i',f,'-ac','1','-ar','48000','-f','s16le','-'],capture_output=True).stdout
    return np.frombuffer(raw,dtype=np.int16)/32768
def onsets(x,sr=48000,h=240):
    # spectral flux
    n=1024; w=np.hanning(n); fr=[np.abs(np.fft.rfft(x[i:i+n]*w)) for i in range(0,len(x)-n,h)]; S=np.array(fr); S=np.log1p(50*S)
    fl=np.maximum(S[1:]-S[:-1],0).sum(1); fl=fl/fl.max()
    pk=[i for i in range(5,len(fl)-5) if fl[i]>.12 and fl[i]==fl[i-4:i+5].max()]
    return np.array(pk)*h/sr+n/2/sr, fl
m=mido.MidiFile(sys.argv[2]); t=0; on=[]
for msg in m:
    t+=msg.time
    if msg.type=='note_on' and msg.velocity>0: on.append(t)
on=np.unique(np.round(np.array(on)-on[0],3))
x=load(sys.argv[1]); o,_=onsets(x); 
# global offset by first loud
best=max(np.arange(-.3,1.5,.005),key=lambda d: sum(np.min(np.abs(o-(t+d)))<.03 for t in on[on<10]))
print('offset',round(best,3),'audio len',round(len(x)/48000,1))
dev=[]; 
for t in on[on<len(x)/48000-1]:
    j=np.argmin(np.abs(o-(t+best))); dev.append((t,o[j]-(t+best)))
dev=np.array(dev)
for a in range(0,int(dev[-1,0])+1,5):
    seg=dev[(dev[:,0]>=a)&(dev[:,0]<a+5)]
    if len(seg): print(f"{a:3d}-{a+5:3d}s  notes {len(seg):3d}  median dev {np.median(seg[:,1])*1000:6.0f} ms  matched<30ms {np.mean(np.abs(seg[:,1])<.03)*100:4.0f}%  worst {np.abs(seg[:,1]).max()*1000:5.0f} ms")
