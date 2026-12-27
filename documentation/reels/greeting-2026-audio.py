# Medley: Silent Night lines 1-4 (F) -> We Wish You, whole tune (C) -> Silent Night "sleep in heavenly peace" (starts on C, home to F)
import numpy as np,subprocess
SR=48000
L=lambda f:np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f,'-ac','2','-ar','48000','-f','f32le','-'],capture_output=True).stdout,np.float32).reshape(-1,2)
sn,ww=L('a_sn/raw.wav'),L('a_ww/raw.wav'); T=44.5; out=np.zeros((int(T*SR),2),np.float32)
def put(x,src,end,at,fade,off):   # src/end = seconds in the score; off = where score 0 lies in the recording; at = second in the video
    a=int((src+off)*SR); b=int((end+off)*SR); y=x[a:b].copy(); n=int(.008*SR); y[:n]*=np.linspace(0,1,n)[:,None]; m=int(fade*SR); y[-m:]*=(np.cos(np.linspace(0,np.pi,m))*.5+.5)[:,None]
    i=int(at*SR); y=y[:len(out)-i]; out[i:i+len(y)]+=y
put(sn,8.57,23.91,.4,.8,.130); put(ww,0,10.41,16.28,.55,.122); put(sn,42.86,59.98,27.28,2.6,.130)
out.tofile('mix.f32')
subprocess.run('ffmpeg -v error -y -f f32le -ar 48000 -ac 2 -i mix.f32 -af volumedetect,ebur128 -f null - ; ffmpeg -hide_banner -f f32le -ar 48000 -ac 2 -i mix.f32 -af ebur128=peak=true -f null - 2>&1 | tail -14 | grep -E "I:|Peak:"',shell=True)
