const { chromium } = require('playwright');
const css=`body{margin:0;width:1080px;height:1920px;background:transparent;font-family:Inter,sans-serif;color:#fff}
.q{position:absolute;top:250px;left:0;right:0;text-align:center}
.big{font-size:96px;font-weight:800;letter-spacing:-1px;text-shadow:0 4px 24px rgba(0,0,0,.55),0 2px 4px rgba(0,0,0,.5)}
.small{font-size:46px;font-weight:600;opacity:.95;margin-top:14px;text-shadow:0 2px 12px rgba(0,0,0,.6)}
.pill{display:inline-block;background:rgba(20,16,10,.55);border-radius:40px;padding:22px 46px}`;
const pages={
 q:`<div class=q><div class="pill"><div class=big>Who inspired<br>this painting?</div><div class=small>Guess in the comments · answer at the end</div></div></div>`,
 a:`<div class=q><div class="pill"><div class=small>inspired by</div><div class=big>Katsushika Hokusai</div><div class=small>Music: Beethoven · Symphony No. 5</div></div></div>`
};
(async()=>{ const b=await chromium.launch(); const p=await b.newPage({viewport:{width:1080,height:1920}});
for(const k in pages){ await p.setContent(`<style>${css}</style>${pages[k]}`); await p.screenshot({path:`ov_${k}.png`,omitBackground:true}); }
await b.close(); })();
