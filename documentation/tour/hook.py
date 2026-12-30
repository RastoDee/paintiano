f='/tmp/pw/src/paintiano.jsx';s=open('/home/user/paintiano/src/paintiano.jsx',encoding='utf8',newline='').read()
def r(a,b):
    global s;assert s.count(a)==1,(a,s.count(a));s=s.replace(a,b)
r("      const c = C || { vel:1, tail:1, piano:true };","      if(!_off&&window.__nl){try{const _n=Tone.getContext().rawContext.currentTime;window.__nl.push({k:'n',i:api.__id,t:performance.now()+((typeof time==='number'?time:_n)-_n)*1000,m:Tone.Frequency(note).toMidi(),d:dur,g:gain,r:raw,s:S0&&{...S0}})}catch(_){}}\r\n      const c = C || { vel:1, tail:1, piano:true };")
r("    triggerRelease(note, time){ each","    triggerRelease(note, time){ if(!_off&&window.__nl)try{window.__nl.push({k:'r',i:api.__id,t:performance.now(),m:Tone.Frequency(note).toMidi()})}catch(_){} each")
r("    releaseAll(time){ each","    releaseAll(time){ if(!_off&&window.__nl)window.__nl.push({k:'x',i:api.__id,t:performance.now()}); each")
r("  let _off = !!opts.offline;","  api.__id=(window.__pid=(window.__pid||0)+1);\r\n  let _off = !!opts.offline;")
s+="""
window.__nl=[];
window.__render=async(N,dur,sound)=>{const buffer=await Tone.Offline(async ctx=>{let sp;await new Promise(ok=>{sp=pfPiano({all:true,offline:true,sound,onload:ok,onerror:ok});sp.toDestination();setTimeout(ok,15000)});ctx._k=sp;for(const n of N){try{sp.triggerAttackRelease(Tone.Frequency(n.m,'midi').toNote(),n.d,n.t,n.g,n.r)}catch(e){console.log('ERRn',e.message)}}},dur,2,44100);const w=audioBufferToWav(buffer.get?buffer.get():buffer);const u=new Uint8Array(await w.arrayBuffer());let o='';for(let i=0;i<u.length;i+=32768)o+=String.fromCharCode(...u.subarray(i,i+32768));return btoa(o)};
"""
open(f,'w',encoding='utf8',newline='').write(s)
