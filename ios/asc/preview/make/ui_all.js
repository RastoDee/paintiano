// Today's Studio chrome in one language (no "+ Change" any more: the title opens the sheet), black + white for the matte,
// and the screen of The Kiss playing as music, reached the way it is today: title → Image → a source row → the Klimt cover.
// node ui_all.js LANG [OUTDIR]
const L=require('./lib.js'); const fs=require('fs');
const LANG=process.argv[2]; const OUT=process.argv[3]||(__dirname+'/'+(LANG==='EN'?'ui':'ui_'+LANG)); fs.mkdirSync(OUT,{recursive:true});
(async()=>{ const {W,H}=L; let T=await L.open({dsf:2,ss:2,lang:LANG,locale:L.LOC[LANG]}); let p=T.p;
 const R=(sel)=>p.evaluate((s)=>[...document.querySelectorAll(s)].map(e=>{const r=e.getBoundingClientRect(); return {t:(e.innerText||e.getAttribute('aria-label')||'').replace(/\s+/g,' ').slice(0,60),x:r.x,y:r.y,w:r.width,h:r.height};}).filter(r=>r.w>0&&r.x+r.w>0&&r.x<innerWidth), sel);
 const tapR=async(r,w)=>{ if(!r) throw new Error('missing target'); await T.tap(r.x+r.w/2,r.y+r.h/2); await T.wait(w||1800); };
 const set=(inv)=>p.evaluate((inv)=>{ let s=document.getElementById('__mat'); if(!s){ s=document.createElement('style'); s.id='__mat'; document.head.appendChild(s); }
   s.textContent=`canvas{filter:brightness(0)${inv?' invert(1)':''} !important} canvas[aria-hidden="true"]{display:none !important} .pf-st-vd{visibility:hidden !important} *{transition:none !important;animation:none !important;caret-color:transparent}`; }, inv);
 for(const A of ['hokusai','gold','monet','mondrian','kandinsky']){ await T.go('clairdelune',A,0); await T.tap(W/2,H*0.5); await T.wait(3500);
   if(!(await T.isPlaying())) console.log(LANG,A,'NOT PLAYING');
   await p.screenshot({path:`${OUT}/${A}_real.png`}); await set(false); await T.wait(350); await p.screenshot({path:`${OUT}/${A}_k.png`}); await set(true); await T.wait(350); await p.screenshot({path:`${OUT}/${A}_w.png`}); console.log(LANG,A,'ok'); }
 await T.close();
 T=await L.open({dsf:2,ss:2,lang:LANG,locale:L.LOC[LANG]}); p=T.p; await T.go('clairdelune','hokusai',0);
 await tapR((await R('.pf-st-row .pf-st-tt'))[0], 1800); const tb=(await R('.pf-chg-tab')).sort((a,b)=>a.x-b.x); await tapR(tb[1], 1800);
 await tapR((await R('.pf-chg-rows.src .pf-chg-row'))[0], 2500); const cs=await R('.pf-picker-dialog .pf-pk-cov'); const k=cs.find(b=>/Klimt/.test(b.t));
 if(!k){ console.log(LANG,'KISS MISSING',JSON.stringify(cs.map(c=>c.t))); await T.close(); process.exit(1); }
 await tapR(k, 700); await p.screenshot({path:`${OUT}/kiss_plate.png`});
 const r=await p.evaluate(()=>{ const i=[...document.querySelectorAll('img')].sort((a,b)=>b.naturalWidth-a.naturalWidth)[0]; const r=i.getBoundingClientRect(); return [Math.round(r.x),Math.round(r.y),Math.round(r.width),Math.round(r.height)]; });
 await T.wait(600); console.log(LANG,'kiss ok','rect',JSON.stringify(r),'playing',await T.isPlaying()); await T.close(); process.exit(0); })().catch(e=>{ console.log(LANG,'FAIL',e.message); process.exit(1); });
