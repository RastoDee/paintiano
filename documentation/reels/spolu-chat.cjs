// chat.cjs → img/<scene>/f000.png… (30 fps): a chat between two friends, bubbles arriving one by one. Scenes are defined below.
const { chromium } = require('playwright'); const fs=require('fs');
const d64=f=>'data:image/jpeg;base64,'+fs.readFileSync(f).toString('base64');
const thumb=n=>{ const o=`/tmp/reel/img/${n}/th.jpg`; require('child_process').execSync(`ffmpeg -loglevel error -y -i /tmp/reel/img/${n}/full.png -vf "crop=1080:780:0:420,scale=720:-1" ${o}`); return d64(o); };
const bub=(me,t)=>`<div class="bb ${me?'me':''}">${t}</div>`;
const link=(me,bg,t,d)=>`<div class="lk ${me?'me':''}"><img src="${thumb(bg)}"><div class="lt"><b>${t}</b><i>${d}</i><span>paintiano.app</span></div></div>`;
const T1='In the Hall of the Mountain King — Grieg · inspired by Claude Monet · Paintiano', T2='In the Hall of the Mountain King — Grieg · inspired by Monet & Kusama · Paintiano';
const L1=link(1,'x1',T1,'Round 2: add a painter or take one out, then send it back.'), L2=link(0,'x2',T2,'Mia → Kenji · Round 3: add a painter or take one out, then send it back.');
const scenes={
 ch1:{dur:3.8, items:[[0.25,bub(1,'bored')],[1.0,bub(1,'paint with me?')],[1.8,L1]]},
 ch2:{dur:3.4, items:[[0.35,L2],[1.3,bub(0,'your turn')],[2.1,bub(1,'WAIT')],[2.6,bub(1,'this is so good')]]}};
const css=`body{margin:0;width:1080px;height:1920px;background:#000;font-family:Inter,sans-serif;color:#fff;overflow:hidden}
.hd{position:absolute;top:0;left:0;right:0;height:420px;background:#141418;border-bottom:1px solid #26262c;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;padding-bottom:22px;box-sizing:border-box;gap:10px;font-size:34px;font-weight:500;z-index:2}
.tg{background:linear-gradient(90deg,#8b2cf5,#f0189a 60%,#ff8a3c);border-radius:60px;padding:14px 44px 14px 54px;font-size:46px;font-weight:800;letter-spacing:10px;box-shadow:0 0 50px rgba(240,24,154,.6);position:absolute;top:150px}
.av{width:100px;height:100px;border-radius:50%;background:linear-gradient(#8a8a94,#5c5c66);display:flex;align-items:center;justify-content:center;font-size:54px;font-weight:700}
.cb{position:absolute;left:36px;right:36px;top:420px;bottom:400px;display:flex;flex-direction:column;justify-content:flex-end;gap:18px;overflow:hidden}
.bb{align-self:flex-start;background:#26262b;padding:24px 38px;border-radius:52px;font-size:54px;max-width:75%;flex:none}.bb.me{align-self:flex-end;background:linear-gradient(90deg,#8b2cf5,#f0189a)}
.lk{align-self:flex-start;width:640px;border-radius:44px;overflow:hidden;background:#26262b;flex:none}.lk.me{align-self:flex-end}.lk img{display:block;width:640px;height:462px;object-fit:cover}
.lt{padding:20px 28px 26px;font-size:28px;line-height:1.25}.lt b{display:block;font-weight:700;font-size:31px}.lt i{display:block;font-style:normal;color:#c8c8d0;margin-top:6px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.lt span{color:#8e8e99;display:block;margin-top:6px}
.new{animation:none}`;
(async()=>{ const b=await chromium.launch(); const p=await b.newPage({viewport:{width:1080,height:1920}});
for(const name in scenes){ const s=scenes[name]; fs.rmSync(`img/${name}`,{recursive:true,force:true}); fs.mkdirSync(`img/${name}`,{recursive:true}); const N=Math.round(s.dur*30); let last=-2, buf=null;
 for(let f=0;f<N;f++){ const t=f/30; let h='', key='';
   for(const [at,html] of s.items){ if(at>t) continue; const a=at<0?1:Math.min(1,(t-at)/0.2), e=1-Math.pow(1-a,3); key+=at+':'+a.toFixed(3)+';'; h+=`<div style="display:flex;flex-direction:column;flex:none;transform-origin:${/ me"/.test(html.slice(0,40))?'100%':'0%'} 100%;transform:scale(${0.6+0.4*e});opacity:${e}">${html}</div>`; }
   if(key!==last){ await p.setContent(`<style>${css}</style><div class=hd><span class=tg>TOGETHER</span><div class=av>K</div><div>Kenji</div></div><div class=cb>${h}</div>`); await p.evaluate(()=>Promise.all([...document.images].map(i=>i.decode().catch(()=>{})))); buf=await p.screenshot(); last=key; }
   fs.writeFileSync(`img/${name}/f${String(f).padStart(3,'0')}.png`,buf); }
 console.log(name,N); }
await b.close(); })();
