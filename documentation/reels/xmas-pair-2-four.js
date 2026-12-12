// Christmas pair 2 (painter side of "What does Christmas sound like?") · four carols, four paintings. Each carol plays ONE WHOLE LINE OF ITS TUNE, found in the score
// (seconds into the app's arrangement): Jingle Bells chorus 23.18–28.28 (v3: starts ON its first chord, the pedal still holds the chord before it until then; ends before the passing chord at 28.30) · Deck the Halls first line 3.2–9.4 · Joy to the World first line 2.6–7.4 ·
// We Wish You its last two lines 5.2–10.4 (they end on the home note). `cut`: one carol fades out before the next begins, they never sound together.
const P=(t,c)=>'<b>'+t+'</b><br>inspired by <em>'+c+'</em>';
module.exports={ xf:.5, tail:2.2, gain:1, cut:1,
shots:[
 {type:'pic',rec:'p2a',arec:'a_jinglebells',afrom:23.172,afi:.008,afo:.45,w:1080,h:1920,from:0,dur:5.1,cam:[{t:0,cx:.5,cy:.5,z:1.12},{t:5.1,cx:.5,cy:.45,z:1},{t:6.4,cx:.5,cy:.45,z:1}],
  titles:[{at:.2,a:'What does Christmas',b:'look like?'},{at:2.7,a:'Bells',b:'that pop.'}],p:P('Jingle Bells','Haring × Lichtenstein × Kusama')},
 {type:'pic',rec:'p2b',arec:'a_deckthehalls',afrom:3.08,w:1080,h:1920,from:0,dur:6.3,cam:[{t:0,cx:.5,cy:.5,z:1},{t:6.3,cx:.6,cy:.45,z:1.14},{t:7.3,cx:.62,cy:.45,z:1.16}],
  titles:[{at:.5,a:'Holly',b:'in a storm.'}],p:P('Deck the Halls','Hokusai × Pollock')},
 {type:'pic',rec:'p2c',arec:'a_joytotheworld',afrom:2.5,w:1080,h:1920,from:0,dur:4.9,cam:[{t:0,cx:.5,cy:.5,z:1.14},{t:4.9,cx:.5,cy:.5,z:1},{t:6,cx:.5,cy:.5,z:1}],
  titles:[{at:.5,a:'Joy,',b:'in full colour.'}],p:P('Joy to the World','Mitchell × Kandinsky')},
 {type:'pic',rec:'p2d',arec:'a_wewishyou',afrom:5.1,w:1080,h:1920,from:0,dur:5.3,cam:[{t:0,cx:.5,cy:.5,z:1},{t:5.3,cx:.5,cy:.42,z:1.12},{t:6.3,cx:.5,cy:.42,z:1.14}],
  titles:[{at:.5,a:'Wishes,',b:'cut and pasted.'}],p:P('We Wish You a Merry Christmas','Picasso × Lichtenstein × Delaunay')},
 {type:'end',dur:2.8,e1:'Four carols.',e2:'Four paintings.',ask:'Which one is your Christmas? 👇'}]};
