# every scheduled note vs the sound in the finished track
import json,subprocess,numpy as np
r=subprocess.run(['ffmpeg','-v','error','-i','/tmp/w/out-SK.m4a','-ac','1','-ar','24000','-f','f32le','-'],capture_output=True).stdout;a=np.frombuffer(r,'f4')
n=512;h=48;S=np.vstack([np.log1p(200*np.abs(np.fft.rfft(np.lib.stride_tricks.sliding_window_view(a[max(0,i):i+240000+n],n)[::h][:5000]*np.hanning(n)))).astype('f4') for i in range(0,len(a)-n,240000)])
fl=np.maximum(0,np.diff(S,axis=0)).sum(1)
for s in json.load(open('sec.json')):
    q=np.unique(np.round([t for t in s['on'] if s['a']+.05<t<s['b']-.5],3));d=[]
    for x in q:
        i=int((x*24000-n/2)/h);w=fl[max(0,i-20):i+21]
        if len(w)>20:d.append((w.argmax()-20)*2)
    d=np.array(d);d=d-np.median(d);print('%.1f-%.1f'%(s['a'],s['b']),'n',len(d),'within 6ms %.0f%%  15ms %.0f%%'%(100*np.mean(abs(d)<=6),100*np.mean(abs(d)<=15)))
