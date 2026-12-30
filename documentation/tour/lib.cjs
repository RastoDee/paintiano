const {chromium}=require('playwright');const fs=require('fs');
module.exports.open=async({K=1,lang='SK',ls={},audio=false,dsf=1,w=390,h=844,lic=null,nodraw=false}={})=>{
 const b=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required']});
 const c=await b.newContext({viewport:{width:w,height:h},deviceScaleFactor:dsf,isMobile:true,hasTouch:true,locale:'sk-SK',serviceWorkers:'block'});
 await c.addInitScript(([K,ls,nodraw])=>{ for(const k in ls) if(localStorage.getItem(k)==null) localStorage.setItem(k,ls[k]);
  if(nodraw){const P=CanvasRenderingContext2D.prototype;['fill','stroke','fillRect','strokeRect','drawImage','fillText','strokeText','putImageData','clearRect'].forEach(k=>{P[k]=function(){}})}
  const D=Date; const T0=D.now();
  { const pn=performance.now.bind(performance);let k=1,r0=0,v0=0;const V=r=>v0+(r-r0)/k;const G=Object.getOwnPropertyDescriptor(BaseAudioContext.prototype,'currentTime').get;
   window.__slow=n=>{const r=pn();v0=V(r);r0=r;k=n;D0=D.now()};let D0=0;const dT0=D.now()-pn();const nw=()=>Math.round(dT0+V(pn()));
   if(K>1){ performance.now=()=>V(pn()); window.Date=new Proxy(D,{construct:(t,a)=>a.length?new t(...a):new t(nw()),get:(t,q)=>q==='now'?nw:t[q]});
    const st=window.setTimeout.bind(window),ct=window.clearTimeout.bind(window),ra=window.requestAnimationFrame.bind(window);window.setTimeout=(f,d,...a)=>st(f,(d||0)*k,...a);const iv={};let id=1e8;window.setInterval=(f,d,...a)=>{const i=++id;const g=()=>{iv[i]=st(()=>{g();f(...a)},Math.max(4,d||0)*k)};g();return i};window.clearInterval=i=>{if(iv[i]!==undefined){ct(iv[i]);delete iv[i]}else ct(i)};const oct=window.clearTimeout;window.clearTimeout=i=>{if(iv[i]!==undefined){ct(iv[i]);delete iv[i]}else ct(i)};
    window.requestAnimationFrame=f=>ra(t=>f(V(t)));
    const off=new WeakMap();Object.defineProperty(BaseAudioContext.prototype,'currentTime',{get(){const c=G.call(this);if(k===1)return c;let o=off.get(this);if(!o){o={c,v:V(pn())};off.set(this,o);o.base=c}return o.base+(V(pn())-o.v)/1000}})}
  }
  const oc=AudioNode.prototype.connect;AudioNode.prototype.connect=function(n,...a){if(n===this.context.destination&&this.context.createMediaStreamDestination){const x=this.context;if(!x.__r){const m=x.createMediaStreamDestination();x.__r=new MediaRecorder(m.stream,{audioBitsPerSecond:192000});x.__m=m;const ch=[];x.__r.ondataavailable=e=>ch.push(e.data);x.__r.onstart=()=>{(window.__recs=window.__recs||[]).push({r:x.__r,ch,t:D.now()})};x.__r.start(500)}oc.call(this,x.__m)}return oc.call(this,n,...a)};
 },[K,{paintiano_lang:lang,...ls},nodraw]);
 const p=await c.newPage();p.setDefaultTimeout(3000);p.on('pageerror',e=>console.log('ERR',e.message.slice(0,200)));
 const B='http://127.0.0.1:4180';
 await p.route('**/*',r=>{const u=r.request().url();if(u.startsWith('data:')||u.startsWith('blob:'))return r.continue();if(!u.startsWith(B))return r.abort();if(new URL(u).pathname.startsWith('/api/'))return r.fulfill({status:503,contentType:'application/json',body:'{}'});return r.continue()});
 await require('./fonts.cjs')(p);
 const cd=await c.newCDPSession(p);
 const T=(type,pts)=>cd.send('Input.dispatchTouchEvent',{type,touchPoints:pts});
 let kk=1;const w8=ms=>p.waitForTimeout(ms*kk);const slow=async()=>{if(K>1){kk=K;await p.evaluate(K=>window.__slow(K),K);await cd.send('Animation.enable');await cd.send('Animation.setPlaybackRate',{playbackRate:1/K})}};
 const swipe=async(x0,y0,x1,y1,n=12)=>{await T('touchStart',[{x:x0,y:y0}]);for(let i=1;i<=n;i++){await T('touchMove',[{x:x0+(x1-x0)*i/n,y:y0+(y1-y0)*i/n}]);await w8(16)}await T('touchEnd',[])};
 const pinch=async(out=true,cx=195,cy=400)=>{const a=out?30:130,z=out?130:30;const P=d=>[{x:cx-d*.5,y:cy-d*.8,id:0},{x:cx+d*.5,y:cy+d*.8,id:1}];await T('touchStart',P(a));for(let i=1;i<=14;i++){await T('touchMove',P(a+(z-a)*i/14));await w8(18)}await T('touchEnd',[])};
 return {slow,b,c,p,cd,T,w8,swipe,pinch,B};
};
