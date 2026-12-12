// Christmas pair 2 (painter side of "What does Christmas sound like?") · four carols, four paintings, each from its first bar
const P=(t,c)=>'<b>'+t+'</b><br>inspired by <em>'+c+'</em>';
module.exports={ xf:.6, tail:2.2, gain:1,
shots:[
 {type:'pic',rec:'p2a',arec:'a_jinglebells',afrom:0,w:1080,h:1920,from:0,dur:4.4,cam:[{t:0,cx:.5,cy:.5,z:1.12},{t:4.4,cx:.5,cy:.45,z:1},{t:5.4,cx:.5,cy:.45,z:1}],
  titles:[{at:.2,a:'What does Christmas',b:'look like?'},{at:2.3,a:'Bells',b:'that pop.'}],p:P('Jingle Bells','Haring × Lichtenstein × Kusama')},
 {type:'pic',rec:'p2b',arec:'a_deckthehalls',afrom:0,w:1080,h:1920,from:0,dur:5.0,cam:[{t:0,cx:.5,cy:.5,z:1},{t:5,cx:.6,cy:.45,z:1.14},{t:6,cx:.62,cy:.45,z:1.16}],
  titles:[{at:.5,a:'Holly',b:'in a storm.'}],p:P('Deck the Halls','Hokusai × Pollock')},
 {type:'pic',rec:'p2c',arec:'a_joytotheworld',afrom:0,w:1080,h:1920,from:0,dur:4.85,cam:[{t:0,cx:.5,cy:.5,z:1.14},{t:4.85,cx:.5,cy:.5,z:1},{t:6,cx:.5,cy:.5,z:1}],
  titles:[{at:.5,a:'Joy,',b:'in full colour.'}],p:P('Joy to the World','Mitchell × Kandinsky')},
 {type:'pic',rec:'p2d',arec:'a_wewishyou',afrom:0,w:1080,h:1920,from:0,dur:4.15,cam:[{t:0,cx:.5,cy:.5,z:1},{t:4.15,cx:.5,cy:.42,z:1.12},{t:5.2,cx:.5,cy:.42,z:1.14}],
  titles:[{at:.5,a:'Wishes,',b:'cut and pasted.'}],p:P('We Wish You a Merry Christmas','Picasso × Lichtenstein × Delaunay')},
 {type:'end',dur:2.8,e1:'Four carols.',e2:'Four paintings.',ask:'Which one is your Christmas? 👇'}]};
