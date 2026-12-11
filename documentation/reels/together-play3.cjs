// play3.cjs <reel>.js <out.mp4> — the Together reels, drawn frame by frame (30 fps, 1080x1920) from a timeline:
// paint shots (the app's poster frames from build.cjs + the app's real Spolu card from cardshot.cjs, a finger tapping + or ✕,
// the painter landing), chat shots (bubbles), an end card; transitions send / expand / collapse / punch / fade. Audio is laid under by ffmpeg.
const { chromium } = require('playwright'); const fs=require('fs'); const cp=require('child_process');
const R=require(require('path').resolve(process.argv[2])); const OUT=process.argv[3]; const FPS=30;
const J=n=>JSON.parse(fs.readFileSync(`/tmp/reel/sc/${n}.json`,'utf8'));
const cards={}; const need=n=>{ if(n && !cards[n]) cards[n]=J(n); };
for(const s of R.shots){ need(s.card); (s.acts||[]).forEach(a=>need(a.card)); }
const html=`<!doctype html><meta charset="utf-8"><style>${fs.readFileSync('/tmp/reel/fonts/c.css','utf8')}
html,body{margin:0;width:1080px;height:1920px;background:#000;overflow:hidden;font-family:Inter,sans-serif;color:#fff}
.shot{position:absolute;left:0;top:0;width:1080px;height:1920px;overflow:hidden;background:#000;transform-origin:50% 50%;will-change:transform}
.pw{position:absolute;inset:0;transform-origin:50% 50%}.pw img{position:absolute;left:0;top:0;width:1080px;height:1920px}
.flash{position:absolute;inset:0;background:#fff;opacity:0}
.top{position:absolute;top:0;left:0;right:0;height:760px;background:linear-gradient(rgba(6,5,10,.92),rgba(6,5,10,.78) 55%,rgba(6,5,10,0))}
.tg{background:linear-gradient(90deg,#8b2cf5,#f0189a 60%,#ff8a3c);border-radius:60px;padding:14px 44px 14px 54px;font-size:46px;font-weight:800;letter-spacing:10px;box-shadow:0 0 50px rgba(240,24,154,.6);display:inline-block}
.sg{position:absolute;top:150px;left:0;right:0;text-align:center}
.t{position:absolute;top:290px;left:30px;right:30px;text-align:center}
.a{font-size:92px;font-weight:800;letter-spacing:-2px;line-height:1.02;text-shadow:0 3px 18px rgba(0,0,0,.45)}
.a small{display:inline-block;font-size:60px;font-weight:700;letter-spacing:0;color:#fff;background:rgba(255,255,255,.16);border-radius:22px;padding:4px 22px;margin-left:18px;vertical-align:12px;font-variant-numeric:tabular-nums}
.b{font-family:'Cormorant Garamond',serif;font-style:italic;font-weight:600;font-size:120px;color:#f1c66b;line-height:1.0;margin-top:6px;text-shadow:0 3px 18px rgba(0,0,0,.5)}
.cw{position:absolute;left:140px;bottom:372px;width:800px}.cw img{position:absolute;left:0;bottom:0;width:800px;border-radius:52px;box-shadow:0 18px 60px rgba(0,0,0,.6)}
.fg{position:absolute;width:104px;height:104px;border-radius:50%;background:rgba(255,255,255,.3);border:6px solid #fff;box-shadow:0 0 0 5px rgba(240,24,154,.9),0 0 44px rgba(240,24,154,.95);opacity:0}
.pop{position:absolute;width:150px;height:150px;border-radius:50%;border:9px solid #f1c66b;box-shadow:0 0 40px #f1c66b;opacity:0}
.pill{position:absolute;left:0;right:0;text-align:center}.pill span{display:inline-block;background:rgba(10,8,14,.72);border-radius:40px;padding:12px 28px;font-size:31px;font-weight:600;color:#f2eee8}.pill b{font-weight:800}
.hd{position:absolute;top:0;left:0;right:0;height:420px;background:#141418;border-bottom:1px solid #26262c;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;padding-bottom:22px;box-sizing:border-box;gap:10px;font-size:34px;font-weight:500}
.hd .tg{position:absolute;top:150px}.av{width:100px;height:100px;border-radius:50%;background:linear-gradient(#8a8a94,#5c5c66);display:flex;align-items:center;justify-content:center;font-size:50px;font-weight:700}
.cb{position:absolute;left:36px;right:36px;top:420px;bottom:400px;display:flex;flex-direction:column;justify-content:flex-end;gap:18px;overflow:hidden}
.it{display:flex;flex-direction:column;flex:none}
.bb{align-self:flex-start;background:#26262b;padding:24px 38px;border-radius:52px;font-size:54px;max-width:75%}.bb.me{align-self:flex-end;background:linear-gradient(90deg,#8b2cf5,#f0189a)}
.lk{align-self:flex-start;width:640px;border-radius:44px;overflow:hidden;background:#26262b}.lk.me{align-self:flex-end}.lk img{display:block;width:640px;height:462px;object-fit:cover;object-position:50% 45%}
.lt{padding:20px 28px 26px;font-size:28px;line-height:1.25}.lt b{display:block;font-weight:700;font-size:31px}.lt i{display:block;font-style:normal;color:#c8c8d0;margin-top:6px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.lt span{color:#8e8e99;display:block;margin-top:6px}
.end{position:absolute;inset:0;background:radial-gradient(ellipse at 50% 40%,#1c1726,#07060b 70%);display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center}
.end .ic{width:150px;height:150px;border-radius:36px}.end .nm{font-family:'Cormorant Garamond',serif;font-weight:600;font-size:88px;color:#f1c66b;margin-top:14px}
.end .ln{width:120px;height:2px;background:rgba(241,198,107,.5);margin:18px 0 60px}
.end .tg{font-size:104px;padding:34px 70px 34px 90px;border-radius:120px;letter-spacing:20px;box-shadow:0 0 120px rgba(240,24,154,.7)}
.end .f1{font-size:66px;font-weight:800;letter-spacing:-1px;margin-top:64px}.end .f2{font-family:'Cormorant Garamond',serif;font-style:italic;font-weight:600;font-size:88px;color:#f1c66b;line-height:1}
.end .fr{font-size:40px;font-weight:600;margin-top:60px;color:#d9d5cf}.end .url{font-size:52px;font-weight:700;margin-top:10px}.end .ask{margin-top:70px;background:rgba(242,238,232,.12);border-radius:44px;padding:20px 44px;font-size:42px;font-weight:700}
</style><body><script>
const R=${JSON.stringify(R)}, CARDS=${JSON.stringify(cards)}, SC=800/366;
const img=n=>'file:///tmp/reel/img/'+n, cimg=n=>'file:///tmp/reel/sc/'+n+'.png';
const cl=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)), eo=x=>1-Math.pow(1-cl(x),3), eio=x=>{x=cl(x);return x<.5?4*x*x*x:1-Math.pow(-2*x+2,3)/2;}, eb=x=>{x=cl(x);const c=1.70158;return 1+(c+1)*Math.pow(x-1,3)+c*Math.pow(x-1,2);};
const E=(tag,cls,par,h)=>{const e=document.createElement(tag); if(cls) e.className=cls; if(h!=null) e.innerHTML=h; par.appendChild(e); return e;};
let t0=0; R.shots.forEach(s=>{ s.t0=t0; t0+=s.dur; }); const TOTAL=t0;
const pending=[]; const setSrc=(im,src)=>{ if(im.dataset.s===src) return; im.dataset.s=src; im.src=src; pending.push(im.decode().catch(()=>{})); };
const btn=(card,what)=>{ const B=CARDS[card].btns; if(what==='+') return B.find(b=>/^\\+/.test(b.t)); if(what==='last') return B.filter(b=>b.l && b.l.length>2).slice(-1)[0]; return B.find(b=>b.l && b.l.indexOf(what)>=0); };
R.shots.forEach((s,i)=>{ const d=s.el=E('div','shot',document.body); d.style.zIndex=10+i;
  if(s.type==='paint'){ s.pw=E('div','pw',d); s.pa=E('img','',s.pw); s.pb=E('img','',s.pw); s.fl=E('div','flash',d); E('div','top',d); E('div','sg',d,'<span class=tg>TOGETHER</span>');
    s.te=(s.titles||[]).map(T=>{ const w=E('div','t',d); return {T, a:T.a?E('div','a',w,T.a):null, b:T.b?E('div','b',w,T.b):null}; });
    s.pl=E('div','pill',d,'<span></span>'); s.cw=E('div','cw',d); s.c1=E('img','',s.cw); s.c2=E('img','',s.cw); s.fg=E('div','fg',s.cw); s.pp=E('div','pop',s.cw); }
  else if(s.type==='chat'){ E('div','hd',d,'<span class=tg>TOGETHER</span><div class=av>'+s.who[0]+'</div><div>'+s.who+'</div>'); s.cb=E('div','cb',d);
    s.ie=s.items.map(I=>{ const w=E('div','it',s.cb, I.link ? '<div class="lk '+(I.me?'me':'')+'"><img src="'+img(I.link+'/full.png')+'"><div class=lt><b>'+I.title+'</b><i>'+I.desc+'</i><span>paintiano.app</span></div></div>' : '<div class="bb '+(I.me?'me':'')+'">'+I.text+'</div>'); w.style.transformOrigin=(I.me?'100%':'0%')+' 100%'; return w; }); }
  else { const e=E('div','end',d); s.parts=[E('img','ic',e),E('div','nm',e,'Paintiano'),E('div','ln',e),E('span','tg',e,'TOGETHER'),E('div','f1',e,s.e1),E('div','f2',e,s.e2),E('div','fr',e,'Free on iPhone, Android &amp; web'),E('div','url',e,'paintiano.app'),E('div','ask',e,s.ask)]; s.parts[0].src='file:///tmp/reel/icon.png'; } });
const rectOf=(s,idx,at)=>{ // where a chat shot's link picture sits when the shot is fully laid out
  s.ie.forEach((w,k)=>{ w.style.display=(s.items[k].at<=at)?'flex':'none'; w.style.transform='none'; w.style.opacity=1; }); const r=s.ie[idx].querySelector('img').getBoundingClientRect(); return {x:r.left,y:r.top,w:r.width,h:r.height}; };
const clip=(el,r,p)=>{ const L=r.x*(1-p), T=r.y*(1-p), Rr=(1080-r.x-r.w)*(1-p), B=(1920-r.y-r.h)*(1-p); el.style.clipPath='inset('+T+'px '+Rr+'px '+B+'px '+L+'px round '+(44*(1-p))+'px)'; };
function drawPaint(s,lt){ const acts=s.acts||[]; let cur={src:s.src, card:s.card, t:-1, build:s.buildStart?s.buildStart:0, kind:'start'}; let prev=null;
  for(const a of acts){ if(lt>=a.t){ prev=cur; cur={src:a.src, card:a.card, t:a.t, build:a.bdur||0, kind:a.kind}; } }
  const since=lt-(cur.kind==='start'?0:cur.t);
  // the painting: full picture of the state before, then the new one forming
  if(cur.build>0 && since<cur.build){ const NB=45, f=Math.min(NB-1,Math.floor(since/cur.build*NB)); setSrc(s.pb, img(cur.src+'/b'+String(f).padStart(3,'0')+'.png')); s.pb.style.opacity=1; s.pa.style.opacity=0; }
  else { setSrc(s.pa, img(cur.src+'/full.png')); s.pa.style.opacity=1; s.pb.style.opacity=0; }
  const kick=(cur.kind!=='start' && since<.4) ? 1+.06*(1-eo(since/.4)) : 1; const z=1+(s.zm||.1)*Math.pow(cl(lt/s.dur),1.3);
  let shx=0, shy=0; if(cur.kind==='remove' && since<.35){ const k=(1-since/.35)*22; shx=Math.sin(since*95)*k; shy=Math.cos(since*80)*k*.6; }
  s.pw.style.transformOrigin=((s.fx??.5)*100)+'% '+((s.fy??.5)*100)+'%'; s.pw.style.transform='translate('+shx+'px,'+shy+'px) scale('+(z*kick)+')';
  s.fl.style.opacity=(cur.kind!=='start' && since<.22) ? .38*(1-since/.22) : 0;
  // titles
  s.te.forEach((o,k)=>{ const nx=s.te[k+1], st=o.T.at||0, en=nx?(nx.T.at-.12):(o.T.out??1e9); const vis=lt>=st && lt<en+.12; const fo=lt>en?1-cl((lt-en)/.12):1;
    if(o.a){ const p=eo((lt-st)/.3); o.a.style.opacity=vis?p*fo:0; o.a.style.transform='translateY('+(40*(1-p))+'px)'; }
    if(o.b){ const p=cl((lt-st-.14)/.38); o.b.style.opacity=vis?cl(p*3)*fo:0; o.b.style.transform='scale('+(.72+.28*eb(p))+')'; } });
  // the app's round card
  if(cur.card || s.card){ const ci=cl((lt-(s.cardIn??.25))/.5), co=s.cardOut!=null?cl((lt-s.cardOut)/.35):0; s.cw.style.transform='translateY('+(1100*(1-eb(ci))+1100*eio(co))+'px)'; s.cw.style.opacity=ci>0?1:0;
    const pc=prev&&prev.card?prev.card:cur.card; const x=cur.kind==='start'?1:cl(since/.14); setSrc(s.c1,cimg(pc)); setSrc(s.c2,cimg(cur.card||pc)); s.c1.style.opacity=1; s.c2.style.opacity=x;
    const hNow=CARDS[cur.card||pc].h*SC; s.pl.style.bottom=(372+hNow+22)+'px'; s.pl.style.opacity=(ci>=1&&!co)?1:0; s.cw.style.height=hNow+'px';
    // the finger: comes in before the next tap, presses on it
    const nxt=acts.find(a=>a.t>lt-.25 && lt>=a.t-.55); let fo=0;
    if(nxt){ const before=acts[acts.indexOf(nxt)-1]; const cardB=before?before.card:s.card; const q=nxt.kind==='remove'?btn(cardB,nxt.who):btn(cardB,'+'); const hb=CARDS[cardB].h*SC;
      const cx=(nxt.kind==='remove'? q.x+q.w-9 : q.x+q.w/2)*SC, cy=(nxt.kind==='remove'? q.y+9 : q.y+31)*SC; const d=lt-nxt.t; fo=d<0?eo((d+.55)/.3):1-cl(d/.25); const sc=d<0?1.6-.6*eo((d+.55)/.4):(.8+.5*cl(d/.25));
      s.fg.style.left=(cx-52)+'px'; s.fg.style.top=(cy-52)+'px'; s.fg.style.transform='scale('+sc+')'; }
    s.fg.style.opacity=fo;
    let po=0; if(cur.kind==='add' && since<.6){ const q=btn(cur.card,'last'); const cx=(q.x+q.w/2)*SC, cy=(q.y+31)*SC; s.pp.style.left=(cx-75)+'px'; s.pp.style.top=(cy-75)+'px'; s.pp.style.transform='scale('+(.6+1.1*eo(since/.6))+')'; po=1-since/.6; }
    s.pp.style.opacity=po; } else { s.cw.style.opacity=0; s.pl.style.opacity=0; }
  const P=s.pills||[]; let ptxt=s.p||''; for(const q of P) if(lt>=q.at) ptxt=q.p; s.pl.firstChild.innerHTML=ptxt; if(!(cur.card||s.card)){ s.pl.style.bottom='400px'; s.pl.style.opacity=ptxt?cl((lt-.4)/.3):0; } }
function drawChat(s,lt){ s.ie.forEach((w,k)=>{ const at=s.items[k].at; if(lt<at){ w.style.display='none'; return; } w.style.display='flex'; const p=at<=0?1:eb((lt-at)/.26); w.style.transform='scale('+(.6+.4*p)+')'; w.style.opacity=at<=0?1:cl((lt-at)/.1); }); }
function drawEnd(s,lt){ s.parts.forEach((e,k)=>{ const st=.08+k*.09; const p=cl((lt-st)/.4); if(k===3){ e.style.transform='scale('+(.5+.5*eb(p))+')'; e.style.opacity=cl(p*3); } else { e.style.transform='translateY('+(36*(1-eo(p)))+'px)'; e.style.opacity=eo(p); } }); }
const draw=(s,lt)=>s.type==='paint'?drawPaint(s,lt):s.type==='chat'?drawChat(s,lt):drawEnd(s,lt);
window.TOTAL=TOTAL;
window.render=async(t)=>{ pending.length=0; const TD=.5; let i=R.shots.findIndex(s=>t<s.t0+s.dur); if(i<0) i=R.shots.length-1; const s=R.shots[i], lt=t-s.t0, pv=R.shots[i-1];
  R.shots.forEach(x=>{ x.el.style.display='none'; x.el.style.transform=''; x.el.style.clipPath=''; x.el.style.borderRadius=''; x.el.style.opacity=1; });
  s.el.style.display='block'; draw(s,lt);
  const tr=s.tr||'cut';
  if(pv && lt<TD && tr!=='cut' && tr!=='punch'){ pv.el.style.display='block'; draw(pv,pv.dur+ (tr==='send'?0:lt)); const p=lt/TD;
    if(tr==='send'){ const e=eio(p); pv.el.style.zIndex=50; s.el.style.zIndex=51; const sc=1-.16*Math.sin(Math.PI*cl(p*1.0)); pv.el.style.borderRadius=s.el.style.borderRadius=(70*Math.sin(Math.PI*p))+'px';
      pv.el.style.transform='translateY('+(-2050*e)+'px) scale('+sc+')'; s.el.style.transform='translateY('+(2050*(1-e))+'px) scale('+sc+')'; }
    else if(tr==='expand'){ const r=rectOf(pv,s.fromItem,99); drawChat(pv,pv.dur); s.el.style.zIndex=51; pv.el.style.zIndex=50; clip(s.el,r,eio(p)); }
    else if(tr==='collapse'){ const r=rectOf(s,s.toItem,0); draw(s,lt); pv.el.style.zIndex=52; clip(pv.el,r,1-eio(p)); pv.el.style.opacity=1-cl((p-.8)/.2); }
    else if(tr==='fade'){ pv.el.style.zIndex=50; s.el.style.zIndex=51; s.el.style.opacity=eo(p); } }
  if(tr==='punch' && lt<.3){ const k=(1-lt/.3)*26; s.el.style.transform='translate('+(Math.sin(lt*90)*k)+'px,'+(Math.cos(lt*70)*k*.6)+'px) scale('+(1+.05*(1-lt/.3))+')'; }
  await Promise.all(pending); await document.fonts.ready; };
</script>`;
(async()=>{ const PH='/tmp/reel/player-'+process.pid+'.html'; fs.writeFileSync(PH,html);
const b=await chromium.launch(); const p=await b.newPage({viewport:{width:1080,height:1920}}); p.on('pageerror',e=>console.log('ERR',e.message));
await p.goto('file://'+PH); await p.waitForTimeout(500); const total=await p.evaluate(()=>window.TOTAL);
if(process.env.AT){ for(const t of process.env.AT.split(',')){ await p.evaluate(t=>window.render(t),Number(t)); fs.writeFileSync(`/tmp/reel/at_${t}.jpg`,await p.screenshot({type:'jpeg',quality:80})); } await b.close(); return; }
const a=R.audio; const N=Math.round(total*FPS);
const ff=cp.spawn('ffmpeg',['-loglevel','error','-y','-f','image2pipe','-framerate',String(FPS),'-c:v','mjpeg','-i','-','-ss',String(a.from||0),'-i',a.file,
  '-filter_complex',`[1:a]afade=t=in:st=${a.from||0}:d=0.03,afade=t=out:st=${(a.from||0)+total-(a.fout||1.2)}:d=${a.fout||1.2}[au]`,'-map','0:v','-map','[au]',
  '-c:v','libx264','-crf','17','-preset','medium','-pix_fmt','yuv420p','-r',String(FPS),'-c:a','aac','-b:a','192k','-movflags','+faststart','-t',total.toFixed(3),OUT],{stdio:['pipe','inherit','inherit']});
for(let f=0;f<N;f++){ await p.evaluate(t=>window.render(t),f/FPS); const buf=await p.screenshot({type:'jpeg',quality:96}); if(!ff.stdin.write(buf)) await new Promise(r=>ff.stdin.once('drain',r)); }
ff.stdin.end(); await new Promise(r=>ff.on('close',r)); await b.close(); console.log(OUT,total.toFixed(2),'s',N,'frames'); })();
