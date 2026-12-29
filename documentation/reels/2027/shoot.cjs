// shoot.cjs <key> <port> sheet t1,t2,…  |  shoot.cjs <key> <port> video a b out.mp4   (frames a..b)
const {chromium}=require('playwright'),http=require('http'),fs=require('fs'),{spawn}=require('child_process');
const [k,port,mode,...A]=process.argv.slice(2);const T={html:'text/html',js:'text/javascript',json:'application/json',jpg:'image/jpeg',png:'image/png',woff2:'font/woff2'};
http.createServer((q,r)=>{const f=__dirname+decodeURIComponent(q.url.split('?')[0]);if(!fs.existsSync(f)){r.writeHead(404);return r.end()}r.writeHead(200,{'content-type':T[f.split('.').pop()]||'application/octet-stream'});fs.createReadStream(f).pipe(r)}).listen(+port,async()=>{
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});const p=await b.newPage({viewport:{width:1080,height:1920}});p.on('console',m=>/error/.test(m.type())&&console.log(m.text()));p.on('pageerror',e=>console.log('ERR',e.message));
await p.goto(`http://127.0.0.1:${port}/reel.html?k=${k}`);await p.waitForFunction(()=>window.ready,null,{timeout:90000});const D=await p.evaluate(()=>DUR);
const S=async t=>Buffer.from((await p.evaluate(t=>shot(t),t)).split(',')[1],'base64');
if(mode=='sheet'){fs.mkdirSync('sh/'+k,{recursive:true});let i=0;for(const t of A[0].split(','))fs.writeFileSync(`sh/${k}/${String(i++).padStart(2,'0')}.jpg`,await S(+t))}
else{const a=+A[0],e=Math.min(+A[1],Math.round(D*30));const f=spawn('ffmpeg',['-y','-v','error','-f','image2pipe','-c:v','mjpeg','-framerate','30','-i','-','-c:v','libx264','-preset','medium','-crf','17','-pix_fmt','yuv420p','-threads','2',A[2]],{stdio:['pipe','inherit','inherit']});
for(let i=a;i<e;i++){if(!f.stdin.write(await S(i/30)))await new Promise(r=>f.stdin.once('drain',r))}f.stdin.end();await new Promise(r=>f.on('close',r));console.log(k,a,e,'ok')}
await b.close();process.exit()});
