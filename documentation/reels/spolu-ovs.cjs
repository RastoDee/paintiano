// ovs.cjs cards.json → cards/<id>.png : title (a/b), "inspired by" line (p), the app's real Spolu card (sc: file in sc/, tap: index of the ✕ button to ring), or an end card
const { chromium } = require('playwright'); const fs=require('fs');
const d64=f=>'data:image/png;base64,'+fs.readFileSync(f).toString('base64'); const icon=d64('/tmp/reel/icon.png');
const CW=800, SC=CW/366, CB=372;   // card width px, scale, distance of its bottom from the frame's bottom (clear of the Reels caption)
const css=fs.readFileSync('/tmp/reel/fonts/c.css','utf8')+`
body{margin:0;width:1080px;height:1920px;background:transparent;font-family:Inter,sans-serif;color:#fff;overflow:hidden}
.tg{background:linear-gradient(90deg,#8b2cf5,#f0189a 60%,#ff8a3c);border-radius:60px;padding:14px 44px 14px 54px;font-size:46px;font-weight:800;letter-spacing:10px;box-shadow:0 0 50px rgba(240,24,154,.6);display:inline-block}.sg{position:absolute;top:150px;left:0;right:0;text-align:center}.tg.L{font-size:104px;padding:34px 70px 34px 90px;border-radius:120px;letter-spacing:20px;box-shadow:0 0 120px rgba(240,24,154,.7)}
.top{position:absolute;top:0;left:0;right:0;height:720px;background:linear-gradient(rgba(6,5,10,.9),rgba(6,5,10,.74) 55%,rgba(6,5,10,0))}
.t{position:absolute;top:290px;left:30px;right:30px;text-align:center}
.a{font-size:92px;font-weight:800;letter-spacing:-2px;line-height:1.02;text-shadow:0 3px 18px rgba(0,0,0,.45)}
.b{font-family:'Cormorant Garamond',serif;font-style:italic;font-weight:600;font-size:120px;color:#f1c66b;line-height:1.0;margin-top:4px;text-shadow:0 3px 18px rgba(0,0,0,.5)}
.cw{position:absolute;left:${(1080-CW)/2}px;bottom:${CB}px;width:${CW}px}
.cw img{display:block;width:${CW}px;border-radius:${24*SC}px;box-shadow:0 18px 60px rgba(0,0,0,.6)}
.pill{position:absolute;left:0;right:0;text-align:center}
.pill span{display:inline-block;background:rgba(10,8,14,.72);border-radius:40px;padding:12px 28px;font-size:31px;font-weight:600;color:#f2eee8}
.pill b{font-weight:800}
.ring{position:absolute;width:96px;height:96px;border-radius:50%;border:7px solid #fff;box-shadow:0 0 0 5px rgba(240,24,154,.9),0 0 40px rgba(240,24,154,.9);background:rgba(255,255,255,.18)}
.end{position:absolute;inset:0;background:radial-gradient(ellipse at 50% 40%,#1c1726,#07060b 70%);display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center}
.end img{width:150px;height:150px;border-radius:44px}
.end .nm{font-family:'Cormorant Garamond',serif;font-weight:600;font-size:88px;color:#f1c66b;margin-top:14px}
.end .ln{width:120px;height:2px;background:rgba(241,198,107,.5);margin:18px 0 60px}
.end .f1{font-size:66px;font-weight:800;letter-spacing:-1px;margin-top:64px}
.end .f2{font-family:'Cormorant Garamond',serif;font-style:italic;font-weight:600;font-size:88px;color:#f1c66b;line-height:1}
.end .fr{font-size:40px;font-weight:600;margin-top:60px;color:#d9d5cf}.end .url{font-size:52px;font-weight:700;margin-top:10px}
.end .ask{margin-top:70px;background:rgba(242,238,232,.12);border-radius:44px;padding:20px 44px;font-size:42px;font-weight:700}`;
const cards=JSON.parse(fs.readFileSync(process.argv[2],'utf8')); fs.mkdirSync('/tmp/reel/cards',{recursive:true});
(async()=>{ const b=await chromium.launch(); const p=await b.newPage({viewport:{width:1080,height:1920}});
for(const c of cards){ let h='';
 if(c.end){ h=`<div class=end><img src="${icon}"><div class=nm>Paintiano</div><div class=ln></div><span class='tg L'>TOGETHER</span><div class=f1>${c.e1}</div><div class=f2>${c.e2}</div><div class=fr>Free on iPhone, Android &amp; web</div><div class=url>paintiano.app</div><div class=ask>${c.end}</div></div>`; }
 else { if(c.a||c.b) h+=`<div class=top></div><div class=sg><span class=tg>TOGETHER</span></div><div class=t>${c.a?`<div class=a>${c.a}</div>`:''}${c.b?`<div class=b>${c.b}</div>`:''}</div>`;
  let ch=0; if(c.sc){ const j=JSON.parse(fs.readFileSync(`/tmp/reel/sc/${c.sc}.json`,'utf8')); ch=j.h*SC; let ring='';
    if(c.tap!=null){ const q=j.btns[c.tap]; const x=(c.plus? q.x+q.w/2 : q.x+q.w-9)*SC-48, y=(c.plus? q.y+31 : q.y+9)*SC-48; ring=`<div class=ring style="left:${x}px;top:${y}px"></div>`; }
    h+=`<div class=cw><img src="${d64(`/tmp/reel/sc/${c.sc}.png`)}">${ring}</div>`; }
  if(c.p) h+=`<div class=pill style="bottom:${c.sc? CB+ch+22 : 400}px"><span>${c.p}</span></div>`; }
 await p.setContent(`<style>${css}</style>${h}`); await p.evaluate(()=>document.fonts.ready); await p.waitForTimeout(300); await p.screenshot({path:`/tmp/reel/cards/${c.id}.png`,omitBackground:!c.end}); }
await b.close(); })();
