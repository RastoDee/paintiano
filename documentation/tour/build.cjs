// node build.cjs LANG plan|frames w n|audio|stills t1,t2
const {chromium}=require('playwright');const fs=require('fs'),cp=require('child_process');const [,,L,cmd,A,N]=process.argv;
const TX=JSON.parse(fs.readFileSync('texts.json'))[L];const P2={s:2.2,cx:195,cy:500};
const lo=(s,cx,cy)=>({s,cx,cy});const BOT=lo(2.34,195,844-1554/2/2.34);
const clips=[
 {take:'A',in:.7,out:14.2,x:'a'},
 {take:'A',in:14.2,out:18.8,x:'up',cont:1},
 {take:'A',in:18.8,out:26.2,x:'left',cont:1},
 {take:'A',in:26.2,out:30.6,x:'heart',cont:1},
 {take:'B',in:.35,out:6.1,x:'song',cam:[{t:1.2,d:.7,...BOT}]},
 {take:'P',in:.6,out:5.2,x:'song',same:1},
 {take:'C',in:.4,out:7.5,x:'pai'},
 {take:'C',in:7.5,out:12.1,x:'pal',cont:1,cam:[{t:7.5,d:.8,...lo(1.95,195,844-1554/2/1.95)}]},
 {take:'C',in:12.1,out:18.2,x:'ins',cont:1,cam:[{t:0,d:.1,...lo(1.95,195,844-1554/2/1.95)},{t:17.5,d:.8}]},
 {take:'C',in:18.2,out:21.9,x:'sig',cont:1},
 {take:'C',in:21.9,out:30.4,x:'fu',cont:1},
 {take:'D',in:.4,out:12,x:'full'},
 {take:'N',in:.4,out:5.75,x:'mood',cam:[{t:1.3,d:.7,...BOT},{t:3.3,d:.5}]},
 {take:'R',in:.05,out:5.05,x:'mood',same:1},
 {take:'E',in:.5,out:5.1,x:'pic',cam:[{t:1.0,d:.6,...BOT},{t:4.7,d:.6}]},
 {take:'E',in:6.0,out:12.2,x:'pic',same:1,cam:[{t:6.6,d:1.6,...lo(2.55,195,422)}]},
 {take:'F',in:.3,out:8.9,x:'play'},
 {take:'G',in:.5,out:4.9,x:'share',cam:[{t:1.3,d:.9,...BOT}]},
 {take:'G',in:4.9,out:8.9,x:'tog',cont:1,cam:[{t:0,d:.1,...BOT}]},
 {take:'H',in:.4,out:5,x:'home'},
];
let T=0;for(const c of clips){c.start=T;T+=c.out-c.in;c.end=T;[c.l,c.s]=TX[c.x]}
{let ch=-1,px=null;for(const c of clips){if(c.x!==px)ch++;px=c.x;c.ch=ch}for(const c of clips){const q=clips.filter(o=>o.ch===c.ch);c.cs=q[0].start;c.ce=q[q.length-1].end}}
// a chapter split over two takes = one bar, one caption
const C=clips;C.push({end_card:1,start:T,end:T+3.6,from:3,ft:2.6,l:TX.end[0],s:TX.end[1]});T+=3.6;
const takes={};for(const c of clips)if(c.take&&!takes[c.take]){const v=JSON.parse(fs.readFileSync(`t/${c.take}-${L}/v.json`));const fing=[],cur={};for(const e of v.ev.filter(e=>e.t<1e4)){const k=e.f||0;if(e.k==='down')cur[k]={t0:e.t,p:[[e.t,e.x,e.y]]};else if(cur[k]){cur[k].p.push([e.t,e.x,e.y]);if(e.k==='up'){cur[k].t1=e.t;fing.push(cur[k]);delete cur[k]}}}takes[c.take]={F:v.F.map(([f,t])=>[f,t]),fing}}
if(cmd==='plan'){console.log(T.toFixed(1));C.forEach(c=>console.log(c.start.toFixed(1),c.take,c.l,'|',c.s));process.exit()}
if(cmd==='json'){console.log(JSON.stringify({C,T}));process.exit()}
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1080,height:1920}});await p.route('http://x/**',r=>{const u=new URL(r.request().url()).pathname;r.fulfill({path:u==='/'?'comp.html':'.'+u,contentType:u==='/'?'text/html':'image/jpeg'})});await require('./fonts.cjs')(p);p.on('pageerror',e=>console.log('ERR',e.message));await p.goto('http://x/');await p.evaluate(q=>init(q),{clips:C,takes,lang:L,nobars:1});
if(cmd==='stills'){let i=0;for(const t of A.split(',')){fs.writeFileSync(`${process.env.ST||'st'}/${String(i++).padStart(2,'0')}.jpg`,Buffer.from(await p.evaluate(t=>shot(t),+t),'base64'))}}
else{const w=+A,n=+N,tot=Math.round(T*30);const a=Math.floor(tot*w/n),z=Math.floor(tot*(w+1)/n);const ff=cp.spawn('ffmpeg',['-v','error','-y','-f','image2pipe','-framerate','30','-c:v','mjpeg','-i','-','-c:v','libx264','-preset','veryfast','-crf','17','-pix_fmt','yuv420p',`seg-${L}-${w}.mp4`],{stdio:['pipe','inherit','inherit']});for(let i=a;i<z;i++){const d=Buffer.from(await p.evaluate(t=>shot(t),i/30),'base64');if(!ff.stdin.write(d))await new Promise(r=>ff.stdin.once('drain',r))}ff.stdin.end();await new Promise(r=>ff.on('close',r));console.log('seg',w,'ok')}
await b.close()})();
