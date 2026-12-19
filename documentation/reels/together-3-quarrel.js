// Together 3 · Quarrel ("Hádka o obraz") — Toccata in D minor; the taps sit on its hits (4.78, 7.15, 9.15, 11.9, 14.17), the pause at 17.7 holds "Round 9", the chord at 19.85 brings the end card
module.exports={ audio:{file:'/tmp/reel/aud/toccata.wav',fout:1.4},
shots:[
 {type:'paint',dur:3.95,src:'b1',buildStart:1.9,zm:.1,p:'inspired by <b>Alma Thomas</b>',
  titles:[{at:.14,a:'Painting with a friend.',b:'It got personal.'},{at:2.15,a:'Mia picked',b:'Alma Thomas.'}]},
 {type:'paint',dur:2.45,tr:'send',src:'b1',card:'B2pre',cardIn:.2,zm:.14,fx:.4,fy:.3,p:'inspired by <b>Alma Thomas</b>',pills:[{at:.83,p:'inspired by <b>Alma Thomas × Picasso</b>'}],
  titles:[{at:.83,a:'Kenji added',b:'Picasso.'}],acts:[{t:.83,kind:'add',src:'b2',card:'B2',bdur:1.1}]},
 {type:'paint',dur:4.75,tr:'send',src:'b2',card:'B3a',cardIn:.15,zm:.2,fx:.5,fy:.28,p:'inspired by <b>Alma Thomas × Picasso</b>',pills:[{at:.75,p:'inspired by <b>Alma Thomas</b>'},{at:2.75,p:'inspired by <b>Alma Thomas × Bridget Riley</b>'}],
  titles:[{at:.75,a:'Mia took',b:'Picasso out.'},{at:2.75,a:'And put in',b:'Bridget Riley.'}],acts:[{t:.75,kind:'remove',who:'Picasso',src:'b1',card:'B3mid'},{t:2.75,kind:'add',src:'b3',card:'B3b',bdur:1.2}]},
 {type:'paint',dur:8.7,tr:'send',src:'b3',card:'B4pre',cardIn:.15,cardOut:6.35,zm:.22,fx:.72,fy:.36,p:'inspired by <b>Alma Thomas × Bridget Riley</b>',pills:[{at:.75,p:'inspired by <b>Thomas × Riley × Picasso</b>'},{at:3.02,p:'inspired by <b>Thomas × Riley × Picasso × Kusama</b>'}],
  titles:[{at:.75,a:'Kenji put',b:'him back.'},{at:3.02,a:'Plus',b:'Kusama.'},{at:6.55,a:'Round 9.',b:'Still not done.'}],acts:[{t:.75,kind:'add',src:'b3p',card:'B4mid',bdur:1.2},{t:3.02,kind:'add',src:'b4',card:'B4',bdur:1.3}]},
 {type:'end',dur:3.0,tr:'punch',e1:'Paint it',e2:'with a friend.',ask:'Who would you paint with? 👇'}]};
