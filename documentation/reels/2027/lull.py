exec(open('mk2.py').read().split('# Auld')[0])
B="A4:.5 A4:.5 C5:1.5 A4:.5 A4:1 C5:2 A4:.5 C5:.5 F5:1 E5:1.5 D5:.5 D5:1 C5:1 G4:.5 A4:.5 Bb4:1 G4:1 G4:.5 A4:.5 Bb4:2 G4:.5 Bb4:.5 E5:.5 D5:.5 C5:1 E5:1 F5:8"
m=[(t,d,k,v) for t,d,k,v in mel(B,2,86)[0]]
n=list(m)+[(t,d,k+12,44) for t,d,k,v in m if t>=14]
H=[("F2","A3,C4")]*5+[("C3","G3,Bb3")]*2+[("C3","G3,Bb3")]
H=[H[0],H[1],("F2","A3,C4"),("F2","A3,C4"),("F2","A3,C4"),("C2","E3,Bb3"),("C2","E3,Bb3"),("C2","G3,Bb3")]
for i,(b,c) in enumerate(H):
    t=3*i; n.append((t,2.9,p(b),58)); n+=ch(c,t+1,.95,42)+ch(c,t+2,.9,38)
for j,k in enumerate("F2,C3,F3,A3,C4".split(',')): n.append((24+j*.0,8,p(k),56))
for j,k in enumerate("A5,C6,F6".split(',')): n.append((26+j,7-j,p(k),46))
W('lull',n,84)
import json
a=mel(B,2)[0]; write('m_lull',[(i*1.0,.9,k,90) for i,(t,d,k,v) in enumerate(a)],100)
M=json.load(open('mel.json'));M['lull']=[(t,d,k) for t,d,k,v in a];json.dump(M,open('mel.json','w'));print(len(a),a[-1])
import re,base64,glob
s=open('/home/user/paintiano/src/paintiano/03-i18n.jsx',encoding='utf8').read()
b=re.search(r'SAMPLE_MIDI_B64_GYMNOPEDIE\s*=\s*["\']([^"\']+)',s)[1]
j=open(glob.glob('/home/user/paintiano/dist/assets/play-*.js')[0],encoding='utf8').read();print(j.count(b),j.count('__pfFull'))
for x in ('lull','m_lull'): open(x+'.js','w',encoding='utf8').write(j.replace(b,base64.b64encode(open(f'mid/{x}.mid','rb').read()).decode()))
