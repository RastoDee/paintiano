// "Ako na to" / How it works — the ring video in For You, recorded with the Platter (Dec 2026).
// node tour-platter.cjs <LANG> <outdir>   (vite preview on :4173) → outdir/f/*.jpg + times.json + audio.webm + cues.json
// then: python3 asm.py <outdir> reel_<LANG>.mp4 (scale 720x1280 for the app)
const { chromium } = require('playwright');
const fs=require('fs');
const BASE='http://127.0.0.1:4173';
const [LANG='SK', out='tour_SK', ART='Picasso', DAY='2027-03-03T11:00:00'] = process.argv.slice(2);   // his word (15 Dec 2026): no carols, the video stays all year
(async()=>{
fs.rmSync(out,{recursive:true,force:true}); fs.mkdirSync(out+'/f',{recursive:true});
const b=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required']});
const ctx=await b.newContext({viewport:{width:360,height:640},deviceScaleFactor:2,isMobile:true,hasTouch:true});
await ctx.addInitScript((day)=>{ const R=Date, off=new R(day).getTime()-R.now(); window.__RealNow=()=>R.now(); class D extends R{ constructor(...a){ if(a.length) super(...a); else super(R.now()+off); } static now(){ return R.now()+off; } } window.Date=D; },DAY);
await ctx.addInitScript((lang)=>{
  const s={paintiano_lang:lang,paintiano_step:'3',paintiano_onboarded:'1',paintiano_swiped_side:'1',paintiano_swiped_up:'1',paintiano_tour_seen:'1',paintiano_tip_quiet:'1',paintiano_welcomed:'1',paintiano_skip_seen:'1',paintiano_clean_hint:'1',paintiano_st_menu_seen:'1',paintiano_view_asked:'1'};
  for(const k in s) if(localStorage.getItem(k)==null) localStorage.setItem(k,s[k]);
  document.addEventListener('DOMContentLoaded',()=>{ const st=document.createElement('style'); st.textContent='.pf-st-daily{visibility:hidden!important}'; document.head.appendChild(st); });
  // the sound: every node that reaches the speakers also feeds a tap that keeps each block with its wall-clock time, so a
  // pause or a late block lands where it happened instead of squeezing the track (MediaRecorder did that: the sound ran ahead)
  const orig=AudioNode.prototype.connect; const taps=new WeakMap(); window.__aud=[]; window.__audOn=true;
  const now=()=>(window.__RealNow||Date.now)();
  AudioNode.prototype.connect=function(dst,...a){ const r=orig.call(this,dst,...a);
    try{ if(dst instanceof AudioDestinationNode){ const c=dst.context; let g=taps.get(c); if(!g){ g=c.createGain(); const sp=c.createScriptProcessor(4096,2,2); const z=c.createGain(); z.gain.value=0; orig.call(g,sp); orig.call(sp,z); orig.call(z,c.destination); taps.set(c,g); const ci=window.__aud.length; window.__aud.push({sr:c.sampleRate, b:[]});
        sp.onaudioprocess=(e)=>{ if(!window.__audOn) return; const L=e.inputBuffer.getChannelData(0), R=e.inputBuffer.getChannelData(1); const o=new Int16Array(L.length*2); for(let i=0;i<L.length;i++){ o[2*i]=Math.max(-32767,Math.min(32767,L[i]*32767)); o[2*i+1]=Math.max(-32767,Math.min(32767,R[i]*32767)); } window.__aud[ci].b.push([now(), o]); }; }
      orig.call(this,g); } }catch(e){ console.log('tap fail',e.message); }
    return r; };
},LANG);
const p=await ctx.newPage();
await p.route('**/*',r=>{const u=r.request().url(); if(!u.startsWith(BASE)) return r.abort(); if(new URL(u).pathname.startsWith('/api/')) return r.fulfill({status:503,body:'{}'}); return r.continue();});
p.on('pageerror',e=>console.log('ERR',e.message));
const cdp=await ctx.newCDPSession(p); const T=(type,pts)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:pts});
const W=ms=>p.waitForTimeout(ms);
const tap=async(x,y)=>{ await T('touchStart',[{x,y,id:1}]); await W(70); await T('touchEnd',[]); };
const hold=async(x,y,ms=750)=>{ await T('touchStart',[{x,y,id:1}]); await W(ms); await T('touchEnd',[]); };
const swipe=async(x1,y1,x2,y2,n=16,dt=18)=>{ await T('touchStart',[{x:x1,y:y1,id:1}]); for(let i=1;i<=n;i++){ await T('touchMove',[{x:x1+(x2-x1)*i/n,y:y1+(y2-y1)*i/n,id:1}]); await W(dt);} await T('touchEnd',[]); };
const spread=async()=>{ await T('touchStart',[{x:165,y:240,id:1},{x:195,y:270,id:2}]); for(let i=1;i<=14;i++){ await T('touchMove',[{x:165-i*7,y:240-i*7,id:1},{x:195+i*7,y:270+i*7,id:2}]); await W(20);} await T('touchEnd',[]); };
const ctr=async(sel)=>{ const bb=await p.locator(sel).first().boundingBox(); return [bb.x+bb.width/2, bb.y+bb.height/2]; };
const center=async(nm)=>p.evaluate(async(nm)=>{ const e=[...document.querySelectorAll('.pf-plat-songs .pf-plat-cov')].find(e=>e.dataset.nm===nm); if(!e) return false; const s=e.parentElement; const r=e.getBoundingClientRect(); s.scrollBy({left:((r.x+r.width/2)-180)*s.offsetWidth/s.getBoundingClientRect().width,behavior:'smooth'}); return true; },nm);
const centerIdx=async(i)=>p.evaluate(async(i)=>{ const cs=[...document.querySelectorAll('.pf-plat-songs .pf-plat-cov')]; const e=cs[i]; if(!e) return false; const r=e.getBoundingClientRect(); { const s=e.parentElement; s.scrollBy({left:((r.x+r.width/2)-180)*s.offsetWidth/s.getBoundingClientRect().width,behavior:'smooth'}); }; return true; },i);
// the record's visible row: its discs' centres on screen (the record is scaled, so nothing is hard-coded)
const rowK=async()=>p.evaluate(()=>{ const rs=[...document.querySelectorAll('.pf-strip-grid.pf-plat :is(.pf-art-grid,.pf-color-tabs,.pf-plat-songs)')].filter(e=>e.getClientRects().length && e.getBoundingClientRect().height>20); const r=rs[rs.length-1]; if(!r) return [];
  return [...r.children].map(k=>{ const q=k.getBoundingClientRect(); return [q.x+q.width/2, q.y+q.height/2]; }).filter(c=>c[0]>-20 && c[0]<innerWidth+20).sort((a,b)=>a[0]-b[0]); });
