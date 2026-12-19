// cardshot.cjs name=url ... → sc/<name>.png (the app's real Spolu round card, 3x) + sc/<name>.json (✕ button boxes relative to the card, css px)
const { chromium } = require('playwright'); const fs=require('fs'); fs.mkdirSync('sc',{recursive:true});
const BASE='http://127.0.0.1:4173';
(async()=>{ const b=await chromium.launch();
for(const a of process.argv.slice(2)){ const i=a.indexOf('='), name=a.slice(0,i), u=a.slice(i+1);
const ctx=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:3});
await ctx.addInitScript(()=>{ try{ const s={paintiano_onboarded:'1',paintiano_swiped_side:'1',paintiano_swiped_up:'1',paintiano_tour_seen:'1',paintiano_welcomed:'1',paintiano_step:'3',paintiano_lang:'EN',pf_spolu_name:'Mia'}; for(const k in s) localStorage.setItem(k,s[k]); }catch(_){} });
const p=await ctx.newPage(); await p.route('**/*',r=>{const x=r.request().url(); if(!x.startsWith(BASE)) return r.abort(); if(new URL(x).pathname.startsWith('/api/')) return r.fulfill({status:503,body:'{}'}); return r.continue();});
await p.goto(BASE+u); await p.waitForSelector('.pf-sp-card',{timeout:20000}); await p.waitForTimeout(6000);
const el=await p.$('.pf-sp-card'); await el.screenshot({path:`sc/${name}.png`});
const info=await p.evaluate(()=>{ const c=document.querySelector('.pf-sp-card'), r=c.getBoundingClientRect(); return { w:r.width, h:r.height, btns:[...c.querySelectorAll('button')].map(x=>{const q=x.getBoundingClientRect(); return {t:(x.textContent||'').trim().slice(0,20), l:x.getAttribute('aria-label'), x:q.left-r.left, y:q.top-r.top, w:q.width, h:q.height};}) }; });
fs.writeFileSync(`sc/${name}.json`,JSON.stringify(info)); console.log(name,info.w,info.h,info.btns.length); await ctx.close(); }
await b.close(); })();
