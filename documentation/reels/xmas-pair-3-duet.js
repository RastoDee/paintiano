// Christmas pair 3 (painter side of "Duet") · O Christmas Tree in ONE take from where the tune starts (4.7 s into the app's arrangement). The painters change with the
// lines of the carol (6.67 s each): line 1 one painter, the same line sung again the other, then the middle and the last line both together.
module.exports={ xf:.6, tail:2.4, gain:1,
shots:[
 {type:'pic',rec:'p3a',arec:'a_otannenbaum',afrom:4.55,w:1080,h:1920,from:0,dur:6.7,cam:[{t:0,cx:.5,cy:.45,z:1.15},{t:6.7,cx:.5,cy:.45,z:1},{t:8,cx:.5,cy:.45,z:1}],
  titles:[{at:.2,a:'One carol.',b:'Two painters.'},{at:3.2,a:'The first one',b:'hangs the lights.'}],pills:[{at:3.2,p:'inspired by <b>Kandinsky</b>'}]},
 {type:'pic',rec:'p3b',arec:'a_otannenbaum',afrom:11.25,w:1080,h:1920,from:0,dur:6.65,cam:[{t:0,cx:.5,cy:.5,z:1},{t:6.65,cx:.5,cy:.5,z:1.14},{t:8,cx:.5,cy:.5,z:1.16}],
  titles:[{at:.5,a:'The second one',b:'spins the colours.'}],p:'inspired by <b>Delaunay</b>'},
 {type:'pic',rec:'p3c',arec:'a_otannenbaum',afrom:17.9,w:1080,h:1920,from:0,dur:13.5,cam:[{t:0,cx:.5,cy:.4,z:1.35},{t:6.7,cx:.5,cy:.6,z:1.2},{t:9.2,cx:.5,cy:.5,z:1},{t:13.5,cx:.5,cy:.5,z:1.05},{t:15,cx:.5,cy:.5,z:1.06}],
  titles:[{at:.5,a:'Together:',b:'O Christmas Tree.'}],p:'inspired by <b>Kandinsky × Delaunay</b>',pills:[{at:6.8,p:'<b>O Christmas Tree</b> · inspired by <em>Kandinsky × Delaunay</em>'}]},
 {type:'end',dur:2.7,e1:'Any song.',e2:'Any two painters.',ask:'Who should paint your song? 👇'}]};
