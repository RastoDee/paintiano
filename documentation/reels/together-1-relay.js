// Together 1 · Relay ("Štafeta") — Liebestraum; every cut and tap sits on a bar of the music (bars every 2.32 s from 0.15)
const P4='inspired by <b>Delaunay × Miró × Mitchell × Klimt</b>';
module.exports={ audio:{file:'/tmp/reel/aud/liebestraum.wav',fout:1.6},
shots:[
 {type:'paint',dur:4.55,src:'a1',buildStart:2.2,zm:.1,p:'inspired by <b>Robert Delaunay</b>',
  titles:[{at:.15,a:'This painting',b:'crossed the world.'},{at:2.47,a:'Tokyo <small>23:04</small>',b:'Mia picks Delaunay.'}]},
 {type:'paint',dur:4.64,tr:'send',src:'a1',card:'A2pre',zm:.2,fx:.5,fy:.35,p:'inspired by <b>Robert Delaunay</b>',pills:[{at:1.4,p:'inspired by <b>Delaunay × Miró</b>'}],
  titles:[{at:.5,a:'Lisbon <small>14:09</small>',b:'Kenji adds Miró.'}],acts:[{t:1.4,kind:'add',src:'a2',card:'A2',bdur:1.3}]},
 {type:'paint',dur:4.64,tr:'send',src:'a2',card:'A3pre',zm:.2,fx:.6,fy:.3,p:'inspired by <b>Delaunay × Miró</b>',pills:[{at:1.4,p:'inspired by <b>Delaunay × Miró × Joan Mitchell</b>'}],
  titles:[{at:.5,a:'New York <small>09:15</small>',b:'Lola adds Mitchell.'}],acts:[{t:1.4,kind:'add',src:'a3',card:'A3',bdur:1.3}]},
 {type:'paint',dur:6.96,tr:'send',src:'a3',card:'A4pre',cardOut:4.5,zm:.16,fx:.6,fy:.36,p:'inspired by <b>Delaunay × Miró × Joan Mitchell</b>',pills:[{at:1.4,p:P4}],
  titles:[{at:.5,a:'Cape Town <small>16:22</small>',b:'Sam adds Klimt.'},{at:4.64,a:'4 cities. 18 minutes.',b:'One painting.'}],acts:[{t:1.4,kind:'add',src:'a4',card:'A4',bdur:1.3}]},
 {type:'end',dur:3.0,tr:'fade',e1:'Send a painting.',e2:'Get it back new.',ask:'Who gets your link? 👇'}]};
