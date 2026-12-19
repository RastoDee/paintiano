// Christmas pair 2 (painter side of "What does Christmas sound like?") · v4: three carols, each a whole line of its tune, read from the score (seconds into the app's arrangement):
// Joy to the World first line 2.61–7.4 (starts ON its first note after a short silence) · Deck the Halls first line 3.2–9.4 · We Wish You the whole tune 0–10.4.
// Jingle Bells is OUT (his word: its ragtime is a very bad sample for a few seconds). `cut`: one carol is silent before the next begins.
const P=(t,c)=>'<b>'+t+'</b><br>inspired by <em>'+c+'</em>';
module.exports={ xf:.5, tail:2.2, gain:1, cut:1,
shots:[
 {type:'pic',rec:'p2c',arec:'a_joytotheworld',afrom:2.6,alead:.35,afi:.008,w:1080,h:1920,from:0,dur:5.2,cam:[{t:0,cx:.5,cy:.5,z:1.14},{t:5.2,cx:.5,cy:.5,z:1},{t:6,cx:.5,cy:.5,z:1}],
  titles:[{at:.2,a:'What does Christmas',b:'look like?'},{at:2.8,a:'Joy,',b:'in full colour.'}],p:P('Joy to the World','Mitchell × Kandinsky')},
 {type:'pic',rec:'p2b',arec:'a_deckthehalls',afrom:3.08,w:1080,h:1920,from:0,dur:6.3,cam:[{t:0,cx:.5,cy:.5,z:1},{t:6.3,cx:.6,cy:.45,z:1.14},{t:7.3,cx:.62,cy:.45,z:1.16}],
  titles:[{at:.5,a:'Holly',b:'in a storm.'}],p:P('Deck the Halls','Hokusai × Pollock')},
 {type:'pic',rec:'p2d',arec:'a_wewishyou',afrom:0,alead:.15,afi:.008,w:1080,h:1920,from:0,dur:10.6,cam:[{t:0,cx:.5,cy:.3,z:1.5},{t:5.3,cx:.5,cy:.55,z:1.25},{t:7.9,cx:.5,cy:.5,z:1},{t:10.6,cx:.5,cy:.5,z:1.04},{t:12,cx:.5,cy:.5,z:1.05}],
  titles:[{at:.5,a:'Wishes,',b:'cut and pasted.'}],p:P('We Wish You a Merry Christmas','Picasso × Lichtenstein × Delaunay')},
 {type:'end',dur:2.8,e1:'Three carols.',e2:'Three paintings.',ask:'Which one is your Christmas? 👇'}]};
