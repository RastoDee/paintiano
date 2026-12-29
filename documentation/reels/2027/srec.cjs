// records the app: CDP screencast frames (1080x1920) + the app's own audio (Web Audio tap) → frames/ + audio.webm + times.json
const { chromium } = require('playwright');
const fs=require('fs');
const BASE='http://127.0.0.1:4173';
const [piece='furelise', artist='gold', v='0', secs='26', out='take'] = process.argv.slice(2);
(async()=>{
fs.rmSync(out,{recursive:true,force:true}); fs.mkdirSync(out+'/f',{recursive:true});
const b=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required','--disable-background-timer-throttling','--disable-renderer-backgrounding','--disable-backgrounding-occluded-windows']});
const ctx=await b.newContext({viewport:{width:240,height:426},deviceScaleFactor:1,isMobile:true,hasTouch:true,serviceWorkers:'block',locale:'en-US'});
await ctx.exposeBinding('__saveAudio',async(_s,b64,t0)=>{ fs.writeFileSync(out+'/audio.webm',Buffer.from(b64,'base64')); fs.writeFileSync(out+'/audio_t0.txt',String(t0)); });
await ctx.addInitScript(()=>{
  // the recorder only needs the SOUND: drawing is switched off so the app's clock is never late (in a headless browser the painting is slow and notes came up to 0.25 s late)
  try{ const P=CanvasRenderingContext2D.prototype; ['fill','stroke','fillRect','strokeRect','drawImage','fillText','strokeText','putImageData','clearRect'].forEach(k=>{ P[k]=function(){}; });
       const G=CanvasRenderingContext2D.prototype.getImageData; }catch(_){}

  try{ const s={paintiano_onboarded:'1',paintiano_swiped_side:'1',paintiano_swiped_up:'1',paintiano_tour_seen:'1',paintiano_tip_quiet:'1',paintiano_welcomed:'1',paintiano_skip_seen:'1',paintiano_clean_hint:'1',paintiano_lite_flip_seen:'1',paintiano_st_menu_seen:'1',paintiano_view_asked:'1'}; for(const k in s) if(localStorage.getItem(k)==null) localStorage.setItem(k,s[k]); }catch(_){}
  // tap the app's audio: whatever reaches the speakers also goes to a recorder
  const orig=AudioNode.prototype.connect; const taps=new WeakMap();
  window.__rec=null; window.__hide=true;
  const hideLoop=()=>{ try{ document.querySelectorAll('div,span').forEach(e=>{ if(e.children.length) return; const t=(e.textContent||'').trim(); if(/inspired by|Keep it|tap|song in/i.test(t) && !/Beethoven/.test(t)) e.style.visibility = window.__hide?'hidden':''; }); }catch(_){} requestAnimationFrame(hideLoop); };
  
  AudioNode.prototype.connect=function(dst,...a){
    const r=orig.call(this,dst,...a);
    try{ if(dst instanceof AudioDestinationNode){ const c=dst.context; let t=taps.get(c); if(!t){ t=c.createMediaStreamDestination(); taps.set(c,t);
          const mr=new MediaRecorder(t.stream,{mimeType:'audio/webm;codecs=opus',audioBitsPerSecond:192000}); const ch=[]; mr.ondataavailable=e=>ch.push(e.data);
          mr.onstop=async()=>{ const buf=new Uint8Array(await new Blob(ch).arrayBuffer()); let s=''; for(let i=0;i<buf.length;i+=32768) s+=String.fromCharCode.apply(null,buf.subarray(i,i+32768)); await window.__saveAudio(btoa(s), window.__recT0); };
          window.__recT0=Date.now(); mr.start(); window.__rec=mr; }
        orig.call(this,t); } }catch(e){ console.log('tap fail',e.message); }
    return r; };
});
const p=await ctx.newPage();
await p.route('**/*',r=>{const u=r.request().url(); if(!u.startsWith(BASE)) return r.abort(); if(/assets.play-/.test(u)) return r.fulfill({path:process.env.JS,contentType:'text/javascript'}); if(new URL(u).pathname.startsWith('/api/')) return r.fulfill({status:503,body:'{}'}); return r.continue();});
p.on('pageerror',e=>console.log('ERR',e.message));
p.on('console',m=>{ if(/tap fail/.test(m.text())) console.log(m.text()); });
const cdp=await ctx.newCDPSession(p);
const times=[]; let n=0;
cdp.on('Page.screencastFrame',async f=>{ const i=n++; fs.writeFileSync(`${out}/f/${String(i).padStart(5,'0')}.jpg`,Buffer.from(f.data,'base64')); times.push(f.metadata.timestamp); cdp.send('Page.screencastFrameAck',{sessionId:f.sessionId}).catch(()=>{}); });

const tNav=Date.now();
await p.goto(BASE+`/play.html?piece=${piece}&artist=${artist}&v=${v}`,{waitUntil:'load'});
const rev=Number(process.env.REVEAL||0);
if(rev){ await p.waitForTimeout(rev*1000); await p.evaluate(()=>{window.__hide=false;}); await p.waitForTimeout((Number(secs)-rev)*1000); } else await p.waitForTimeout(Number(secs)*1000);

await p.evaluate(()=>{ if(window.__rec) window.__rec.stop(); });
await p.waitForTimeout(1500);
fs.writeFileSync(out+'/times.json',JSON.stringify({tNav,times}));
console.log('frames',n,'audio',fs.existsSync(out+'/audio.webm'));
await b.close();
})();
