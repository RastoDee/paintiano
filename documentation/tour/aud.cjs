// node aud.cjs LANG : renders the soundtrack offline (sample-accurate) from the notes the app played (v.json) and from the piece's own MIDI (mid.json)
const {open}=require('./lib.cjs');const fs=require('fs'),cp=require('child_process');const L=process.argv[2]||'SK';
const plan=JSON.parse(cp.execFileSync('node',['build.cjs',L,'json']));const C=plan.C,T=plan.T;
const V=t=>JSON.parse(fs.readFileSync(`t/${t}-${L}/v.json`));const mid=JSON.parse(fs.readFileSync('mid.json'));
const INST={ins5:'vibes',ins3:'hammond',ins0:'piano'};
const c=(t,x)=>C.find(q=>q.take===t&&(!x||q.x===x));const T_=(t,tt,x)=>{const q=c(t,x);return q.start+tt-q.in};   // take time → video time
const tapAt=(t,near)=>V(t).ev.filter(e=>e.k==='up'&&e.t<1e4).sort((a,b)=>Math.abs(a.t-near)-Math.abs(b.t-near))[0].t;
// sections: {n:notes [{t(video),m,d,g,r,inst}], a,b: from-to in the video, fi, fo}
const S=[];
const log=(t,a,b,o={})=>V(t).notes.filter(n=>n.k==='n'&&n.g>.002&&n.t>=a&&n.t<b).map(n=>({t:T_(t,n.t,o.x)+(o.sh||0),m:n.m,d:n.d,g:n.g,r:n.r,s:n.s}));
const midi=(f,from,at,to)=>mid[f].filter(n=>n.t>=from-.004&&n.t-from+at<to).map(n=>({t:n.t-from+at,m:n.m,d:n.d,g:n.g,r:n.r}));
const mk=(n,a,b,fi,fo)=>S.push({n,a,b,fi,fo});
const bT=T_('B',tapAt('B',5.6)),nT=T_('N',tapAt('N',5.2)),eT=T_('E',tapAt('E',4.6)),fT=T_('F',tapAt('F',.6)),gT=c('G').start;
{const A=V('A').notes.filter(n=>n.k==='n'&&n.g>.002);// Promenade: the opening, and on until the new song is chosen
 const t0=T_('A',A[0].t);mk(midi('prom',mid.prom[0].t,t0,bT+.3),0,bT+.35,.01,.6)}
{let N=midi('king',0,bT+.45,nT+.3);const i5=T_('C',tapAt('C',12.9),'pai'),i3=T_('C',tapAt('C',15),'pai'),i0=T_('C',tapAt('C',17.1),'pai');for(const n of N)n.s=n.t<i5?0:n.t<i3?'vibes':n.t<i0?'hammond':0;for(const k of [0,'vibes','hammond']){const q=N.filter(n=>n.s===k);if(q.length)S.push({n:q,a:bT,b:nT+.35,fi:.01,fo:.6,inst:k||'piano'})}}
mk(log('N',tapAt('N',5.2),99),nT,eT+.35,.01,.6);
mk(log('E',tapAt('E',4.6)+.2,99),eT,fT+.35,.01,.7);
mk(log('F',tapAt('F',.6)+.3,99),fT,gT+.6,.01,.7);
mk(midi('king',129.24,gT+.15,T),gT,T,.01,1.2);
(async()=>{const o=await open({ls:require('./base.cjs').PRO,lang:L});await o.p.goto(o.B+'/play.html');await o.w8(1500);const f=[],inp=[];let i=0;
for(const s of S){const n=s.n.map(n=>({t:Math.max(0,n.t-s.a),m:n.m,d:Math.min(n.d,s.b-n.t+1),g:n.g,r:n.r}));const q=Date.now();const b=await o.p.evaluate(([n,d,k])=>window.__render(n,d,k),[n,s.b-s.a+1,s.inst||'piano']);fs.writeFileSync(`a${i}-${L}.wav`,Buffer.from(b,'base64'));console.log(i,'notes',n.length,s.inst||'piano','video',s.a.toFixed(2),'-',s.b.toFixed(2),'ms',Date.now()-q);
 inp.push('-i',`a${i}-${L}.wav`);const d=s.b-s.a;f.push(`[${i}:a]aresample=48000,atrim=duration=${d},afade=t=in:d=${s.fi},afade=t=out:st=${d-s.fo}:d=${s.fo},volume=${s.v||1},adelay=${Math.round(s.a*1000)}:all=1[a${i}]`);i++}
await o.b.close();fs.writeFileSync(`sec-${L}.json`,JSON.stringify(S.map(({n,...s})=>({...s,on:n.map(q=>q.t)}))));
// loudness per section, so no section jumps out; no compressor that pumps
const g=S.map((s,j)=>{const e=cp.spawnSync('ffmpeg',['-i',`a${j}-${L}.wav`,'-af','ebur128','-f','null','-'],{encoding:'utf8'}).stderr;return +e.split('Integrated loudness')[1].match(/I:\s+(-?[\d.]+)/)[1]});console.log('LUFS',g);
f.forEach((x,j)=>{f[j]=x.replace(/volume=[\d.]+/,`volume=${Math.max(-6,Math.min(16,-19-g[j]))}dB`)});
cp.execFileSync('ffmpeg',['-v','error','-y',...inp,'-filter_complex',f.join(';')+';'+S.map((_,j)=>`[a${j}]`).join('')+`amix=inputs=${S.length}:normalize=0:duration=longest,volume=3dB,alimiter=limit=.84:attack=4:release=120:level=0,apad,atrim=duration=${T}[o]`,'-map','[o]','-ar','48000','-c:a','aac','-b:a','192k',`out-${L}.m4a`],{stdio:'inherit'});console.log('audio ok',T)})();
