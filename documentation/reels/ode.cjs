const {pinch}=require('/tmp/reel/pinch.js');
const B=Number(process.env.BEAT||0.4)*1000;
// Ode to Joy: [step from C4 in white keys, beats]
const ph1=[[2,1],[2,1],[3,1],[4,1],[4,1],[3,1],[2,1],[1,1],[0,1],[0,1],[1,1],[2,1]];
const end1=[[2,1.5],[1,.5],[1,2]], end2=[[1,1.5],[0,.5],[0,2]];
const bridge=[[1,1],[1,1],[2,1],[0,1],[1,1],[2,.5],[3,.5],[2,1],[0,1],[1,1],[2,.5],[3,.5],[2,1],[1,1],[0,1],[1,1],[-3,2]];
const song=[...ph1,...end1,...ph1,...end2,...bridge,...ph1,...end2];
module.exports=async(p)=>{ await p.waitForTimeout(2200); await p.keyboard.press('Enter'); await p.waitForTimeout(900); await pinch(p); await p.waitForTimeout(500); await pinch(p); await p.waitForTimeout(1200);
 const c4=await p.evaluate(()=>{ const d=document.querySelector('.pf-piano-dock'); const e=[...d.querySelectorAll('div')].find(x=>x.children.length===0? false : (x.innerText||'').trim()==='C4' && x.getBoundingClientRect().height>60) || [...d.querySelectorAll('div')].find(x=>(x.innerText||'').trim()==='C4'); const r=e.getBoundingClientRect(); return {x:r.x+r.width/2, w:r.width, y:r.y}; });
 for(const k of [-14,-7,0,7,14]){ const x=c4.x+k*26.2; if(x>84 && x<250){ c4.x=x; break; } } console.log('C',JSON.stringify(c4));
 for(const [s,b] of song){ const x=c4.x+s*26.2, y=620; await p.mouse.move(x,y); await p.mouse.down(); await p.waitForTimeout(B*b*0.85); await p.mouse.up(); await p.waitForTimeout(B*b*0.15); }
 await p.waitForTimeout(2500);
};
