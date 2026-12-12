// play4.cjs <reel>.js <out.mp4> — reels of the app PLAYING A PICTURE, drawn frame by frame (30 fps, 1080x1920).
// Every picture frame and every sound is the app's own, recorded by recimg.cjs (pic/<name>/f*.jpg + times.json + a.wav): the lit cells are
// where the app is reading. A shot = one recording from second `from`, a camera path over the picture (cx, cy = the point in the middle of the
// screen as a fraction of the picture, z = 1 fills the screen's height or width, smaller shows the whole picture on its own blurred copy), titles, a label.
const { chromium } = require('playwright'); const fs=require('fs'); const cp=require('child_process');
const R=require(require('path').resolve(process.argv[2])); const OUT=process.argv[3]; const FPS=30;
const recs={}; for(const s of R.shots) if(s.type==='pic' && !recs[s.rec]) recs[s.rec]=JSON.parse(fs.readFileSync(`/tmp/reel/pic/${s.rec}/times.json`,'utf8'));
const html=`<!doctype html><meta charset="utf-8"><style>${fs.readFileSync('/tmp/reel/fonts/c.css','utf8')}
html,body{margin:0;width:1080px;height:1920px;background:#000;overflow:hidden;font-family:Inter,sans-serif;color:#fff}
.shot{position:absolute;left:0;top:0;width:1080px;height:1920px;overflow:hidden;background:#05050a}
.bk{position:absolute;left:-120px;top:-120px;width:1320px;height:2160px;object-fit:cover;filter:blur(46px) brightness(.5) saturate(1.2)}
.pi{position:absolute;left:0;top:0;transform-origin:0 0;will-change:transform}
.top{position:absolute;top:0;left:0;right:0;height:760px;background:linear-gradient(rgba(6,5,10,.9),rgba(6,5,10,.7) 50%,rgba(6,5,10,0))}
.bot{position:absolute;bottom:0;left:0;right:0;height:620px;background:linear-gradient(rgba(6,5,10,0),rgba(6,5,10,.55))}
.t{position:absolute;top:250px;left:30px;right:30px;text-align:center}
.a{font-size:88px;font-weight:800;letter-spacing:-2px;line-height:1.04;text-shadow:0 3px 18px rgba(0,0,0,.5)}
.b{font-family:'Cormorant Garamond',serif;font-style:italic;font-weight:600;font-size:118px;color:#f1c66b;line-height:1.0;margin-top:6px;text-shadow:0 3px 18px rgba(0,0,0,.55)}
.pill{position:absolute;left:40px;right:40px;bottom:400px;text-align:center}.pill span{display:inline-block;background:rgba(10,8,14,.74);border-radius:36px;padding:14px 30px;font-size:33px;font-weight:600;color:#f2eee8;line-height:1.3}.pill b{font-weight:800}.pill em{font-style:normal;color:#f1c66b}
.bars{width:820px;margin-top:90px}.br{display:flex;align-items:center;gap:26px;margin:22px 0;font-size:40px;font-weight:700;color:#e9e4ee}.br span{width:230px;text-align:right}.br u{flex:1;height:34px;border-radius:17px;background:rgba(255,255,255,.08);overflow:hidden;text-decoration:none}.br i{display:block;height:100%;border-radius:17px;background:linear-gradient(90deg,#8b2cf5,#f0189a 60%,#ff8a3c)}
.hf{position:absolute;left:0;top:0;width:1080px;height:960px;background-size:cover;background-position:center;overflow:hidden}
.seam{position:absolute;left:0;right:0;top:760px;height:400px;background:linear-gradient(rgba(6,5,10,0),rgba(6,5,10,.88) 35%,rgba(6,5,10,.88) 65%,rgba(6,5,10,0))}
.dt{position:absolute;left:30px;right:30px;top:855px;text-align:center}.dt .a{font-size:84px}.dt .b{font-size:104px}
.hl{position:absolute;left:0;right:0;text-align:center}.hl span{display:inline-block;background:rgba(10,8,14,.74);border-radius:36px;padding:14px 30px;font-size:34px;font-weight:700;color:#f2eee8}
.end{position:absolute;inset:0;background:radial-gradient(ellipse at 50% 38%,#2a1d16,#07060b 70%);display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center}
.end .ic{width:170px;height:170px;border-radius:40px}.end .nm{font-family:'Cormorant Garamond',serif;font-weight:600;font-size:100px;color:#f1c66b;margin-top:16px}
.end .ln{width:120px;height:2px;background:rgba(241,198,107,.5);margin:22px 0 80px}
.end .f1{font-size:80px;font-weight:800;letter-spacing:-2px}.end .f2{font-family:'Cormorant Garamond',serif;font-style:italic;font-weight:600;font-size:108px;color:#f1c66b;line-height:1}
.end .fr{font-size:40px;font-weight:600;margin-top:80px;color:#d9d5cf}.end .url{font-size:52px;font-weight:700;margin-top:10px}.end .ask{margin-top:80px;background:rgba(242,238,232,.12);border-radius:44px;padding:20px 44px;font-size:42px;font-weight:700}
${R.css||''}</style><body><script>
const R=${JSON.stringify(R)}, RECS=${JSON.stringify(recs)};
const cl=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)), eo=x=>1-Math.pow(1-cl(x),3), eio=x=>{x=cl(x);return x<.5?2*x*x:1-Math.pow(-2*x+2,2)/2;}, eb=x=>{x=cl(x);const c=1.70158;return 1+(c+1)*Math.pow(x-1,3)+c*Math.pow(x-1,2);};
const E=(tag,cls,par,h)=>{const e=document.createElement(tag); if(cls) e.className=cls; if(h!=null) e.innerHTML=h; par.appendChild(e); return e;};
const fr=(rec,i)=>'file:///tmp/reel/pic/'+rec+'/f'+String(i).padStart(5,'0')+'.jpg';
let t0=0; R.shots.forEach(s=>{ s.t0=t0; t0+=s.dur; }); window.TOTAL=t0;
const pending=[]; const setSrc=(im,src)=>{ if(im.dataset.s===src) return; im.dataset.s=src; im.src=src; pending.push(im.decode().catch(()=>{})); };
R.shots.forEach((s,i)=>{ const d=s.el=E('div','shot',document.body); d.style.zIndex=10+i;
  if(s.type==='pic'){ s.bk=E('img','bk',d); s.p1=E('img','pi',d); s.p2=E('img','pi',d); E('div','top',d); E('div','bot',d);
    s.te=(s.titles||[]).map(T=>{ const w=E('div','t',d); return {T, a:T.a?E('div','a',w,T.a):null, b:T.b?E('div','b',w,T.b):null}; }); s.pl=E('div','pill',d,'<span></span>'); }
  else if(s.type==='text'){ const e=E('div','end',d); s.x1=E('div','f1',e,s.e1); s.x2=E('div','f2',e,s.e2);
    if(s.bars){ const w=E('div','bars',e); s.bel=s.bars.map(B=>{ const r=E('div','br',w,'<span>'+B[0]+'</span><u><i></i></u>'); return {r,i:r.querySelector('i'),v:B[1]}; }); } }
  else if(s.type==='duo'){ s.h1=E('div','hf',d); s.h2=E('div','hf',d); s.h2.style.top='960px'; s.h1.style.backgroundImage='url(file://'+s.top+')'; s.h2.style.backgroundImage='url(file://'+s.bot+')'; if(s.tpos) s.h1.style.backgroundPosition=s.tpos; if(s.bpos) s.h2.style.backgroundPosition=s.bpos;
    E('div','seam',d); const w=E('div','dt',d); s.da=E('div','a',w,s.a); s.db=E('div','b',w,s.b); s.l1=E('div','hl',d,'<span>'+s.l1t+'</span>'); s.l2=E('div','hl',d,'<span>'+s.l2t+'</span>'); s.l1.style.top='120px'; s.l2.style.top='1560px'; }
  else { const e=E('div','end',d); s.parts=[E('img','ic',e),E('div','nm',e,'Paintiano'),E('div','ln',e),E('div','f1',e,s.e1),E('div','f2',e,s.e2),E('div','fr',e,'Free on iPhone, Android &amp; web'),E('div','url',e,'paintiano.app'),E('div','ask',e,s.ask)]; s.parts[0].src='file:///tmp/reel/icon.png'; } });
function drawPic(s,lt){ const T=RECS[s.rec].times, F=RECS[s.rec].first||0, rt=(s.from||0)+lt; let i=F; while(i<T.length-2 && T[i+1]<=rt) i++; const k=cl((rt-T[i])/Math.max(.001,T[i+1]-T[i]));
  setSrc(s.p1,fr(s.rec,i)); setSrc(s.p2,fr(s.rec,i+1)); s.p2.style.opacity=k; setSrc(s.bk,fr(s.rec,RECS[s.rec].bk??F));
  const w=s.w, h=s.h, s0=Math.max(1080/w,1920/h); const C=s.cam; let j=0; while(j<C.length-2 && C[j+1].t<=lt) j++; const A=C[j], B=C[Math.min(j+1,C.length-1)], u=B.t>A.t?eio((lt-A.t)/(B.t-A.t)):0;
  const place=K=>{ const sc=s0*K.z, dw=w*sc, dh=h*sc; let x=540-K.cx*dw, y=960-K.cy*dh; x=dw>=1080?cl(x,1080-dw,0):(1080-dw)/2; if(!K.free) y=dh>=1920?cl(y,1920-dh,0):(1920-dh)/2+(K.dy||0); return {x,y,sc}; };
  const PA=place(A), PB=place(B), sc=Math.exp(Math.log(PA.sc)+(Math.log(PB.sc)-Math.log(PA.sc))*u);
  // keep the point of the picture that is mid-screen moving evenly while the scale changes
  const mx=(540-PA.x)/PA.sc+((540-PB.x)/PB.sc-(540-PA.x)/PA.sc)*u, my=(960-PA.y)/PA.sc+((960-PB.y)/PB.sc-(960-PA.y)/PA.sc)*u; const x=540-mx*sc, y=960-my*sc;
  s.p1.style.transform=s.p2.style.transform='translate('+x+'px,'+y+'px) scale('+sc+')';
  s.te.forEach((o,q)=>{ const nx=s.te[q+1], st=o.T.at||0, en=nx?(nx.T.at-.2):(o.T.out??1e9); const vis=lt>=st && lt<en+.2; const fo=lt>en?1-cl((lt-en)/.2):1;
    if(o.a){ const p=eo((lt-st)/.4); o.a.style.opacity=vis?p*fo:0; o.a.style.transform='translateY('+(36*(1-p))+'px)'; }
    if(o.b){ const p=cl((lt-st-.22)/.5); o.b.style.opacity=vis?cl(p*2.5)*fo:0; o.b.style.transform='scale('+(.8+.2*eb(p))+')'; } });
  const P=s.pills||[]; let ptxt=s.p||'', pat=.5; for(const q of P) if(lt>=q.at){ ptxt=q.p; pat=q.at; } s.pl.firstChild.innerHTML=ptxt; s.pl.style.opacity=ptxt?eo((lt-pat)/.4):0; }
function drawEnd(s,lt){ s.parts.forEach((e,k)=>{ const p=cl((lt-.1-k*.1)/.45); e.style.transform='translateY('+(36*(1-eo(p)))+'px)'; e.style.opacity=eo(p); }); }
function drawDuo(s,lt){ const z=1.04+.05*lt/s.dur; s.h1.style.transform='scale('+z+')'; s.h2.style.transform='scale('+(1.09-.05*lt/s.dur)+')';
  const p=eo((lt-.1)/.4); s.da.style.opacity=p; s.da.style.transform='translateY('+(30*(1-p))+'px)'; const q=cl((lt-.3)/.5); s.db.style.opacity=cl(q*2.5); s.db.style.transform='scale('+(.8+.2*eb(q))+')';
  const r=eo((lt-.5)/.4); s.l1.style.opacity=r; s.l2.style.opacity=eo((lt-.8)/.4); }
function drawText(s,lt){ const p=eo((lt-.1)/.4); s.x1.style.opacity=p; s.x1.style.transform='translateY('+(30*(1-p))+'px)'; const q=cl((lt-.3)/.5); s.x2.style.opacity=cl(q*2.5); s.x2.style.transform='scale('+(.8+.2*eb(q))+')';
  (s.bel||[]).forEach((b,k)=>{ const g=eo((lt-.5-k*.12)/(s.grow||1.1)); b.r.style.opacity=eo((lt-.4-k*.12)/.3); b.i.style.width=(100*b.v*g)+'%'; }); }
const draw=(s,lt)=>s.type==='pic'?drawPic(s,lt):s.type==='duo'?drawDuo(s,lt):s.type==='text'?drawText(s,lt):drawEnd(s,lt);
window.render=async(t)=>{ pending.length=0; const TD=R.xf||.6; let i=R.shots.findIndex(s=>t<s.t0+s.dur); if(i<0) i=R.shots.length-1; const s=R.shots[i], lt=t-s.t0, pv=R.shots[i-1];
  R.shots.forEach(x=>{ x.el.style.display='none'; x.el.style.opacity=1; }); s.el.style.display='block'; draw(s,lt);
  if(pv && lt<TD){ pv.el.style.display='block'; draw(pv,pv.dur+lt); s.el.style.opacity=eio(lt/TD); }
  await Promise.all(pending); await document.fonts.ready; };
</script>`;
(async()=>{ const PH='/tmp/reel/player4-'+process.pid+'.html'; fs.writeFileSync(PH,html);
const b=await chromium.launch(); const p=await b.newPage({viewport:{width:1080,height:1920}}); p.on('pageerror',e=>console.log('ERR',e.message));
await p.goto('file://'+PH); await p.waitForTimeout(500); const total=await p.evaluate(()=>window.TOTAL);
if(process.env.AT){ for(const t of process.env.AT.split(',')){ await p.evaluate(t=>window.render(t),Number(t)); fs.writeFileSync(`/tmp/reel/at_${t}.jpg`,await p.screenshot({type:'jpeg',quality:80})); } await b.close(); return; }
// audio: each shot's own stretch of its recording, cross-faded like the picture; consecutive shots of one continuous take play through
const XF=R.xf||.6; const clips=[]; let t=0; for(const s of R.shots){ if(s.rec||s.arec){ const ar=s.arec||s.rec, af=s.afrom??(s.from||0); const last=clips[clips.length-1]; if(last && last.rec===ar && Math.abs(last.from+last.len-af)<.02) last.len+=s.dur; else clips.push({rec:ar,from:af,at:t+(s.alead||0),len:s.dur-(s.alead||0),afi:s.afi,afo:s.afo}); } t+=s.dur; }
const args=['-loglevel','error','-y','-f','image2pipe','-framerate',String(FPS),'-c:v','mjpeg','-i','-']; let fc='';
clips.forEach((c,k)=>{ args.push('-i',`/tmp/reel/pic/${c.rec}/a.wav`); const lastC=k===clips.length-1; const CUT=R.cut&&!lastC; const tail=lastC?(R.tail||2.2):(R.cut?(c.afo||.35):XF); const ln=c.len+(CUT?0:tail); const fi=c.afi||((k===0||R.cut)?.03:XF), st=Math.max(0,c.at-(k===0?0:0));
  // a short silence before the very first note: taken from the recording itself and muted (a delayed first input makes ffmpeg's mix stop early)
  const pre=(k===0&&c.at>0&&c.at<1&&c.from>=c.at)?c.at:0; const L=ln+pre;
  fc+=`[${k+1}:a]atrim=start=${c.from-pre}:duration=${L},asetpts=PTS-STARTPTS,`+(pre?`volume=0:enable='lt(t,${pre})',`:'')+`afade=t=in:st=${pre}:d=${fi},afade=t=out:st=${L-tail}:d=${tail},adelay=${Math.round((st-pre)*1000)}|${Math.round((st-pre)*1000)}[a${k}];`; });
fc+=clips.map((c,k)=>`[a${k}]`).join('')+`amix=inputs=${clips.length}:normalize=0,volume=${R.gain||1},atrim=duration=${total.toFixed(3)}[au]`;
args.push('-filter_complex',fc,'-map','0:v','-map','[au]','-c:v','libx264','-crf','17','-preset','medium','-pix_fmt','yuv420p','-r',String(FPS),'-c:a','aac','-b:a','192k','-movflags','+faststart','-t',total.toFixed(3),OUT);
const ff=cp.spawn('ffmpeg',args,{stdio:['pipe','inherit','inherit']}); const N=Math.round(total*FPS);
for(let f=0;f<N;f++){ await p.evaluate(t=>window.render(t),f/FPS); const buf=await p.screenshot({type:'jpeg',quality:96}); if(!ff.stdin.write(buf)) await new Promise(r=>ff.stdin.once('drain',r)); }
ff.stdin.end(); await new Promise(r=>ff.on('close',r)); await b.close(); console.log(OUT,total.toFixed(2),'s',N,'frames'); })();
