# v4: Silent Night, one whole verse uncut (score 8.57-59.98), the app's own piano played like an old record in a bar after closing:
# 6 % slower and lower (as a slow turntable), softer top, a little warmth, wow, a small room, faint crackle. No other recording is used.
import numpy as np,subprocess
SR=48000; Q=.94; T=56.4
x=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i','a_sn/raw.wav','-ac','2','-ar','48000','-f','f32le','-'],capture_output=True).stdout,np.float32).reshape(-1,2).astype(np.float64)
t=np.arange(int(T*SR))/SR; at=.4
src=(8.57+.130)+(t-at)*Q+.0011*np.sin(2*np.pi*.55*t)+.0002*np.sin(2*np.pi*4.3*t)   # turntable speed + wow
p=src*SR; ok=(t>=at)&(src<59.98+.13); y=np.zeros((len(t),2))
i=np.floor(p[ok]).astype(int); f=(p[ok]-i)[:,None]; a,b,c,d=x[i-1],x[i],x[i+1],x[i+2]
y[ok]=b+.5*f*(c-a+f*(2*a-5*b+4*c-d+f*(3*(b-c)+d-a)))
n=int(.008*SR); k=int(at*SR); y[k:k+n]*=np.linspace(0,1,n)[:,None]
e=np.nonzero(ok)[0][-1]; m=int(3*SR); y[e-m+1:e+1]*=(np.cos(np.linspace(0,np.pi,m))*.5+.5)[:,None]
def filt(z,g): F=np.fft.rfftfreq(len(z),1/SR); return np.fft.irfft(np.fft.rfft(z,axis=0)*g(F)[:,None],len(z),axis=0)
y/=abs(y).max(); y=np.tanh(1.5*y)/1.5*1.1
y=filt(y,lambda F:(1/np.sqrt(1+(F/4300)**4))*(1+.45/(1+(F/210)**2))*(F**2/(F**2+38**2)))
r=np.random.default_rng(24); L=int(1.5*SR); ir=r.standard_normal((L,2))*np.exp(-np.arange(L)/SR*4.2)[:,None]; ir[:int(.014*SR)]=0; ir=filt(ir,lambda F:1/(1+(F/2300)**2)); ir/=np.sqrt((ir**2).sum(0))
N=len(y)+L; w=np.fft.irfft(np.fft.rfft(y,N,axis=0)*np.fft.rfft(ir,N,axis=0),N,axis=0)[:len(y)]; y=y+.20*w
h=filt(r.standard_normal((len(y),1)),lambda F:np.exp(-((F-900)/1600)**2)); h/=h.std()
cr=np.zeros(len(y)); 
for q in r.integers(0,len(y)-200,int(T*5)): cr[q:q+90]+=r.choice([-1,1])*r.exponential(.5)*np.exp(-np.arange(90)/14)
cr=filt(cr[:,None],lambda F:1/(1+(F/5000)**2)); env=np.clip(np.minimum(t/.3,(T-t)/2),0,1)[:,None]
y=y/abs(y).max(); y=y+env*(h*.0011+cr*.012); y*=.8/abs(y).max(); y.astype(np.float32).tofile('mix4.f32')
