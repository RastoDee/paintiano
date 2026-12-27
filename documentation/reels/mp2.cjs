const { chromium } = require('playwright'); const fs=require('fs'); const BASE='http://127.0.0.1:4173';
(async()=>{ const b=await chromium.launch(); const ctx=await b.newContext({viewport:{width:360,height:640},isMobile:true,hasTouch:true});
await ctx.addInitScript(()=>{ const s={paintiano_postermaker:'1',paintiano_onboarded:'1',paintiano_swiped_side:'1',paintiano_swiped_up:'1',paintiano_tour_seen:'1',paintiano_welcomed:'1'}; for(const k in s) localStorage.setItem(k,s[k]); });
const p=await ctx.newPage(); await p.route('**/*',r=>{const x=r.request().url(); if(!x.startsWith(BASE)) return r.abort(); if(new URL(x).pathname.startsWith('/api/')) return r.fulfill({status:503,body:'{}'}); return r.continue();});
await p.goto(BASE+'/play.html?'+(process.env.PIECE||'piece=clairdelune')+'&r=7'); await p.waitForTimeout(4500);
await p.evaluate(()=>window.__pfMosaic()); await p.waitForTimeout(1500);
fs.mkdirSync('img/ml',{recursive:true});
const NB=45; const n=await p.evaluate(()=>window.__pfChords().length); const L0=Number(process.env.LIMS||8);
const lims=[...Array(Number(process.env.LIMS||12)).keys()].map(i=>i+1);
for(const lim of lims){ const d=await p.evaluate((lim)=>window.__pfFull(3.4, lim).toDataURL('image/png'),lim); fs.writeFileSync(`img/ml/l${String(lim).padStart(3,'0')}.png`,Buffer.from(d.split(',')[1],'base64')); }
// whole-song build from lim 8 to full, eased
fs.mkdirSync('img/mz',{recursive:true});
for(let i=0;i<NB;i++){ const f=Math.pow((i+1)/NB,1.8); const lim=Math.max(L0,Math.round(L0+f*(n-L0))); const d=await p.evaluate((lim)=>window.__pfFull(3.4, lim).toDataURL('image/png'),lim); fs.writeFileSync(`img/mz/b${String(i).padStart(3,'0')}.png`,Buffer.from(d.split(',')[1],'base64')); }
const d=await p.evaluate(()=>window.__pfFull(3.4, 0).toDataURL('image/png')); fs.writeFileSync('img/mz/full.png',Buffer.from(d.split(',')[1],'base64'));
await b.close(); })();
