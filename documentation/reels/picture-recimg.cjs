// recimg.cjs <name> <address> <secs> — the app playing a picture: its own audio (Web Audio tap) → pic/<name>/audio.webm,
// and the picture as the app shows it while it plays (the lit cells) → pic/<name>/f00000.jpg… + times.json (seconds from the audio's start)
const { chromium } = require('playwright'); const fs=require('fs');
const BASE='http://127.0.0.1:4173'; const [name,url,secs='24']=process.argv.slice(2); const out='pic/'+name;
(async()=>{ fs.rmSync(out,{recursive:true,force:true}); fs.mkdirSync(out,{recursive:true});
const b=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required']});
const ctx=await b.newContext({viewport:{width:430,height:932},deviceScaleFactor:Number(process.env.DSF||3),isMobile:true,hasTouch:true,locale:'en-US'});
await ctx.exposeBinding('__saveAudio',async(_s,b64,t0)=>{ fs.writeFileSync(out+'/audio.webm',Buffer.from(b64,'base64')); fs.writeFileSync(out+'/audio_t0.txt',String(t0)); });
await ctx.addInitScript(()=>{ try{ const s={paintiano_onboarded:'1',paintiano_swiped_side:'1',paintiano_swiped_up:'1',paintiano_tour_seen:'1',paintiano_tip_quiet:'1',paintiano_welcomed:'1',paintiano_skip_seen:'1',paintiano_clean_hint:'1',paintiano_lite_flip_seen:'1',paintiano_st_menu_seen:'1',paintiano_view_asked:'1',paintiano_step:'3',paintiano_lang:'EN'}; for(const k in s) if(localStorage.getItem(k)==null) localStorage.setItem(k,s[k]); }catch(_){}
  const orig=AudioNode.prototype.connect; const taps=new WeakMap(); window.__rec=null;
  AudioNode.prototype.connect=function(dst,...a){ const r=orig.call(this,dst,...a);
    try{ if(dst instanceof AudioDestinationNode){ const c=dst.context; let t=taps.get(c); if(!t){ t=c.createMediaStreamDestination(); taps.set(c,t);
      const mr=new MediaRecorder(t.stream,{mimeType:'audio/webm;codecs=opus',audioBitsPerSecond:192000}); const ch=[]; mr.ondataavailable=e=>ch.push(e.data);
      mr.onstop=async()=>{ const buf=new Uint8Array(await new Blob(ch).arrayBuffer()); let s=''; for(let i=0;i<buf.length;i+=32768) s+=String.fromCharCode.apply(null,buf.subarray(i,i+32768)); await window.__saveAudio(btoa(s), window.__recT0); };
      window.__recT0=Date.now(); mr.start(); window.__rec=mr; } orig.call(this,t); } }catch(e){}
    return r; }; });
const p=await ctx.newPage(); await p.route('**/*',r=>{const u=r.request().url(); if(!u.startsWith(BASE)) return r.abort(); if(new URL(u).pathname.startsWith('/api/')) return r.fulfill({status:503,body:'{}'}); return r.continue();});
p.on('pageerror',e=>console.log('ERR',e.message));
await p.goto(BASE+url,{waitUntil:'load'});
let rect=null; for(let k=0;k<40 && !rect;k++){ await p.waitForTimeout(150); rect=await p.evaluate(()=>{ let best=null; document.querySelectorAll('canvas,img').forEach(e=>{ const r=e.getBoundingClientRect(); if(r.width>300 && r.height>150 && r.top>60 && (!best || r.width*r.height>best.width*best.height)) best={x:r.left,y:r.top,width:r.width,height:r.height,tag:e.tagName}; }); return best; }); }
console.log(name,'rect',JSON.stringify(rect));
const times=[]; const tEnd=Date.now()+Number(secs)*1000; let n=0;
while(Date.now()<tEnd){ const t=Date.now(); const buf=await p.screenshot({type:'jpeg',quality:92,clip:{x:Math.round(rect.x),y:Math.round(rect.y),width:Math.round(rect.width),height:Math.round(rect.height)}}); fs.writeFileSync(`${out}/f${String(n).padStart(5,'0')}.jpg`,buf); times.push(t); n++; }
const t0=await p.evaluate(()=>window.__recT0||0); await p.evaluate(()=>{ if(window.__rec) window.__rec.stop(); }); await p.waitForTimeout(1500);
fs.writeFileSync(out+'/times.json',JSON.stringify({t0,times:times.map(t=>(t-t0)/1000)})); console.log(name,'frames',n,'fps',(n/Number(secs)).toFixed(1),'audio',fs.existsSync(out+'/audio.webm'),'first frame at',((times[0]-t0)/1000).toFixed(2)); await b.close(); })();
