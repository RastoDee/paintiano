// Christmas pair 1 (painter side of "Christmas is hiding") · Silent Night paints itself. The sound starts where the TUNE starts (8.6 s into the app's arrangement, after its
// introduction); one title per line of the carol (4.29 s each): "Silent night" · "holy night" · "all is calm" · the whole painting on "all is bright".
module.exports={ xf:.6, tail:2.4, gain:1,
shots:[
 {type:'pic',rec:'p1',arec:'a_silentnight',afrom:8.45,w:1080,h:1920,from:0,dur:17.2,
  cam:[{t:0,cx:.55,cy:.5,z:2.3},{t:4.3,cx:.6,cy:.47,z:2.0},{t:6.4,cx:.74,cy:.2,z:1.9},{t:8.6,cx:.7,cy:.22,z:1.8},{t:10.7,cx:.45,cy:.8,z:1.9},{t:12.8,cx:.5,cy:.78,z:1.8},{t:14.9,cx:.5,cy:.5,z:1},{t:17.2,cx:.5,cy:.5,z:1.05},{t:18.2,cx:.5,cy:.5,z:1.06}],
  titles:[{at:.2,a:"You've heard",b:'Silent Night.'},{at:4.45,a:'Now watch',b:'every note.'},{at:8.72,a:'Gold rings.',b:'Red spirals.'},{at:13.0,a:'No brush.',b:'It paints itself.'}],
  pills:[{at:.5,p:'the carol paints · inspired by <b>Klimt</b>'},{at:8.72,p:'+ inspired by <b>Hokusai</b>'},{at:13.0,p:'<b>Silent Night</b> · inspired by <em>Klimt × Hokusai</em>'}]},
 {type:'end',dur:2.7,e1:'Every song',e2:'has a picture.',ask:'Which carol should paint next? 👇'}]};
