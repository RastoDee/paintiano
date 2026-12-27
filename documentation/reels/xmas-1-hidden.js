// Christmas picture 1 · "Christmas is hiding" — Gauguin, Christmas Night; ONE continuous take of the app (?img=15&c=einaudi,rachmaninov&p=harmony):
// the ground plays alone until 11.3 s, then the second composer's line comes in — that is where the camera reaches the nativity.
const G={type:'pic',rec:'g_er',w:1284,h:1125};
module.exports={ xf:.6, tail:2.4,
shots:[
 {...G,from:0,dur:23.16,p:'',pills:[{at:4.26,p:'the picture plays · inspired by <b>Einaudi</b>'},{at:11.25,p:'+ inspired by <b>Rachmaninov</b>'},{at:17.91,p:'<b>Christmas Night</b> · Paul Gauguin, 1902'}],
  cam:[{t:0,cx:.62,cy:.2,z:1.3,free:1},{t:4.2,cx:.66,cy:.24,z:1.22,free:1},{t:6.8,cx:.36,cy:.52,z:1.12},{t:11.2,cx:.33,cy:.5,z:1.22},{t:13.6,cx:.86,cy:.36,z:1.3},{t:17.9,cx:.88,cy:.32,z:1.5},{t:20.2,cx:.5,cy:.5,z:.493,dy:150},{t:23.16,cx:.5,cy:.5,z:.52,dy:150}],
  titles:[{at:.2,a:'Christmas is hiding',b:'in this painting.'},{at:4.26,a:'Snow. Two oxen.',b:'A village at dusk.'},{at:11.25,a:'Now look right.',b:'A nativity.'},{at:17.91,a:'No soundtrack.',b:'It plays itself.'}]},
 {type:'end',dur:2.7,e1:'Every picture',e2:'has a sound.',ask:'Which painting should play next? 👇'}]};
