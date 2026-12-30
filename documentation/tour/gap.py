import sys,subprocess,numpy as np
for f in sys.argv[1:]:
    r=subprocess.run(['ffmpeg','-v','error','-i',f,'-ac','1','-ar','48000','-f','f32le','-'],capture_output=True).stdout
    a=np.frombuffer(r,'f4'); 
    # exact/near silence runs inside sound (buffer underruns) 
    z=np.abs(a)<2e-5; idx=np.flatnonzero(np.diff(np.r_[0,z.astype(int),0])); runs=[(s,e) for s,e in zip(idx[::2],idx[1::2]) if 48<e-s<9600]
    first=np.flatnonzero(~z)[0] if (~z).any() else 0
    good=[(round(s/48000,2),round((e-s)/48,1)) for s,e in runs if s>first and np.sqrt(np.mean(a[max(0,s-480):s]**2))>3e-3]
    # sudden level collapse: 5ms frames dropping >20 dB and coming back within 60ms
    h=240; e=10*np.log10(np.add.reduceat(a**2,np.arange(0,len(a),h))/h+1e-12)
    d=[i for i in range(3,len(e)-13) if e[i-1]>-45 and e[i]<e[i-1]-18 and max(e[i+1:i+13])>e[i-1]-8]
    print(f,round(len(a)/48000,1),'s silent-holes',len(good),good[:8],'collapses',len(d),[round(i*.005,2) for i in d[:8]])
