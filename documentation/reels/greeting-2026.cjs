// pozdrav.cjs <out.mp4> <from s> <to s>  |  AT=1,2,3 for stills. The Christmas greeting, drawn frame by frame (30 fps, 1080x1920) on one canvas.
const { chromium }=require('playwright'); const fs=require('fs'),cp=require('child_process'); const FPS=30, D='/tmp/reel/';
const html=`<!doctype html><meta charset=utf-8><style>${fs.readFileSync(D+'fonts/g.css','utf8')} body{margin:0;background:#000}</style><canvas id=c width=1080 height=1920></canvas><script>
const W=1080,H=1920,C=document.getElementById('c'),X=C.getContext('2d'); const cl=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),eo=x=>1-Math.pow(1-cl(x),3),io=x=>{x=cl(x);return x*x*(3-2*x)},mix=(a,b,k)=>a+(b-a)*k,back=x=>{x=cl(x);const c=1.5;return 1+(c+1)*Math.pow(x-1,3)+c*Math.pow(x-1,2)};
const rnd=(s=>()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296})(24122026);
const IM={}; const load=(n)=>new Promise((r,j)=>{const i=new Image();i.onload=()=>i.decode().then(()=>{IM[n]=i;r()});i.onerror=()=>j(n);i.src='img/'+n+'.jpg'});
const pad=i=>String(i).padStart(3,'0');
// score seconds -> video seconds
const A=s=>s-8.17, B=s=>s+16.28, Z=s=>s-15.58;
const SH=[ // painting, start, end, build length, steps, camera from/to [cx,cy,zoom]
 {n:'v1',s:0,e:A(17.14),b:6.6,N:40,c0:[.5,.34,1.42],c1:[.5,.5,1.0]},
 {n:'v2',s:A(17.14),e:B(.43)-.12,b:5.2,N:40,c0:[.5,.42,1.02],c1:[.52,.5,1.22]},
 {n:'w1',s:B(.43)-.12,e:B(3.04)-.06,b:1.7,N:20,c0:[.5,.5,1.22],c1:[.5,.5,1.04],hit:1},
 {n:'w2',s:B(3.04)-.06,e:B(5.65)-.06,b:1.7,N:20,c0:[.5,.5,1.02],c1:[.5,.5,1.2],hit:1},
 {n:'w3',s:B(5.65)-.06,e:B(8.26)-.06,b:1.5,N:20,c0:[.6,.42,1.3],c1:[.5,.5,1.05],hit:1},
 {n:'w4',s:B(8.26)-.06,e:Z(42.86)-.15,b:1.8,N:20,c0:[.5,.4,1.04],c1:[.5,.45,1.2],hit:1},
 {n:'v3',s:Z(42.86)-.15,e:Z(47.14)-.75,b:3.1,N:40,c0:[.55,.45,1.25],c1:[.5,.5,1.0]}];
const TX=[ [1.0,A(12.7),'Počúvate','Tichú noc.'],[A(12.95),A(16.95),'A takto','vyzerá.'],[A(17.5),A(23.7),'Každý tón','má svoju farbu.'],
 [B(.43),B(2.98),'Nech sú vaše Vianoce','plné hviezd,',1],[B(3.04),B(5.59),'Nech sú vaše Vianoce','plné domova,',2],[B(5.65),B(8.2),'Nech sú vaše Vianoce','plné radosti',2],[B(8.26),B(10.5),'Nech sú vaše Vianoce','a plné hudby.',3],
 [Z(42.95),Z(46.3),'A nech je v nich','pokoj.'] ];
// tree of baubles: rows from the top, each a crop of one painting [img,cx,cy,r(fraction of width)]
const CR=[['ic',.5,.56,.36],['w1',.5,.5,.5],['w4',.62,.32,.46],['w3',.62,.33,.42],['v2',.45,.55,.5],['e1',.55,.42,.5],['e3',.3,.2,.36],['v1',.45,.5,.45],['w2',.5,.5,.46],['e2',.5,.52,.5],['w4',.5,.7,.44],['w1',.3,.75,.4],['v3',.68,.35,.42],['w3',.35,.75,.4],['v2',.5,.25,.42]];
const ROW=[[0],[1,2],[3,4,5],[6,7,8,9],[10,11,12,13,14]], R0=[74,79,84,89,94], Y0=[452,612,782,960,1146], BL=[]; ROW.forEach((r,k)=>r.forEach((i,j)=>BL.push({i,k,x:540+(j-(r.length-1)/2)*(R0[k]*2+13),y:Y0[k]+Math.pow(j-(r.length-1)/2,2)*-5,r:R0[k]})));
const FIRST=12; const ON=[47.14,47.5,47.68,47.86,48.04,48.21,48.39,48.57,49.29,49.64,49.82,50.0,50.18,50.36,50.71].map(Z);
{ const ord=[12,11,13,10,14,7,8,6,9,4,3,5,1,2,0]; ord.forEach((i,q)=>BL.find(b=>b.i===i).t=ON[q]); }
const STAR=Z(51.43), END=${44.5};
const SPR={}; const mk=(w,h,f)=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'));return c};
const flake=[1,2,3].map(k=>mk(64,64,x=>{const g=x.createRadialGradient(32,32,0,32,32,30);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.25*k,'rgba(255,255,255,'+(1-.25*k)+')');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,64,64)}));
const glow=mk(256,256,x=>{const g=x.createRadialGradient(128,128,0,128,128,128);g.addColorStop(0,'rgba(255,226,150,1)');g.addColorStop(.12,'rgba(255,205,110,.55)');g.addColorStop(.4,'rgba(255,180,80,.14)');g.addColorStop(1,'rgba(255,170,70,0)');x.fillStyle=g;x.fillRect(0,0,256,256)});
const spark=mk(64,64,x=>{x.translate(32,32);x.fillStyle='#fff1c4';x.beginPath();for(let i=0;i<8;i++){const r=i%2?3.2:30,a=i*Math.PI/4;x.lineTo(Math.cos(a)*r,Math.sin(a)*r)}x.fill()});
const veil=mk(W,H,x=>{let g=x.createLinearGradient(0,1130,0,H);g.addColorStop(0,'rgba(5,7,18,0)');g.addColorStop(.42,'rgba(5,7,18,.74)');g.addColorStop(1,'rgba(5,7,18,.9)');x.fillStyle=g;x.fillRect(0,1130,W,H-1130);g=x.createLinearGradient(0,0,0,330);g.addColorStop(0,'rgba(5,7,18,.78)');g.addColorStop(.5,'rgba(5,7,18,.5)');g.addColorStop(1,'rgba(5,7,18,0)');x.fillStyle=g;x.fillRect(0,0,W,330);g=x.createRadialGradient(540,860,700,540,960,1200);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(1,'rgba(3,5,14,.5)');x.fillStyle=g;x.fillRect(0,0,W,H)});
const night=mk(W,H,x=>{const g=x.createRadialGradient(540,800,60,540,900,1300);g.addColorStop(0,'#1d3156');g.addColorStop(.5,'#0e1a36');g.addColorStop(1,'#060a18');x.fillStyle=g;x.fillRect(0,0,W,H);const gg=x.createRadialGradient(540,860,0,540,860,620);gg.addColorStop(0,'rgba(255,190,90,.16)');gg.addColorStop(1,'rgba(255,190,90,0)');x.fillStyle=gg;x.fillRect(0,0,W,H)});
const SN=[...Array(150)].map(()=>({x:rnd()*W,y:rnd()*H,z:rnd(),p:rnd()*7,w:.3+rnd()*.7})).sort((a,b)=>a.z-b.z);
function snow(t,k){ for(const s of SN){ const v=50+130*s.z,r=4+13*Math.pow(s.z,2.2); const y=((s.y+t*v)%(H+60))-30,x=((s.x+Math.sin(t*s.w+s.p)*34+W+t*9)%W); X.globalAlpha=k*(.35+.5*s.z); X.drawImage(flake[s.z>.9?2:s.z>.5?1:0],x-r,y-r,2*r,2*r);} X.globalAlpha=1; }
// gold dust thrown up by the melody
const HIT=[8.57,9.64,10,10.71,12.86,13.93,14.29,15,17.14,18.57,19.29,21.43,22.86].map(A).concat([.43,.87,1.09,1.3,1.52,1.74,2.17,2.61,3.04,3.48,3.7,3.91,4.13,4.35,4.78,5.22,5.65,6.09,6.3,6.52,6.74,6.96,7.39,7.83,8.26,8.7,9.13,9.57].map(B)).concat([42.86,44.29,45,46.07,46.43].map(Z));
const SP=[]; HIT.forEach(h=>{ for(let i=0;i<7;i++) SP.push({t:h,x:80+rnd()*920,y:260+rnd()*1000,vx:(rnd()-.5)*50,vy:-20-rnd()*60,l:.9+rnd()*1.1,r:9+rnd()*17,a:rnd()*1.5,d:rnd()*.12}); });
BL.forEach(b=>{ for(let i=0;i<12;i++){const a=rnd()*6.28,v=60+rnd()*160;SP.push({t:b.t,x:b.x,y:b.y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,l:.6+rnd()*.7,r:8+rnd()*14,a:rnd(),d:0,o:b.r*.85})} });
for(let i=0;i<46;i++){const a=rnd()*6.28,v=80+rnd()*420;SP.push({t:STAR,x:540,y:300,vx:Math.cos(a)*v,vy:Math.sin(a)*v,l:.9+rnd()*1.5,r:9+rnd()*20,a:rnd(),d:0,o:20})}
function sparks(t){ X.globalCompositeOperation='lighter'; for(const s of SP){ const u=t-s.t-s.d; if(u<0||u>s.l) continue; const k=u/s.l,e=1-Math.exp(-2.2*u),L=Math.hypot(s.vx,s.vy)||1,x=s.x+s.vx*e*.8+(s.o||0)*s.vx/L,y=s.y+s.vy*e*.8+(s.o||0)*s.vy/L,al=Math.sin(Math.PI*Math.min(1,k*1.15+.12))*.95; if(al<=0) continue; const r=s.r*(1-.4*k); X.globalAlpha=al*.5; X.drawImage(glow,x-r*2.4,y-r*2.4,r*4.8,r*4.8); X.globalAlpha=al; X.save();X.translate(x,y);X.rotate(s.a);X.drawImage(spark,-r,-r,2*r,2*r);X.restore(); } X.globalAlpha=1; X.globalCompositeOperation='source-over'; }
function cam(img,cx,cy,z){ const w=W*z,h=H*z; X.drawImage(img,cl(540-cx*w,W-w,0),cl(960-cy*h,H-h,0),w,h); }
function shot(s,t,al){ const lt=t-s.s,d=s.e-s.s,k=io(lt/d),ez=s.hit?1+.05*Math.exp(-lt*7):1; const cx=mix(s.c0[0],s.c1[0],k),cy=mix(s.c0[1],s.c1[1],k),z=mix(s.c0[2],s.c1[2],k)*ez; const q=cl(lt/s.b)*(s.N-1),i=Math.floor(q),f=q-i;
 const key=j=>s.n+'/b'+pad(cl(j,0,s.N-1)); X.globalAlpha=al; cam(IM[lt>=s.b?s.n+'/full':key(i)],cx,cy,z); if(f>0&&lt<s.b){X.globalAlpha=al*f;cam(IM[key(i+1)],cx,cy,z)} X.globalAlpha=1; }
function text(t){ const Q=TX.length; for(let q=0;q<Q;q++){ const [a,b,l1,l2,m]=TX[q]; if(t<a||t>b+.3) continue; const out=1-cl((t-b)/.28),p=(m&&m>1)?1:eo((t-a)/.6),o1=(m&&m<3&&t>b)?0:out; const o2=m&&t>b?0:out;
  X.textAlign='center'; X.shadowColor='rgba(0,0,0,.55)'; X.shadowBlur=24; X.fillStyle='#fff'; X.font='700 '+(m?62:72)+'px Inter'; X.globalAlpha=p*o1; X.fillText(l1,540,1530+(1-p)*30);
  const p2=cl((t-a-(m?0:.3))/(m?.3:.7)); X.globalAlpha=cl(p2*1.6)*o2; X.fillStyle='#f6cf7c'; X.font='italic 600 '+(m?158:150)+'px "Cormorant Garamond"'; X.save(); X.translate(540,1682); const sc=.88+.12*(m?back(p2):eo(p2)); X.scale(sc,sc); X.fillText(l2,0,0); X.restore(); X.shadowBlur=0; X.globalAlpha=1; } }
const ball={}; function mkBall(b){ const [n,cx,cy,r]=CR[b.i],S=2*b.r*1.5|0; return mk(S,S,x=>{ const im=IM[n+'/full'],q=r*im.width; x.beginPath();x.arc(S/2,S/2,S/2-1,0,7);x.clip(); let sx=cl(cx*im.width-q,0,im.width-2*q),sy=cy*im.height-q; x.imageSmoothingQuality='high'; x.drawImage(im,sx,sy,2*q,2*q,0,0,S,S);
  let g=x.createRadialGradient(S*.42,S*.38,S*.2,S/2,S/2,S*.52); g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(.7,'rgba(4,6,20,.1)');g.addColorStop(1,'rgba(4,6,20,.72)');x.fillStyle=g;x.fillRect(0,0,S,S);
  g=x.createRadialGradient(S*.32,S*.24,0,S*.32,S*.24,S*.26);g.addColorStop(0,'rgba(255,255,255,.8)');g.addColorStop(.3,'rgba(255,255,255,.25)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,S,S);
  x.lineWidth=S*.03;x.strokeStyle='rgba(255,214,140,.5)';x.beginPath();x.arc(S/2,S/2,S*.485,.4,2.2);x.stroke(); }); }
function bauble(b,t){ const u=t-b.t; if(u<0) return; const s=b.i===FIRST?1:Math.max(0,back(u/.45)),sw=Math.sin(u*2.1+b.x)*.05*Math.exp(-u*.25); X.save(); X.translate(b.x,b.y-b.r-14); X.rotate(sw); X.translate(0,b.r+14); X.scale(s,s); const g=b.r*(2.1+1.6*Math.exp(-u*3)); X.globalCompositeOperation='lighter';X.globalAlpha=.28+.6*Math.exp(-u*2.5);X.drawImage(glow,-g,-g,2*g,2*g);X.globalCompositeOperation='source-over';X.globalAlpha=1;
  X.fillStyle='#d9ac55';X.fillRect(-11,-b.r-11,22,15);X.lineWidth=3.5;X.strokeStyle='#f0cd84';X.beginPath();X.arc(0,-b.r-17,7,0,7);X.stroke(); X.drawImage(ball[b.i],-b.r,-b.r,2*b.r,2*b.r); X.restore(); }
function star(t){ const u=t-STAR; if(u<0) return; const s=Math.max(0,back(u/.6)); X.save();X.translate(540,300);X.globalCompositeOperation='lighter';const g=230*s*(1+.06*Math.sin(u*2.6))+260*Math.exp(-u*2.4);X.globalAlpha=.9;X.drawImage(glow,-g,-g,2*g,2*g);X.globalCompositeOperation='source-over';X.globalAlpha=1;X.scale(s,s);X.beginPath();for(let i=0;i<16;i++){const r=i%2?17:(i%4?46:(i===12||i===4?92:74)),a=i*Math.PI/8;X.lineTo(Math.cos(a)*r,Math.sin(a)*r)}X.closePath();const l=X.createRadialGradient(0,0,0,0,0,90);l.addColorStop(0,'#fffbe6');l.addColorStop(1,'#f3bf5a');X.fillStyle=l;X.fill();X.restore(); }
function lights(t){ // strings of small lights between the rows
  for(let k=0;k<5;k++){ const hw=(k+1)*(R0[k]+7)+(k?6:20), y=Y0[k]+R0[k]*.92, n=7+k*5; for(let i=0;i<n;i++){ const v=i/(n-1)*2-1,x=540+v*hw,yy=y+30*(1-v*v)-14; const on=cl((t-ON[Math.max(0,(4-k)*3)]-.2-Math.abs(v)*.3)/.5); if(on<=0) continue; const r=15+5*Math.sin(t*2.4+i*2.1+k); X.globalAlpha=on*(.6+.35*Math.sin(t*2.4+i*2.1+k));X.globalCompositeOperation='lighter';X.drawImage(glow,x-r*1.6,yy-r*1.6,r*3.2,r*3.2);X.globalCompositeOperation='source-over'; } } X.globalAlpha=1; }
const IRIS=Z(47.14)-.75;
function finale(t){ X.drawImage(night,0,0); snow(t,.75); lights(t); BL.forEach(b=>{ if(b.i!==FIRST) bauble(b,t) }); const f=BL.find(b=>b.i===FIRST); const u=cl((t-IRIS)/.75);
  if(u<1){ const e=u*u*(3-2*u),r=Math.exp(mix(Math.log(1130),Math.log(f.r),e)),cx=mix(540,f.x,e),cy=mix(960,f.y,e),[n,px,py,pr]=CR[FIRST]; const z=Math.min(1,r/(pr*W)),w=W*z,h=H*z,ax=mix(.5,px,e),ay=mix(.5,py,e),fit=(c,a,L,M)=>2*r<=L?cl(c-a*L,c+r-L,c-r):cl(c-a*L,Math.min(0,M-L),Math.max(0,M-L)),ox=fit(cx,ax,w,W),oy=fit(cy,ay,h,H); X.save();X.beginPath();X.arc(cx,cy,r,0,7);X.clip();X.drawImage(IM[n+'/full'],ox,oy,w,h);X.globalAlpha=cl((e-.8)/.2);X.drawImage(ball[FIRST],cx-r,cy-r,2*r,2*r);X.globalAlpha=1-cl(u*3);X.drawImage(veil,0,0);X.restore(); } else bauble(f,t);
  star(t);
  const T=(s,f,y,c,a,d,dy=26)=>{const p=eo((t-a)/d);if(t<a)return;X.globalAlpha=p;X.fillStyle=c;X.font=f;X.textAlign='center';X.fillText(s,540,y+(1-p)*dy)};
  X.shadowColor='rgba(255,190,90,.45)';X.shadowBlur=34; T('Krásne Vianoce','italic 600 166px "Cormorant Garamond"',1462,'#f8d587',STAR+.05,1.1); X.shadowBlur=0;
  T('a nech vám to celý rok ladí','600 48px Inter',1546,'#ffffff',Z(53.57),.8); const q=eo((t-Z(52.5))/1); if(q>0) brand(1690+(1-q)*24,132,122,q); T('paintiano.app','600 40px Inter',1815,'rgba(255,255,255,.88)',Z(53.57),.9); X.globalAlpha=1; }
function brand(y,ic,fs,al){ const img=IM['ic/full']; X.save(); X.globalAlpha=al; X.font='600 '+fs+'px "Cormorant Garamond"'; X.textAlign='left'; const tw=X.measureText('Paintiano').width,gp=ic*.24,x=540-(ic+gp+tw)/2; X.save(); X.beginPath(); X.roundRect(x,y-ic/2,ic,ic,ic*.23); X.clip(); X.drawImage(img,x,y-ic/2,ic,ic); X.restore(); X.strokeStyle='rgba(240,205,132,.45)'; X.lineWidth=2; X.beginPath(); X.roundRect(x,y-ic/2,ic,ic,ic*.23); X.stroke(); X.shadowColor='rgba(0,0,0,.5)'; X.shadowBlur=14; X.fillStyle='#f3cc72'; X.fillText('Paintiano',x+ic+gp,y+fs*.27); X.restore(); }
window.draw=t=>{ X.globalAlpha=1;X.fillStyle='#050812';X.fillRect(0,0,W,H);
  if(t>=IRIS) finale(t); else { let i=SH.findIndex(s=>t<s.e); const s=SH[i]; const xf=s.hit?.16:.7; if(i>0&&t-s.s<xf){ shot(SH[i-1],t,1); shot(s,t,io((t-s.s)/xf)); } else shot(s,t,1);
    X.drawImage(veil,0,0); snow(t,s.hit?.45:s.n==='v3'?.6:.85); }
  sparks(t); if(t<IRIS+.3) text(t); if(t<IRIS+.4) brand(132,84,78,io((t-.5)/.8)*(1-cl((t-IRIS)/.4)));
  if(t<.8){X.globalAlpha=1-io(t/.8);X.fillStyle='#050812';X.fillRect(0,0,W,H)} if(t>END-.7){X.globalAlpha=.0+io((t-END+.7)/.7)*.0;} X.globalAlpha=1; };
window.ready=(async()=>{ const L=[]; for(const s of SH){ for(let i=0;i<s.N;i++) L.push(s.n+'/b'+pad(i)); L.push(s.n+'/full'); } for(const e of ['e1','e2','e3','ic']) L.push(e+'/full'); await Promise.all(L.map(load)); await Promise.all(['700 60px Inter','600 60px Inter','500 60px Inter','italic 600 60px "Cormorant Garamond"','600 60px "Cormorant Garamond"'].map(f=>document.fonts.load(f,'Krásne žčľšýáíé'))); BL.forEach(b=>ball[b.i]=mkBall(b)); })();
</script>`;
(async()=>{ const f=D+'pz'+process.pid+'.html'; fs.writeFileSync(f,html); const b=await chromium.launch({args:['--allow-file-access-from-files']}); const p=await b.newPage({viewport:{width:1080,height:1920}}); p.on('pageerror',e=>console.log('ERR',e.message)); await p.goto('file://'+f); await p.evaluate(()=>window.ready);
const g=async t=>Buffer.from((await p.evaluate(t=>{window.draw(t);return document.getElementById('c').toDataURL('image/jpeg',.96)},t)).split(',')[1],'base64');
if(process.env.AT){ for(const t of process.env.AT.split(',')) fs.writeFileSync(D+'at_'+t+'.jpg',await g(+t)); await b.close(); fs.unlinkSync(f); return; }
const [,,out,a,z]=process.argv; const ff=cp.spawn('ffmpeg',['-v','error','-y','-f','image2pipe','-framerate','30','-c:v','mjpeg','-i','-','-vf','scale=out_color_matrix=bt709:out_range=tv,format=yuv420p','-c:v','libx264','-crf','18','-preset','medium','-threads','2','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-color_range','tv',out],{stdio:['pipe','inherit','inherit']});
for(let i=Math.round(a*30);i<Math.round(z*30);i++){ if(!ff.stdin.write(await g(i/30))) await new Promise(r=>ff.stdin.once('drain',r)); } ff.stdin.end(); await new Promise(r=>ff.on('close',r)); await b.close(); fs.unlinkSync(f); console.log(out,'ok'); })();
