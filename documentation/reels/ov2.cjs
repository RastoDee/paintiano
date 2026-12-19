const { chromium } = require('playwright'); const fs=require('fs');
const css=fs.readFileSync('/tmp/reel/fonts/c.css','utf8')+`
body{margin:0;width:1080px;height:1920px;background:transparent;font-family:Inter,sans-serif;color:#fff}
.top{position:absolute;top:0;left:0;right:0;height:640px;background:linear-gradient(rgba(8,6,12,.62),rgba(8,6,12,.35) 55%,rgba(8,6,12,0))}
.t{position:absolute;top:230px;left:0;right:0;text-align:center}
.a{font-size:92px;font-weight:800;letter-spacing:-1.5px;line-height:1.02;text-shadow:0 3px 18px rgba(0,0,0,.45)}
.b{font-family:'Cormorant Garamond',serif;font-style:italic;font-weight:600;font-size:118px;color:#f1c66b;line-height:1.0;margin-top:4px;text-shadow:0 3px 18px rgba(0,0,0,.45)}
.s{font-size:44px;font-weight:600;margin-top:22px;opacity:.95;text-shadow:0 2px 10px rgba(0,0,0,.6)}`;
const cards=JSON.parse(fs.readFileSync(process.argv[2],'utf8'));
(async()=>{ const b=await chromium.launch(); const p=await b.newPage({viewport:{width:1080,height:1920}});
for(const c of cards){ await p.setContent(`<style>${css}</style><div class=top></div><div class=t>${c.a?`<div class=a>${c.a}</div>`:''}${c.b?`<div class=b>${c.b}</div>`:''}${c.s?`<div class=s>${c.s}</div>`:''}</div>`); await p.evaluate(()=>document.fonts.ready); await p.waitForTimeout(300); await p.screenshot({path:`/tmp/reel/${c.id}.png`,omitBackground:true}); }
await b.close(); })();
