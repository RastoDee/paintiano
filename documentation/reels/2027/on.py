import subprocess,numpy as np,json,mido
M={k:v for k,v in json.load(open('mel.json')).items()}
for n,k,b,L,s in [('prva-noc-roka-307','noct',60/138,.2,0),('novorocna-uspavanka-307','lull',60/84,.2,0),('polnocny-ohnostroj','auld2',.625,.2,0),('zvonenie-1902','vals2',.375,.3,0),('reel-bez-zvuku','birthday2',60/104,1.6,18),('si-jeden-ton','cancan',0,.3,0),('obraz-ktory-sa-nekonci','canon2',0,0,0)]:
    a=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f'out/{n}.mp4','-ac','1','-ar','16000','-f','s16le','-'],capture_output=True).stdout,np.int16).astype(float)
    e=np.array([np.log(1e3+np.abs(np.fft.rfft(a[i:i+512]*np.hanning(512)))) for i in range(0,len(a)-512,80)]);d=np.maximum(0,np.diff(e,axis=0)).sum(1);o=[]
    if b: T=[L+m[0]*b for m in M[k] if m[0]>=s]
    else:
        t=0;T=set()
        for m in mido.MidiFile(f'mid/{k}.mid'):
            t+=m.time
            if m.type=='note_on' and m.velocity: T.add(round(t-(22.857 if k=='canon2' else 0)+L,3))
        T=sorted(x for x in T if .2<x<len(a)/16000-.3)
    for t in T:
        j=int(t*200);lo=max(0,j-30);w=d[lo:j+20];o.append((lo+int(np.argmax(w))+4)/200-t)
    o=np.array(o)*1000;print(n,len(o),'median ms',round(np.median(o)),'within 40 of median',round(np.mean(np.abs(o-np.median(o))<40)*100),'%','first sound',round(np.argmax(np.abs(a)>400)/16000,2),'len',len(a)/16000)
