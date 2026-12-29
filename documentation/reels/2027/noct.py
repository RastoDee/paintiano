exec(open('mk2.py').read().split('# Auld')[0])
B="Bb4:1 G5:4 F5:1 G5:1 F5:3 Eb5:2 Bb4:1 G5:2 C5:1 C6:2 G5:1 Bb5:3 Ab5:2 G5:1 F5:4 G5:1 D5:1 Eb5:3 C5:3 Bb4:1 D6:1 C6:1 Bb5:.5 Ab5:.5 G5:.5 Ab5:.5 C5:.5 D5:.5 Eb5:14"
m=[(t,d,k,v) for t,d,k,v in mel(B,0,88)[0]]
sh={1:98,18:98,28:98,29:94}
n=[(t,d,k,sh.get(t,88 if d>=2 else 78)) for t,d,k,v in m]
# one chord for each dotted beat: bass, lower pair, upper pair
H="Eb2 G3,Bb3 Bb3,Eb4|Eb2 G3,Bb3 Bb3,Eb4|D2 Ab3,Bb3 Bb3,D4|Eb2 G3,Bb3 Bb3,Eb4|E2 G3,Bb3 Bb3,C4|C2 E3,Bb3 G3,C4|F2 Ab3,C4 C4,F4|F2 Ab3,C4 C4,F4|Bb1 F3,Ab3 Ab3,D4|B1 G3,D4 D4,F4|C2 G3,Eb4 C4,Eb4|A1 F3,Eb4 C4,Eb4|Bb1 F3,D4 Ab3,D4|Bb1 F3,Ab3 Ab3,D4".split('|')
for i,h in enumerate(H):
    a,b,c=h.split(); t=1+3*i
    n.append((t,2.9,p(a),60)); n+=ch(b,t+1,1.0,42)+ch(c,t+2,.95,42)
for x in "Eb2,Bb2,G3".split(','): n.append((43,13,p(x),58))
for j,x in enumerate("Bb3,Eb4,G4,Bb4,Eb5,G5".split(',')): 
    if x!='Eb5': n.append((44+j,12-j,p(x),44))
n.append((51,6,p('Eb6'),40))
W('noct',n,138)
import json
a=mel(B,0)[0]; write('m_noct',[(i*1.0,.9,k,90) for i,(t,d,k,v) in enumerate(a)],100)
M=json.load(open('mel.json'));M['noct']=[(t,d,k) for t,d,k,v in a];json.dump(M,open('mel.json','w'));print(len(a),a[-1],a[15])
import re,base64,glob
s=open('/home/user/paintiano/src/paintiano/03-i18n.jsx',encoding='utf8').read()
b=re.search(r'SAMPLE_MIDI_B64_GYMNOPEDIE\s*=\s*["\']([^"\']+)',s)[1]
j=open(glob.glob('/home/user/paintiano/dist/assets/play-*.js')[0],encoding='utf8').read();print(j.count(b),j.count('__pfFull'))
for x in ('noct','m_noct'): open(x+'.js','w',encoding='utf8').write(j.replace(b,base64.b64encode(open(f'mid/{x}.mid','rb').read()).decode()))
