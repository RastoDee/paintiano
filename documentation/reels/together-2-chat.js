// Together 2 · Chat — In the Hall of the Mountain King; bars every 1.74 s from 0.17, every bubble, tap and cut sits on a beat
const T='In the Hall of the Mountain King — Grieg · inspired by ';
module.exports={ audio:{file:'/tmp/reel/aud/mountainking.wav',fout:1.6},
shots:[
 {type:'chat',dur:3.65,who:'Kenji',items:[{at:.17,me:1,text:'bored'},{at:1.05,me:1,text:'paint with me?'},{at:1.92,me:1,link:'x1',title:T+'Claude Monet · Paintiano',desc:'Mia · Round 2: add a painter or take one out, then send it back.'}]},
 {type:'paint',dur:5.23,tr:'expand',fromItem:2,src:'x1',card:'C2pre',cardIn:.45,zm:.2,fx:.5,fy:.4,p:'inspired by <b>Claude Monet</b>',pills:[{at:1.75,p:'inspired by <b>Monet × Kusama</b>'}],
  titles:[{at:.4,a:'Kenji opens it.'},{at:1.75,a:'Kenji adds',b:'Kusama.'}],acts:[{t:1.75,kind:'add',src:'x2',card:'C2',bdur:1.3}]},
 {type:'chat',dur:3.48,tr:'collapse',toItem:0,who:'Kenji',items:[{at:0,me:0,link:'x2',title:T+'Monet &amp; Kusama · Paintiano',desc:'Mia → Kenji · Round 3: add a painter or take one out, then send it back.'},{at:.87,me:0,text:'your turn'},{at:1.74,me:1,text:'WAIT'},{at:2.17,me:1,text:'this is so good'}]},
 {type:'paint',dur:3.48,tr:'expand',fromItem:0,src:'x2',card:'C3pre',cardIn:.3,zm:.2,fx:.7,fy:.3,p:'inspired by <b>Monet × Kusama</b>',pills:[{at:.86,p:'inspired by <b>Monet × Kusama × Kandinsky</b>'}],
  titles:[{at:.4,a:'Round 3.',b:'I add Kandinsky.'}],acts:[{t:.86,kind:'add',src:'x3',card:'C3',bdur:1.2}]},
 {type:'paint',dur:3.47,tr:'send',src:'x3',card:'C4pre',cardIn:.3,zm:.22,fx:.4,fy:.3,p:'inspired by <b>Monet × Kusama × Kandinsky</b>',pills:[{at:.86,p:'inspired by <b>Monet × Kusama × Kandinsky × Lichtenstein</b>'}],
  titles:[{at:.45,a:'Round 4.',b:'Lichtenstein joins.'}],acts:[{t:.86,kind:'add',src:'x4',card:'C4',bdur:1.2}]},
 {type:'end',dur:3.0,tr:'fade',e1:'One link.',e2:'No account.',ask:'Send it to your person 👇'}]};