const rowAt=async(dx)=>{ const ks=await rowK(); const cx=180; const c=ks.reduce((b,k)=>Math.abs(k[0]-cx)<Math.abs(b[0]-cx)?k:b, ks[0]||[180,482]); if(!dx) return c; const i=ks.indexOf(c); return ks[Math.max(0,Math.min(ks.length-1,i+dx))]; };
const groupIdx=async(i)=>{ await centerIdx(i); await W(900); const c=await rowAt(0); await tap(c[0],c[1]); };
// the recorder
const times=[]; let n=0, t0=0; const cues=[];
let recOn=false, recDone=null; const recLoop=async()=>{ const cs=await ctx.newCDPSession(p); while(recOn){ try{ const r=await cs.send('Page.captureScreenshot',{format:'jpeg',quality:88,optimizeForSpeed:true}); const i=n++; times.push(Date.now()/1000); fs.writeFileSync(`${out}/f/${String(i).padStart(5,'0')}.jpg`,Buffer.from(r.data,'base64')); }catch(_){ await new Promise(r=>setTimeout(r,30)); } } };   // screenshots, not the screencast: the screencast ignores the device pixel ratio (360 px frames)
const cue=(k)=>{ cues.push([k, AONLY ? Date.now()/1000 : (times.length? times[times.length-1]:0)]); };
const AONLY=!!process.env.AUDIO_ONLY;   // the sound is recorded in a second pass without the screencast: with it the headless audio fell behind real time and stuttered (his ear, 15 Dec 2026)
const tRec0=Date.now();
await p.goto(BASE+'/play.html',{waitUntil:'load'});
if(!AONLY){ recOn=true; recDone=recLoop(); }   // after the page is there: a screenshot asked for during the navigation never came back (take 11 hung)   // out of season the first screen is always the Fifth (PF_FIRST)
cue('hook'); await W(6500);                                  // the first screen paints itself
cue('tap'); await tap(180,420); await W(4600);               // tap and listen: For You with the record's rim
cue('swipe'); await swipe(180,470,180,170); await W(4600);  // swipe up: next painting
cue('studio');                                               // tap Štúdio on the rim
const st=await p.evaluate(()=>{ const t=[...document.querySelectorAll('.pf-plat-fy textPath')].map(e=>e.getBoundingClientRect()).filter(r=>r.width>0).sort((a,b)=>b.x-a.x)[0]; return t?[t.x+t.width/2,t.y+t.height/2]:null; });
await tap(st[0],st[1]); await W(3400);
cue('art'); for(let k=0;k<8;k++){ const c=await p.evaluate(()=>{ const nb=document.querySelector('.pf-plat-nm b'); return nb?nb.textContent.trim():''; }); if(c.startsWith(ART)) break; const ry=(await rowAt(0))[1]; await swipe(230,ry,150,ry,10,24); await W(650); }
{ const c=await rowAt(0); await tap(c[0],c[1]); } await W(2600);   // turn the record to a painter, tap = his style
cue('hold'); let [nx,ny]=await ctr('.pf-plat-nm b'); await hold(nx,ny,800); await W(1300);
const rad=async(k)=>p.evaluate((k)=>{ const bs=[...document.querySelectorAll('.pf-plat-rad button')]; const b=bs[k]; if(!b) return null; const r=b.getBoundingClientRect(); return [r.x+r.width/2,r.y+r.height/2]; },k);
let rp=await rad(1); await tap(rp[0],rp[1]); await W(1400);              // Paleta
cue('col'); { const c=await rowAt(1); await tap(c[0],c[1]); } await W(1800); { const c=await rowAt(-2); await tap(c[0],c[1]); } await W(2200);
cue('photo'); let [bx,by]=await ctr('.pf-plat-nm .bk'); await tap(bx,by); await W(700);   // ‹ back to the painters
[nx,ny]=await ctr('.pf-plat-nm b'); await tap(nx,ny); await W(1000);      // the name = songs
await p.evaluate(()=>document.querySelectorAll('.pf-plat-songs .pf-plat-cov').length).then(async k=>{ await groupIdx(k-1); }); await W(700);                                         // the 5th platter: Picture
await groupIdx(0); await W(700);                                         // Christmas pictures
await groupIdx(1); await W(4200);                                         // the 2nd: Winter Landscape (Friedrich)
cue('big'); await spread(); await W(2600); await spread(); await W(2400);
cue('share'); [nx,ny]=await ctr('.pf-plat-nm b'); await tap(nx,ny); await W(1300);
[nx,ny]=await ctr('.pf-plat-nm b'); await hold(nx,ny,800); await W(1200); rp=await p.evaluate(()=>{ const bs=[...document.querySelectorAll('.pf-plat-rad button')]; const b=bs[bs.length-1]; if(!b) return null; const r=b.getBoundingClientRect(); return [r.x+r.width/2,r.y+r.height/2]; }); if(rp){ await tap(rp[0],rp[1]); } await W(4000);
if(!AONLY){ recOn=false; await recDone; }
console.log('real secs',(Date.now()-tRec0)/1000);
await p.evaluate(()=>{ window.__audOn=false; });
{ const A=await p.evaluate(()=>window.__aud.map(c=>({sr:c.sr, t:c.b.map(x=>x[0]), n:c.b.map(x=>x[1].length)})));
  fs.writeFileSync(out+'/audio.json',JSON.stringify(A));
  for(let ci=0; ci<A.length; ci++){ const fd=fs.openSync(`${out}/audio_${ci}.raw`,'w'); for(let k=0;k<A[ci].t.length;k+=40){ const b64=await p.evaluate(([ci,k])=>{ const bs=window.__aud[ci].b.slice(k,k+40); let tot=0; bs.forEach(x=>tot+=x[1].length); const all=new Int16Array(tot); let o=0; bs.forEach(x=>{ all.set(x[1],o); o+=x[1].length; }); const u=new Uint8Array(all.buffer); let s=''; for(let i=0;i<u.length;i+=32768) s+=String.fromCharCode.apply(null,u.subarray(i,i+32768)); return btoa(s); },[ci,k]); fs.writeSync(fd,Buffer.from(b64,'base64')); } fs.closeSync(fd); } }
fs.writeFileSync(out+'/times.json',JSON.stringify({times, tRec0})); fs.writeFileSync(out+'/cues.json',JSON.stringify(cues.map(([k,t])=>[k,+(t-(AONLY?tRec0/1000:times[0])).toFixed(2)])));
console.log('frames',n, fs.readFileSync(out+'/cues.json','utf8'));
await b.close();
})();
