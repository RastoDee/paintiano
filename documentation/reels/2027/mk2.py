exec(open('mk.py').read().split('# 1 Auld')[0])
def ch(s,t,d,v): return [(t,d,p(x),v) for x in s.split(',')]
def W(fn,n,bpm):
    n=[(round(t,4),d,k,max(20,min(118,int(v)))) for t,d,k,v in n]
    # one key never twice at the same moment
    b={}
    for t,d,k,v in n:
        q=b.get((t,k)); b[(t,k)]=(t,max(d,q[1]),k,max(v,q[3])) if q else (t,d,k,v)
    n=sorted(b.values()); o=[]
    for i,(t,d,k,v) in enumerate(n):
        nx=[u for u,_,kk,_ in n[i+1:i+60] if kk==k]
        if nx and t+d>nx[0]-.03: d=max(.1,nx[0]-t-.03)
        o.append((t,d,k,v))
    write(fn,o,bpm)
# Auld: pickup + 8 bars
A="C5:1 F5:1.5 F5:.5 F5:1 A5:1 G5:1.5 F5:.5 G5:1 A5:.5 G5:.5 F5:1.5 F5:.5 A5:1 C6:1 D6:3 D6:1 C6:1.5 A5:.5 A5:1 F5:1 G5:1.5 F5:.5 G5:1 A5:.5 G5:.5 F5:1.5 D5:.5 D5:1 C5:1 F5:6"
n=[(t,d,k,88+(t>16)*12) for t,d,k,_ in mel(A)[0]]
n+=[(t,d,k-12,v-24) for t,d,k,v in n if t>=16]
H="F2,C3,A3|F2,C3,A3|C2,G2,Bb2,E3|C2,G2,Bb2,E3|F2,C3,A3|F2,C3,Eb3,A3|Bb1,F2,D3|Bb1,F2,D3|F2,C3,A3|F2,C3,A3|C2,G2,Bb2,E3|C2,G2,Bb2,E3|Bb1,F2,D3|G2,D3,Bb3;C2,G2,E3".split('|')
for i,h in enumerate(H):
    t=1+2*i
    if ';' in h:
        a,b=h.split(';'); n+=ch(a,t,1,58)+ch(b,t+1,1,62); continue
    q=h.split(','); 
    seq=[0,1,2,1] if len(q)==3 else [0,1,2,3]
    n+=[(t+j*.5,1.0,p(q[k]),(50 if j else 64)+(i>7)*8) for j,k in enumerate(seq)]
for j,k in enumerate("F1,F2,C3,A3,C4,F4".split(',')): n.append((29+j*.0,6,p(k),74))
for j,k in enumerate("A5,C6,F6,A6".split(',')): n.append((30+j*.5,5-j*.5,p(k),62))
W('auld2',n,96)
# Birthday: four lines and a tag
L=["C5:.75 C5:.25 D5:1 C5:1 F5:1 E5:2","C5:.75 C5:.25 D5:1 C5:1 G5:1 F5:2","C5:.75 C5:.25 C6:1 A5:1 F5:1 E5:1 D5:1","Bb5:.75 Bb5:.25 A5:1 F5:1 G5:1 F5:2"]
n=[];mm=[]
HH=[[("F2,A3,C4",1),("C3,G3,Bb3",4)],[("C3,E3,Bb3",1),("F2,A3,C4",4)],[("F2,A3,C4",1),("Bb2,F3,D4",4)],[("F2,A3,C4",1),("C3,E3,Bb3",3),("F2,A3,C4",4)]]
for i,l in enumerate(L+[L[3]]):
    k=min(i,3); a=mel(l,6*i,92 if i<3 else 100+6*(i>3))[0]; n+=a
    if i>=3: n+=[(t,d,q-12,v-18) for t,d,q,v in a]
    if i==4: n+=[(t,d,q+12,v-30) for t,d,q,v in a if t>24.9]
    for c,b in HH[k]:
        q=c.split(','); t=6*i+b
        ln=2 if k==3 and b==1 else 1 if k==3 and b==3 else 3
        if i==4 and b==4: n+=ch("F1,F2,C3,A3,C4,F4",t,6,84); continue
        n.append((t,ln,p(q[0]),66))
        for j in range(1,min(ln,3 if not(b==4) else 2)): n+=[(t+j,.9,p(x),50) for x in q[1:]]
        if i>=3: n+=[(t,.9,p(x),58) for x in q[1:]]
