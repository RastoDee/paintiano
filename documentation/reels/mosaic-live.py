# The "every note its own colour" opening of the reel "A note has a colour": the app's Mosaic of Clair de lune, tile by tile
# in time with the music (chord times from window.__pfChords(), saved as cl_chords.json), zooming out slowly.
# Input: img/ml/l001..l012.png from mp2.cjs. Output: img/mlive/f000..f227.png (30 fps, 7.6 s).
from PIL import Image
import json,os,numpy as np
c=json.load(open('cl_chords.json')); t0=c[0]['t']; T=[(x['t']-t0)/1000 for x in c]
ims={l:Image.open(f'img/ml/l{l:03d}.png').convert('RGB') for l in range(1,13)}
bg=(4,4,10); W,H=ims[1].size; D=7.6; FPS=30; N=int(D*FPS); os.makedirs('img/mlive',exist_ok=True)
for f in range(N):
    t=f/FPS; lim=max(1,sum(1 for x in T if x<=t+0.02)); im=ims[min(lim,12)]
    p=(f/(N-1))**1.4; w=330+(820-330)*p; h=w*16/9; cx=108+(410-108)*p; cy=37+60*p; x0=cx-w/2; y0=cy-h/2
    can=Image.new('RGB',(int(np.ceil(w))+2,int(np.ceil(h))+2),bg)
    sx0=max(0,int(x0)); sy0=max(0,int(y0)); sx1=min(W,int(x0+w)+1); sy1=min(H,int(y0+h)+1)
    can.paste(im.crop((sx0,sy0,sx1,sy1)),(sx0-int(x0),sy0-int(y0)))
    can.crop((0,0,int(w),int(h))).resize((1080,1920),Image.NEAREST).save(f'img/mlive/f{f:03d}.png')
