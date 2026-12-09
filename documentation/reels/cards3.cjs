const { chromium } = require('playwright'); const fs=require('fs');
const icon='data:image/png;base64,'+fs.readFileSync('/tmp/reel/icon.png').toString('base64');
const css=fs.readFileSync('/tmp/reel/fonts/c.css','utf8')+`
body{margin:0;width:1080px;height:1920px;background:transparent;font-family:Inter,sans-serif;color:#fff}
.top{position:absolute;top:0;left:0;right:0;height:620px;background:linear-gradient(rgba(6,5,10,.66),rgba(6,5,10,.38) 55%,rgba(6,5,10,0))}
.t{position:absolute;top:210px;left:0;right:0;text-align:center}
.a{font-size:96px;font-weight:800;letter-spacing:-2px;line-height:1.02;text-shadow:0 3px 18px rgba(0,0,0,.45)}
.b{font-family:'Cormorant Garamond',serif;font-style:italic;font-weight:600;font-size:124px;color:#f1c66b;line-height:1.0;margin-top:2px;text-shadow:0 3px 18px rgba(0,0,0,.5)}
.pill{position:absolute;bottom:210px;left:0;right:0;text-align:center}
.pill span{display:inline-block;background:rgba(10,8,14,.62);border-radius:40px;padding:16px 34px;font-size:36px;font-weight:600;color:#f2eee8}
.pill b{font-weight:800}
.end{position:absolute;inset:0;background:radial-gradient(ellipse at 50% 40%,#1c1726,#07060b 70%);display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center}
.end img{width:200px;height:200px;border-radius:44px}
.end .nm{font-family:'Cormorant Garamond',serif;font-weight:600;font-size:110px;color:#f1c66b;margin-top:20px}
.end .ln{width:120px;height:2px;background:rgba(241,198,107,.5);margin:26px 0 110px}
.end .f1{font-size:84px;font-weight:800}
.end .f2{font-family:'Cormorant Garamond',serif;font-style:italic;font-weight:600;font-size:104px;color:#f1c66b}
.end .url{font-size:52px;font-weight:700;margin-top:30px}
.end .ask{margin-top:120px;background:rgba(242,238,232,.12);border-radius:44px;padding:20px 44px;font-size:42px;font-weight:700}`;
const cards=JSON.parse(fs.readFileSync(process.argv[2],'utf8'));
(async()=>{ const b=await chromium.launch(); const p=await b.newPage({viewport:{width:1080,height:1920}});
for(const c of cards){ let h='';
 if(c.end){ h=`<div class=end><img src="${icon}"><div class=nm>Paintiano</div><div class=ln></div><div class=f1>Free on</div><div class=f2>iPhone, Android &amp; web</div><div class=url>paintiano.app</div><div class=ask>${c.end}</div></div>`; }
 else { if(c.a||c.b) h+=`<div class=top></div><div class=t>${c.a?`<div class=a>${c.a}</div>`:''}${c.b?`<div class=b>${c.b}</div>`:''}</div>`; if(c.p) h+=`<div class=pill><span>${c.p}</span></div>`; }
 await p.setContent(`<style>${css}</style>${h}`); await p.evaluate(()=>document.fonts.ready); await p.waitForTimeout(250); await p.screenshot({path:`/tmp/reel/cards/${c.id}.png`,omitBackground:!c.end}); }
await b.close(); })();