W('birthday2',n,104)
# Gran Vals
P="E6:.5 D6:.5 F#5:1 G#5:1 C#6:.5 B5:.5 D5:1 E5:1 B5:.5 A5:.5 C#5:1 E5:1 A5:3"
n=mel(P,0,92)[0]
HV=["E2,G#3,D4","E2,B3,D4","A2,E3,C#4","A2,E3,C#4"]
for r in (1,2,3):
    a=mel(P,12*r,90+6*r,-12 if r==1 else 0)[0]; n+=a
    if r>1: n+=[(t,d,q-12,v-20) for t,d,q,v in a]
    for i,h in enumerate(HV):
        q=h.split(','); t=12*r+3*i
        if r==3 and i==3: n+=ch("A1,A2,E3,A3,C#4,E4",t,7,80); continue
        n.append((t,1.4,p(q[0]) - (12 if r==3 else 0),68))
        for j in (1,2): n+=[(t+j,.8,p(x) - (12 if r==1 else 0),46+4*r) for x in q[1:]]
for j,k in enumerate("C#6,E6,A6".split(',')): n.append((46+j*.5,5,p(k),58))
W('vals2',n,160)
# Canon: X Y X Y
src=open('mk.py').read(); exec(src[src.index('n=[]; bass='):src.index("for r,v in enumerate(V)")])
n=[]
for r in range(4):
    t=16*r
    if r%2==0:
        n+=mel(V[3],t,80,12)[0]; n+=[(a,b,c,56) for a,b,c,_ in mel(V[2],t)[0]]
    else:
        n+=mel(V[5],t,92)[0]; n+=[(a,b,c,50) for a,b,c,_ in mel(V[2],t)[0]]
    for i in range(8):
        q=tri[i].split(',')
        for j in range(4): n.append((t+2*i+j*.5,1.2,p(q[[0,1,2,1][j]]),62 if j==0 else 46))
W('canon2',n,84)
# Can-can (Offenbach, 1858): theme three times
C="D5:2 E5:.5 G5:.5 F#5:.5 E5:.5 A5:1 A5:1 A5:.5 B5:.5 F#5:.5 G5:.5 E5:1 E5:1 E5:.5 G5:.5 F#5:.5 E5:.5 D5:.5 D6:.5 C#6:.5 B5:.5 A5:.5 G5:.5 F#5:.5 E5:.5"
HC=[("D2","A3,F#3"),("A2","G3,C#4"),("D2","A3,F#3"),("D2","A3,F#3"),("A2","G3,C#4"),("A2","G3,C#4"),("D2","A3,F#3"),None]
n=[]
for r in range(3):
    t=16*r; a=mel(C,t,[86,96,106][r],0)[0]; n+=a
    if r: n+=[(x,d,q-12,v-20) for x,d,q,v in a]
    if r==2: n+=[(x,d,q+12,v-26) for x,d,q,v in a]
    for i,h in enumerate(HC):
        u=t+2*i
        bars=[h,h] if h else [HC[0],HC[1]]
        for b in (0,1):
            B,K=bars[b]; n.append((u+b,.45,p(B)-(12 if r==2 else 0) if not(B=="D2" and r==2) else p("D1")+0,70+6*r)); n+=[(u+b+.5,.4,p(x),50+6*r) for x in K.split(',')]
n+=ch("D1,D2,A2,D3,F#3,A3,D4,D5,F#5,D6",48,5,104)
W('cancan',n,152)
