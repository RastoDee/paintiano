// sig.cjs <piece>… → the piece's ✦ Signature as the app computes it (cast, style, palette) and its seven traits (the app's own functions, read from the source)
const { chromium } = require('playwright'); const fs=require('fs');
const src=fs.readFileSync('/home/user/paintiano/src/paintiano/05-main.jsx','utf8');
const L=src.split(/\r?\n/); const i0=L.findIndex(x=>x.startsWith('function _sig4AxesRaw(z)')), i1=L.findIndex(x=>x.startsWith('function _sig4Axes(z)'));
const pre=L.filter((x,i)=>i<i0 && (/^const SIG4_AX = /.test(x)||/^const SIG4_MREF *=/.test(x)));
const code=pre.concat(L.slice(i0,i1+1)).join('\n');
const axes=new Function(code+'\nreturn _sig4Axes;')();
(async()=>{ const b=await chromium.launch(); const out={};
for(const piece of process.argv.slice(2)){ const ctx=await b.newContext({viewport:{width:360,height:640},isMobile:true,hasTouch:true});
  await ctx.addInitScript(()=>{ try{ const s={paintiano_postermaker:'1',paintiano_onboarded:'1',paintiano_swiped_side:'1',paintiano_swiped_up:'1',paintiano_tour_seen:'1',paintiano_welcomed:'1'}; for(const k in s) localStorage.setItem(k,s[k]); }catch(_){} });
  const p=await ctx.newPage(); await p.route('**/*',r=>{const x=r.request().url(); if(!x.startsWith('http://127.0.0.1:4173')) return r.abort(); if(new URL(x).pathname.startsWith('/api/')) return r.fulfill({status:503,body:'{}'}); return r.continue();});
  await p.goto('http://127.0.0.1:4173/play.html?piece='+piece); await p.waitForTimeout(5000);
  const g=await p.evaluate(()=>{ const s=globalThis.__PAINT_SONG_SIG; return s?{keys:s.keys,phs:s.phs,ph:s.ph,fs:s.fs,mode:s.mode,z:s.z}:null; });
  if(g){ const m=axes(g.z); out[piece]={keys:g.keys,phs:g.phs||[g.ph],fs:g.fs,mode:g.mode,m:Object.fromEntries(Object.entries(m).map(([k,v])=>[k,+v.toFixed(2)]))}; } console.log(piece,JSON.stringify(out[piece])); await ctx.close(); }
fs.writeFileSync('/tmp/reel/sig.json',JSON.stringify(out,null,1)); await b.close(); })();
