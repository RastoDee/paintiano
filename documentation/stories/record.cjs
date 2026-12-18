// Records the tour film "What Paintiano can do" in each language → public/stories/tour-<lang>.mp4 (silent, 780×1688).
// Run: node serve.cjs &  then  node record.cjs [EN,SK,…]. Needs Playwright + Chromium, ffmpeg, python3, network for Google Fonts.
// Then make the posters: ffmpeg -i tour-<lang>.mp4 -frames:v 1 -vf scale=390:-1 tour-<lang>.webp
const {chromium}=require('playwright');const fs=require('fs');const {execSync}=require('child_process');
const path=require('path'),os=require('os');const D=JSON.parse(fs.readFileSync(path.join(__dirname,'texts.json'),'utf8'));const W=path.join(os.tmpdir(),'pf-stories');
(async()=>{const b=await chromium.launch();
for(const L of (process.argv[2]||'EN,SK,DE,FR,ES,PT,zh,zhTW,ja').split(',')){ const T=D[L]; const dir=`${W}/${L}`; execSync(`rm -rf ${dir}; mkdir -p ${dir}/fr`);
const ctx=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2});const p=await ctx.newPage();
await p.goto('http://localhost:4300/m/stories.html',{waitUntil:'networkidle'});
await p.evaluate(([T,L])=>{ const cjk={zh:'Noto Sans SC',zhTW:'Noto Sans TC',ja:'Noto Sans JP'}[L];
  if(cjk){ const l=document.createElement('link'); l.rel='stylesheet'; l.href='https://fonts.googleapis.com/css2?family='+cjk.replace(/ /g,'+')+':wght@400;500;700;800&display=swap'; document.head.appendChild(l);
    const st=document.createElement('style'); st.textContent=`body,h2,p.s,.hd span,.ask,.fu{font-family:Outfit,'${cjk}',sans-serif!important} h2 em,.tx em{font-family:'Cormorant Garamond','${cjk}',serif!important}`; document.head.appendChild(st); }
  document.documentElement.lang=L;
  document.querySelector('.hd span').textContent=T.title;
  const S=[...document.querySelectorAll('.st')];
  S.forEach((s,k)=>{ const h=s.querySelector('h2'), ps=s.querySelector('p.s');
    if(k<9){ h.innerHTML=''; h.append(T.h[k][0]); const em=document.createElement('em'); em.textContent=T.h[k][1]; h.append(em); if(ps) ps.textContent=T.s[k]; }
    else { s.querySelector('.tag').textContent=T.ck; h.innerHTML=''; const em=document.createElement('em'); em.style.fontSize='30px'; em.textContent=T.q; h.append(em); ps.textContent=T.cp; } });
  document.querySelector('.ask small').textContent=T.askQ; window.__ASK=T.ask; },[T,L]);
await p.evaluate(()=>document.fonts.ready); await p.waitForTimeout(1500);
const cdp=await ctx.newCDPSession(p);let k=0,fr=[];cdp.on('Page.screencastFrame',async f=>{const n=String(k++).padStart(5,'0');fs.writeFileSync(`${dir}/fr/${n}.jpg`,Buffer.from(f.data,'base64'));fr.push([n,f.metadata.timestamp]);cdp.send('Page.screencastFrameAck',{sessionId:f.sessionId}).catch(()=>{});});
await cdp.send('Page.startScreencast',{format:'jpeg',quality:90,maxWidth:780,maxHeight:1688});
const n=await p.evaluate(()=>document.querySelectorAll('.st').length);
for(let i=0;i<n;i++){await p.evaluate(i=>go(i),i);await p.waitForTimeout(i===n-1?5000:4600);}
await cdp.send('Page.stopScreencast');fs.writeFileSync(`${dir}/fr.json`,JSON.stringify(fr));await ctx.close();
execSync(`python3 ${path.join(__dirname,'frames.py')} ${dir} && cd ${dir} && ffmpeg -v error -y -f concat -safe 0 -i list.txt -vf "fps=30,scale=780:1688:force_original_aspect_ratio=decrease,pad=780:1688:(ow-iw)/2:(oh-ih)/2,format=yuv420p" -an -c:v libx264 -profile:v main -crf 27 -preset slow -movflags +faststart tour-${L}.mp4`);
fs.copyFileSync(`${dir}/tour-${L}.mp4`, path.join(__dirname,'..','..','public','stories',`tour-${L}.mp4`)); console.log(L, fs.statSync(`${dir}/tour-${L}.mp4`).size); }
await b.close();})();
