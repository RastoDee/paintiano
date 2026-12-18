const { chromium } = require('playwright'); const fs=require('fs'); const BASE='http://127.0.0.1:4173';
(async()=>{ const b=await chromium.launch(); const ctx=await b.newContext({viewport:{width:360,height:640},isMobile:true,hasTouch:true});
await ctx.addInitScript(()=>{ const s={paintiano_postermaker:'1',paintiano_onboarded:'1',paintiano_swiped_side:'1',paintiano_swiped_up:'1',paintiano_tour_seen:'1',paintiano_welcomed:'1'}; for(const k in s) localStorage.setItem(k,s[k]); });
const p=await ctx.newPage(); await p.route('**/*',r=>{const x=r.request().url(); if(!x.startsWith(BASE)) return r.abort(); if(new URL(x).pathname.startsWith('/api/')) return r.fulfill({status:503,body:'{}'}); return r.continue();});
await p.goto(BASE+'/play.html?'+(process.env.PIECE||'piece=clairdelune')+'&r=7'); await p.waitForTimeout(4500);
fs.writeFileSync('cl_chords.json', JSON.stringify(await p.evaluate(()=>window.__pfChords())));
await b.close(); })();
