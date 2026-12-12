// Christmas picture 3 · "Duet" — Johansen, Merry Christmas (?img=13): the first composer alone (c=chopin), the second alone (c=tchaikovsky),
// then the app's own ✦ of both (c=chopin,tchaikovsky) from 11.6 s, where the second one's tune comes in over the first one's ground
const J={type:'pic',w:1284,h:1032}, FULL={cx:.5,cy:.5,z:.452,dy:150};
module.exports={ xf:.6, tail:2.4,
shots:[
 {...J,rec:'j_c',from:0,dur:6.07,cam:[{t:0,...FULL},{t:2.1,...FULL,z:.47},{t:6.07,cx:.3,cy:.56,z:1},{t:7,cx:.3,cy:.56,z:1.03}],
  titles:[{at:.2,a:'One painting.',b:'Two composers.'},{at:2.15,a:'The first one',b:'lays the ground.'}],p:'<b>Merry Christmas</b> · Viggo Johansen, 1891',pills:[{at:2.15,p:'inspired by <b>Chopin</b>'}]},
 {...J,rec:'j_t',from:0,dur:5.65,cam:[{t:0,cx:.56,cy:.36,z:1.2},{t:5.65,cx:.58,cy:.34,z:1.42},{t:6.6,cx:.58,cy:.34,z:1.45}],
  titles:[{at:.5,a:'The second one',b:'brings the dance.'}],p:'inspired by <b>Tchaikovsky</b>'},
 {...J,rec:'j_ct',from:11.6,dur:8.0,cam:[{t:0,cx:.56,cy:.4,z:1.35},{t:3.4,cx:.5,cy:.5,z:1.05},{t:6,...FULL},{t:9,...FULL,z:.47}],
  titles:[{at:.5,a:'Together:',b:'Merry Christmas.'}],p:'inspired by <b>Chopin × Tchaikovsky</b>',pills:[{at:5.2,p:'<b>Merry Christmas</b> · Viggo Johansen, 1891'}]},
 {type:'end',dur:2.8,e1:'Any picture.',e2:'Any two composers.',ask:'Who should play your photo? 👇'}]};
