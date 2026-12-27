// build.cjs name=url ... → img/<name>/ : b000..b044.png (the painting forming, chord by chord, eased) + full.png, at 1080x1920 (cover)
const { chromium } = require('playwright'); const fs=require('fs');
const BASE='http://127.0.0.1:4173'; const S=3.4, NB=Number(process.env.NB||45);
const jobs=process.argv.slice(2).map(a=>{const i=a.indexOf('='); return [a.slice(0,i),a.slice(i+1)];});
(async()=>{ const b=await chromium.launch();
for(let k=0;k<jobs.length;k+=3){ await Promise.all(jobs.slice(k,k+3).map(async([name,u])=>{ fs.mkdirSync('img/'+name,{recursive:true});
const ctx=await b.newContext({viewport:{width:360,height:640},isMobile:true,hasTouch:true});
await ctx.addInitScript(()=>{ try{ const s={paintiano_postermaker:'1',paintiano_onboarded:'1',paintiano_swiped_side:'1',paintiano_swiped_up:'1',paintiano_tour_seen:'1',paintiano_welcomed:'1'}; for(const k in s) localStorage.setItem(k,s[k]); }catch(_){} });
const p=await ctx.newPage(); await p.route('**/*',r=>{const x=r.request().url(); if(!x.startsWith(BASE)) return r.abort(); if(new URL(x).pathname.startsWith('/api/')) return r.fulfill({status:503,body:'{}'}); return r.continue();});
await p.goto(BASE+u); await p.waitForTimeout(4500); if(process.env.MOSAIC){ await p.evaluate(()=>window.__pfMosaic && window.__pfMosaic()); await p.waitForTimeout(1500); }
const n0=await p.evaluate(()=>window.__pfChords ? window.__pfChords().length : 0); const n=process.env.MAXN?Math.min(n0,Number(process.env.MAXN)):n0;
const grab=async(lim,file)=>{ const d=await p.evaluate(([S,lim])=>{ const c=window.__pfFull(S, lim); if(!c) return null; const o=document.createElement('canvas'); o.width=1080; o.height=1920; const x=o.getContext('2d'); const sc=Math.max(1080/c.width,1920/c.height); const w=c.width*sc,h=c.height*sc; x.drawImage(c,(1080-w)/2,(1920-h)/2,w,h); return o.toDataURL('image/png'); },[S,lim]); if(d) fs.writeFileSync(file,Buffer.from(d.split(',')[1],'base64')); return !!d; };
const ok=await grab(process.env.MAXN?n:0,`img/${name}/full.png`);
if(process.env.NB!=='0') for(let i=0;i<NB;i++){ const f=1-Math.pow(1-(i+1)/NB,2.2); await grab(Math.max(1,Math.round(f*n)),`img/${name}/b${String(i).padStart(3,'0')}.png`); }
console.log(name,'chords',n,'full',ok); await ctx.close(); })); }
await b.close(); })();
