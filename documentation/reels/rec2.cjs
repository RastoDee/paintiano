// records the app: CDP screencast frames (1080x1920) + the app's own audio (Web Audio tap) → frames/ + audio.webm + times.json
const { chromium } = require('playwright');
const fs=require('fs');
const BASE='http://127.0.0.1:4173';
const [piece='furelise', artist='gold', v='0', secs='26', out='take'] = process.argv.slice(2);
const SC=Number(process.env.SC||3);
(async()=>{
fs.rmSync(out,{recursive:true,force:true}); fs.mkdirSync(out+'/f',{recursive:true});
const b=await chromium.launch({headless:false,env:{...process.env,DISPLAY:':99'},args:['--autoplay-policy=no-user-gesture-required','--kiosk','--force-device-scale-factor='+SC,'--window-position=0,0','--window-size=360,'+(640+Number(process.env.CH||87)),'--disable-infobars','--hide-scrollbars']});
const ctx=await b.newContext({viewport:{width:360,height:640},deviceScaleFactor:SC,isMobile:true,hasTouch:true,locale:'en-US'});
await ctx.exposeBinding('__saveAudio',async(_s,b64,t0)=>{ fs.writeFileSync(out+'/audio.webm',Buffer.from(b64,'base64')); fs.writeFileSync(out+'/audio_t0.txt',String(t0)); });
await ctx.addInitScript(()=>{
  try{ const s={paintiano_onboarded:'1',paintiano_swiped_side:'1',paintiano_swiped_up:'1',paintiano_tour_seen:'1',paintiano_tip_quiet:'1',paintiano_welcomed:'1',paintiano_skip_seen:'1',paintiano_clean_hint:'1',paintiano_lite_flip_seen:'1',paintiano_st_menu_seen:'1',paintiano_view_asked:'1'}; for(const k in s) if(localStorage.getItem(k)==null) localStorage.setItem(k,s[k]); }catch(_){}
  // tap the app's audio: whatever reaches the speakers also goes to a recorder
  const orig=AudioNode.prototype.connect; const taps=new WeakMap();
  try{ Element.prototype.requestFullscreen=function(){ return Promise.resolve(); }; Element.prototype.webkitRequestFullscreen=function(){}; }catch(_){}
  window.__rec=null; window.__hide=!!(window.name==='hide');
  const hideLoop=()=>{ try{ document.querySelectorAll('div,span').forEach(e=>{ if(e.children.length) return; const t=(e.textContent||'').trim(); if(/inspired by|Keep it|tap|song in/i.test(t) && !/Beethoven/.test(t)) e.style.visibility = window.__hide?'hidden':''; }); }catch(_){} requestAnimationFrame(hideLoop); };
  document.addEventListener('DOMContentLoaded',()=>requestAnimationFrame(hideLoop));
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
await p.route('**/*',r=>{const u=r.request().url(); if(!u.startsWith(BASE)) return r.abort(); if(new URL(u).pathname.startsWith('/api/')) return r.fulfill({status:503,body:'{}'}); return r.continue();});
p.on('pageerror',e=>console.log('ERR',e.message));
p.on('console',m=>{ if(/tap fail/.test(m.text())) console.log(m.text()); });
const {spawn}=require('child_process'); let ff;

ff=spawn('ffmpeg',['-loglevel','error','-y','-f','x11grab','-framerate','30','-video_size',(360*SC)+'x'+(640*SC),'-draw_mouse','0','-i',':99+0,'+Math.round(87*SC),'-c:v','libx264','-preset','ultrafast','-crf','12',out+'/screen.mkv']); const ffT0=Date.now();
const tNav=Date.now();
console.log('inner',JSON.stringify(await p.evaluate(()=>[innerWidth,innerHeight,outerHeight,devicePixelRatio]).catch(()=>0)));
await p.goto(BASE+(process.env.URL||`/play.html?piece=${piece}&artist=${artist}&v=${v}`),{waitUntil:'load'});
if(process.env.ACT){ const act=require(require('path').resolve(process.env.ACT)); const t0=Date.now(); await act(p); const left=Number(secs)*1000-(Date.now()-t0); if(left>0) await p.waitForTimeout(left); } else {
const rev=Number(process.env.REVEAL||0);
if(rev){ await p.waitForTimeout(rev*1000); await p.evaluate(()=>{window.__hide=false;}); await p.waitForTimeout((Number(secs)-rev)*1000); } else await p.waitForTimeout(Number(secs)*1000); }
ff.stdin.write('q'); await new Promise(r=>ff.on('close',r));
await p.evaluate(()=>{ if(window.__rec) window.__rec.stop(); });
await p.waitForTimeout(1500);
fs.writeFileSync(out+'/times.json',JSON.stringify({tNav,ffT0}));
console.log('done','audio',fs.existsSync(out+'/audio.webm'));
await b.close();
})();
