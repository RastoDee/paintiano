// The Kiss played as music, today's way there (title → Image → a source row → the Klimt cover); the picture's rectangle ~8×/s for the whole pass.
// node kiss.js OUT [maxSecs]
const L=require('./lib.js'); const fs=require('fs');
const [OUT,MAX]=process.argv.slice(2); fs.rmSync(OUT,{recursive:true,force:true}); fs.mkdirSync(OUT,{recursive:true});
(async()=>{ const T=await L.open({dsf:2,ss:2}); const p=T.p; await T.go('clairdelune','hokusai',0);
 const R=(sel)=>p.evaluate((s)=>[...document.querySelectorAll(s)].map(e=>{const r=e.getBoundingClientRect(); return {t:(e.innerText||e.getAttribute('aria-label')||'').replace(/\s+/g,' ').slice(0,60),x:r.x,y:r.y,w:r.width,h:r.height};}).filter(r=>r.w>0&&r.x+r.w>0&&r.x<innerWidth), sel);
 const tapR=async(r,w)=>{ if(!r) throw new Error('missing target'); await T.tap(r.x+r.w/2,r.y+r.h/2); await T.wait(w||1800); };
 await tapR((await R('.pf-st-row .pf-st-tt'))[0], 1800); const tb=(await R('.pf-chg-tab')).sort((a,b)=>a.x-b.x); await tapR(tb[1], 1800);
 await tapR((await R('.pf-chg-rows.src .pf-chg-row'))[0], 2500); const cs=await R('.pf-picker-dialog .pf-pk-cov'); const k=cs.find(b=>/Klimt/.test(b.t)); if(!k) throw new Error('no Klimt cover');
 await tapR(k, 600); const t0=Date.now();
 const rect=await p.evaluate(()=>{ const i=[...document.querySelectorAll('img')].sort((a,b)=>b.naturalWidth-a.naturalWidth)[0]; const r=i.getBoundingClientRect(); return {x:Math.round(r.x),y:Math.round(r.y),width:Math.round(r.width),height:Math.round(r.height)}; }); console.log('rect',JSON.stringify(rect));
 await p.screenshot({path:OUT+'/plate.png'}); const ts=[]; let i=0, idle=0; const maxS=+(MAX||170);
 while((Date.now()-t0)/1000<maxS){ await p.screenshot({path:`${OUT}/f${String(i++).padStart(4,'0')}.jpg`, type:'jpeg', quality:92, clip:rect}); ts.push((Date.now()-t0)/1000); await T.wait(35);
   if(i%40===0){ if(!(await T.isPlaying())){ if(++idle>=1) break; } else idle=0; } if(i%200===0) console.log('frame',i,Math.round((Date.now()-t0)/1000)); }
 await p.screenshot({path:OUT+'/plate_end.png'});
 fs.writeFileSync(OUT+'/meta.json',JSON.stringify({rect,ts})); console.log('frames',i,'secs',Math.round((Date.now()-t0)/1000));
 await T.close(); process.exit(0); })().catch(e=>{ console.log('FAIL',e.message); process.exit(1); });
