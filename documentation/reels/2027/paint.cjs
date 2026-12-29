// paint.cjs <key> <js> <url> <S> <every|full|mosaic>
const {chromium}=require('playwright'),fs=require('fs');const B='http://127.0.0.1:4173';const [key,js,url,S,md]=process.argv.slice(2);
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:360,height:640},isMobile:true,hasTouch:true,serviceWorkers:'block'});
await ctx.addInitScript(()=>{for(const k of ['postermaker','onboarded','swiped_side','swiped_up','tour_seen','welcomed'])localStorage.setItem('paintiano_'+k,'1')});
const p=await ctx.newPage();await p.route('**/*',r=>{const x=r.request().url();if(/assets.play-/.test(x))return r.fulfill({path:js+'.js',contentType:'text/javascript'});if(!x.startsWith(B)&&!x.startsWith('blob')&&!x.startsWith('data'))return r.abort();if(new URL(x).pathname.startsWith('/api/'))return r.fulfill({status:503,body:'{}'});return r.continue()});
await p.goto(B+'/play.html?piece=gymnopedie&'+url);await p.waitForTimeout(4500);
const ch=await p.evaluate(()=>window.__pfChords());const n=ch.length;fs.mkdirSync('bd/'+key,{recursive:true});fs.writeFileSync('bd/'+key+'/ch.json',JSON.stringify(ch.map(c=>c.t)));
if(md=='mosaic'){await p.evaluate(()=>window.__pfMosaic());await p.waitForTimeout(1500);const cols=await p.evaluate(n=>{const o=[];let prev=null;for(let i=1;i<=n;i++){const c=window.__pfFull(1,i),d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let A={},k=0;for(let j=0;j<d.length;j+=4){if(!prev||Math.abs(d[j]-prev[j])+Math.abs(d[j+1]-prev[j+1])+Math.abs(d[j+2]-prev[j+2])>30){const s=d[j]+','+d[j+1]+','+d[j+2];A[s]=(A[s]||0)+1}}prev=d;o.push(Object.entries(A).filter(e=>e[0].split(',').reduce((a,b)=>a+ +b,0)>90).sort((x,y)=>y[1]-x[1])[0]?.[0])}return o},n);fs.writeFileSync('bd/'+key+'/cols.json',JSON.stringify(cols));console.log(key,n,cols.join(' '))}
else{const g=async(l,f)=>{const d=await p.evaluate(([S,l])=>window.__pfFull(S,l).toDataURL('image/jpeg',.94),[+S,l]);fs.writeFileSync(f,Buffer.from(d.split(',')[1],'base64'))};
if(md=='every')for(let i=1;i<n;i++)await g(i,`bd/${key}/${i}.jpg`);await g(0,`bd/${key}/${n}.jpg`);console.log(key,n)}
await b.close()})();
