// Christmas pair 3 (painter side of "Duet") · O Christmas Tree in ONE take: first line one painter, its repeat the other, the rest both together
module.exports={ xf:.6, tail:2.4, gain:1,
shots:[
 {type:'pic',rec:'p3a',arec:'a_otannenbaum',afrom:0,w:1080,h:1920,from:0,dur:5.85,cam:[{t:0,cx:.5,cy:.45,z:1.15},{t:5.85,cx:.5,cy:.45,z:1},{t:7,cx:.5,cy:.45,z:1}],
  titles:[{at:.2,a:'One carol.',b:'Two painters.'},{at:2.9,a:'The first one',b:'hangs the lights.'}],pills:[{at:2.9,p:'inspired by <b>Kandinsky</b>'}]},
 {type:'pic',rec:'p3b',arec:'a_otannenbaum',afrom:5.85,w:1080,h:1920,from:0,dur:5.75,cam:[{t:0,cx:.5,cy:.5,z:1},{t:5.75,cx:.5,cy:.5,z:1.14},{t:7,cx:.5,cy:.5,z:1.16}],
  titles:[{at:.5,a:'The second one',b:'spins the colours.'}],p:'inspired by <b>Delaunay</b>'},
 {type:'pic',rec:'p3c',arec:'a_otannenbaum',afrom:11.6,w:1080,h:1920,from:0,dur:11.75,cam:[{t:0,cx:.5,cy:.4,z:1.3},{t:5.6,cx:.5,cy:.55,z:1.15},{t:11.75,cx:.5,cy:.5,z:1},{t:13,cx:.5,cy:.5,z:1}],
  titles:[{at:.5,a:'Together:',b:'O Christmas Tree.'}],p:'inspired by <b>Kandinsky × Delaunay</b>',pills:[{at:5.8,p:'<b>O Christmas Tree</b> · inspired by <em>Kandinsky × Delaunay</em>'}]},
 {type:'end',dur:2.7,e1:'Any song.',e2:'Any two painters.',ask:'Who should paint your song? 👇'}]};
