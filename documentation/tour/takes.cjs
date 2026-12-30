// node takes.cjs <take> v|a [K]   — v: slowed frames, a: sound at real speed with drawing off. Same schedule in both.
const {open}=require('./lib.cjs');const {PRO}=require('./base.cjs');const fs=require('fs');
const [,,take,mode,k]=process.argv,K=mode==='v'?+(k||4):1,LANG=process.env.L||'SK';const dir=`t/${take}-${LANG}`;fs.mkdirSync(dir,{recursive:true});
const X={EN:{studio:'Studio',home:'Home'},SK:{studio:'Štúdio',home:'Domov'},DE:{studio:'Studio',home:'Start'},FR:{studio:'Studio',home:'Accueil'},ES:{studio:'Estudio',home:'Inicio'},PT:{studio:'Estúdio',home:'Início'},zh:{studio:'工作室',home:'首页'},zhTW:{studio:'工作室',home:'首頁'},ja:{studio:'スタジオ',home:'ホーム'}}[LANG];
(async()=>{const o=await open({K,ls:PRO,lang:LANG,dsf:mode==='v'?2:1,nodraw:mode==='a'});const {p,cd,T,B,w8}=o;
const PD=process.env.PD||'Hokusai';let t0=0;const F=[],ev=[];const now=()=>(Date.now()-t0)/1000/K;
const at=async t=>{const d=t0+t*1000*K-Date.now();if(d>0)await p.waitForTimeout(d);else if(d<-150*K)console.log(take,mode,'late',t,(-d/1000/K).toFixed(2))};
const tap=async(x,y,n=1)=>{for(let i=0;i<n;i++){ev.push({t:now(),k:'down',x,y});await T('touchStart',[{x,y}]);await w8(70);await T('touchEnd',[]);ev.push({t:now(),k:'up',x,y});if(i<n-1)await w8(90)}};
const box=async l=>{const b=await l.boundingBox();return [b.x+b.width/2,b.y+Math.min(b.height/2,28)]};
const tapL=async(l,n)=>tap(...await box(l),n);
const swipe=async(x0,y0,x1,y1,ms=260)=>{const n=12;ev.push({t:now(),k:'down',x:x0,y:y0});await T('touchStart',[{x:x0,y:y0}]);for(let i=1;i<=n;i++){const e=i/n,x=x0+(x1-x0)*e,y=y0+(y1-y0)*e;await T('touchMove',[{x,y}]);ev.push({t:now(),k:'move',x,y});await w8(ms/n)}await T('touchEnd',[]);ev.push({t:now(),k:'up',x:x1,y:y1})};
const pinch=async(a,z,ms=420)=>{const n=14,P=d=>[{x:195-d*.5,y:400+d*.8,id:0},{x:195+d*.5,y:400-d*.8,id:1}];const E=(k,d)=>P(d).forEach((q,i)=>ev.push({t:now(),k,x:q.x,y:q.y,f:i}));await T('touchStart',P(a));E('down',a);for(let i=1;i<=n;i++){const d=a+(z-a)*i/n;await T('touchMove',P(d));E('move',d);await w8(ms/n)}await T('touchEnd',[]);E('up',z)};
const seek=async f=>{const x1=30+330*f;await T('touchStart',[{x:30,y:832}]);for(let i=1;i<=10;i++){await T('touchMove',[{x:30+(x1-30)*i/10,y:832}]);await w8(25)}await T('touchEnd',[]);await w8(500)};
const title=()=>p.locator('.pf-st-tt').first(),tab=n=>p.locator('.pf-chg-tab').nth(n),row=n=>p.locator('.pf-chg-row').nth(n),cov=n=>p.locator('.pf-pk-cov').nth(n);
const art=n=>n==='Mozaika'?p.locator('.pf-artist').first():p.locator('.pf-artist',{hasText:n}).first();
// setup helpers (before the camera)
const Q=async l=>{const [x,y]=await box(l);await T('touchStart',[{x,y}]);await w8(60);await T('touchEnd',[])};
const toStudio=async()=>{await p.touchscreen.tap(195,300);await w8(1400);await Q(p.getByText(X.studio,{exact:true}).last());await w8(1300)};
const song=async n=>{await Q(title());await w8(900);await Q(tab(0));await w8(700);await Q(row(0));await w8(1000);await Q(cov(n));await w8(1800)};
const solo=async n=>{await Q(title());await w8(900);await Q(tab(2));await w8(600);await Q(p.locator('.pf-tray-tg button').nth(1));await w8(700);await p.evaluate(n=>[...document.querySelectorAll('.pf-artist')].find(e=>n==='Mozaika'||e.textContent.includes(n)).scrollIntoView({inline:'center',block:'nearest'}),n);await w8(500);await Q(art(n));await w8(900);await swipe(195,455,195,800);await w8(700)};
const pic=async n=>{await Q(title());await w8(900);await Q(tab(1));await w8(700);await Q(row(0));await w8(1000);await Q(cov(n));await w8(1800)};
let rec=false,loop=null;const go=async()=>{await o.slow(); if(mode==='v'){rec=true;const c2=await o.c.newCDPSession(p);loop=(async()=>{while(rec){const q=Date.now();const r=await c2.send('Page.captureScreenshot',{format:'jpeg',quality:90,optimizeForSpeed:true,clip:{x:0,y:0,width:390,height:844,scale:2}});const f=`${dir}/f/${String(F.length).padStart(5,'0')}.jpg`;fs.writeFileSync(f,Buffer.from(r.data,'base64'));F.push([f,(q+Date.now())/2])}})();await p.waitForTimeout(400)} t0=Date.now();p0=await p.evaluate(()=>{window.__nl.length=0;return performance.now()})};let p0=0;
if(mode==='v'){fs.rmSync(dir+'/f',{recursive:true,force:true});fs.mkdirSync(dir+'/f');}
await p.goto(B+'/play.html',{waitUntil:'load'});await w8(3000);await p.evaluate(()=>[...document.querySelectorAll('button')].filter(b=>/^(Super|OK|Compris|Got it|Alles klar|Entendido|Percebi|知道了)$/.test(b.textContent.trim())).forEach(b=>b.click()));await w8(900);
const S={
A:async()=>{await w8(1500);await go();await at(2.2);await tap(195,470);await at(15);await swipe(195,600,195,250);await at(19.6);await swipe(310,430,80,430);await at(23);await swipe(310,430,80,430);await at(27);await tap(195,430,2);await at(31.5)},
B:async()=>{await toStudio();await seek(.78);await go();await at(1);await tapL(title());await at(2.4);await tapL(tab(0));await at(3.7);await tapL(row(0));await at(5.6);await tapL(cov(1));await at(10)},
M:async()=>{await toStudio();await song(1);await seek(.78);await w8(500);await go();await at(13)},
P:async()=>{await toStudio();await song(1);await seek(.6);await w8(500);await go();await at(6)},
C:async()=>{await toStudio();await song(1);await solo('Hokusai');await seek(.62);await w8(600);await go();await at(.9);await tapL(title());
 for(const [t,n] of [[2.9,process.env.P1||'Kandinsky'],[5.3,process.env.P2||'Vasarely']]){await at(t-.6);await p.evaluate(n=>{const e=[...document.querySelectorAll('.pf-artist')].find(e=>e.textContent.includes(n));e&&e.scrollIntoView({behavior:'smooth',inline:'center',block:'nearest'})},n);await at(t);await tapL(art(n))}
 await at(8.2);await tapL(p.locator('.pf-tab').nth(1));await at(10.2);await tapL(p.locator('.pf-tab').nth(3));await at(12.9);await tapL(p.locator('.pf-sx-d').nth(5));await at(15);await tapL(p.locator('.pf-sx-d').nth(3));await at(17.1);await tapL(p.locator('.pf-sx-d').nth(0));
 await at(18.9);await tapL(p.locator('.pf-tray-tg button').nth(0));await at(22.6);await tapL(p.locator('.pf-tray-tg button').nth(2));await at(24.5);await swipe(195,330,195,110);await at(27.4);await swipe(195,330,195,110);await at(31)},
D:async()=>{await toStudio();await song(1);await solo(PD);await seek(.66);await w8(400);ev.length=0;await go();await at(1.2);await pinch(40,+(process.env.PZ||95));await at(4);await tap(195,794);await at(5.4);await tap(164,624);await at(7.2);await tap(110,527);await at(9.4);await tap(110,527);await at(13)},
N:async()=>{await toStudio();await song(1);await solo('Delaunay');await seek(.8);await go();await at(.9);await tapL(title());await at(2);await tapL(tab(0));await at(3.2);await tapL(row(1));await at(5.2);await tapL(p.locator('.pf-md-d').nth(4));await at(13)},
R:async()=>{await toStudio();await solo('Miró');await Q(title());await w8(900);await Q(tab(0));await w8(700);await Q(row(1));await w8(1200);await Q(p.locator('.pf-md-d').nth(4));await w8(2500);await seek(.5);await w8(700);await go();await at(8)},
E:async()=>{await toStudio();await song(1);await solo('Klimt');await seek(.7);await go();await at(.7);await tapL(title());await at(1.8);await tapL(tab(1));await at(3);await tapL(row(0));await at(4.6);await tapL(cov(1));await at(14)},
F:async()=>{await toStudio();await solo(process.env.PF||'Mozaika');await Q(title());await w8(900);await Q(tab(0));await w8(700);await go();await at(.6);await tapL(row(2));await w8(700);await p.evaluate(()=>{const d=document.querySelector('.pf-piano-dock');d&&d.scrollTo({left:550,behavior:'smooth'})});
 const kx=n=>69+26*n;const M=[2,2,3,4,4,3,2,1,0,0,1,2,2,1,1];let t=2.2;for(const n of M){await at(t);await tap(kx(n),815);t+=.42}await at(9.5)},
G:async()=>{await toStudio();await song(1);await seek(.8);await w8(800);await go();await at(.8);await tapL(p.locator('.pf-st-act').last());await at(5.2);await tap(127,694);await at(10)},
H:async()=>{await toStudio();await song(1);await seek(.85);await w8(800);await go();await at(.8);await tapL(p.getByText(X.home,{exact:true}).last());await at(6)},
};
await S[take]();const dur=now();
if(mode==='v'){rec=false;await loop;const nl=await p.evaluate(()=>window.__nl);const notes=nl.map(q=>({...q,t:(q.t-p0)/1000}));fs.writeFileSync(dir+'/v.json',JSON.stringify({dur,ev,notes,F:F.map(([f,t])=>[f,(t-t0)/1000/K])}));console.log(take,'frames',F.length,'dur',dur.toFixed(1))}
else{const R=await p.evaluate(async()=>{const o=[];for(const q of window.__recs||[]){await new Promise(r=>{q.r.onstop=r;q.r.stop()});const u=new Uint8Array(await new Blob(q.ch).arrayBuffer());let s='';for(let i=0;i<u.length;i+=8192)s+=String.fromCharCode(...u.subarray(i,i+8192));o.push({t:q.t,b:btoa(s)})}return o});R.sort((a,b)=>b.b.length-a.b.length);if(R[0]){fs.writeFileSync(dir+'/a.webm',Buffer.from(R[0].b,'base64'));fs.writeFileSync(dir+'/a.json',JSON.stringify({skip:(t0-R[0].t)/1000,dur,ev}));console.log(take,'audio skip',(t0-R[0].t)/1000,'recs',R.length)}else console.log(take,'NO AUDIO')}
await o.b.close()})().catch(e=>{console.log(take,mode,String(e).slice(0,400));process.exit(1)});
