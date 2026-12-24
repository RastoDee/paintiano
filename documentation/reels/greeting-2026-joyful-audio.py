# v3, the joyful one: We Wish You, whole tune (C) -> Deck the Halls, first line (A) -> Joy to the World, whole verse (D, home from A)
import numpy as np,subprocess
SR=48000
L=lambda f:np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f,'-ac','2','-ar','48000','-f','f32le','-'],capture_output=True).stdout,np.float32).reshape(-1,2)
ww,dh,jw=L('a_ww/raw.wav'),L('a_dh/raw.wav'),L('a_jw/raw.wav'); T=42.8; out=np.zeros((int(T*SR),2),np.float32)
def put(x,src,end,at,fade,off):   # src/end = seconds in the score; off = where score 0 lies in the recording; at = second in the video
    a=int((src+off)*SR); b=int((end+off)*SR); y=x[a:b].copy(); n=int(.008*SR); y[:n]*=np.linspace(0,1,n)[:,None]; m=int(fade*SR); y[-m:]*=(np.cos(np.linspace(0,np.pi,m))*.5+.5)[:,None]
    i=int(at*SR); y=y[:len(out)-i]; out[i:i+len(y)]+=y
put(ww,0,10.41,.3,.5,.122); put(dh,3.16,9.46,11.2,.35,.150); put(jw,2.61,27.36,17.9,1.6,.125)
out.tofile('mix3.f32')
subprocess.run('ffmpeg -v error -y -f f32le -ar 48000 -ac 2 -i mix3.f32 -af volumedetect,ebur128 -f null - ; ffmpeg -hide_banner -f f32le -ar 48000 -ac 2 -i mix3.f32 -af ebur128=peak=true -f null - 2>&1 | tail -14 | grep -E "I:|Peak:"',shell=True)
