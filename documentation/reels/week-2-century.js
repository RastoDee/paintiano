// 17 Dec · "One melody. 100 years of painting." — the Flight of the Bumble-Bee from its first note, uncut; a new painter takes over where the score turns
// (2/4 at 144: a bar is 0.833 s): the opening run 0–5.0 s, then four bars each. Solo painters in the order of art history, the same notes for all.
const P=(y,n)=>'<b>'+y+'</b> · inspired by <em>'+n+'</em>'; const C=(z0,z1,d)=>[{t:0,cx:.5,cy:.5,z:z0},{t:d,cx:.5,cy:.5,z:z1},{t:d+1.5,cx:.5,cy:.5,z:z1}];
module.exports={ xf:.4, tail:1.8, gain:1,
shots:[
 {type:'pic',rec:'w_klimt',arec:'a_bumblebee',afrom:0,alead:.3,afi:.008,w:1080,h:1920,from:0,dur:5.3,cam:C(1.12,1,5.3),titles:[{at:.2,a:'One melody.',b:'100 years of painting.'}],pills:[{at:.6,p:P('1907','Klimt')}]},
 {type:'pic',rec:'w_kand',arec:'a_bumblebee',afrom:5.0,w:1080,h:1920,from:0,dur:3.333,cam:C(1,1.1,3.333),titles:[{at:.15,a:'1923',b:'Shapes take over.'}],p:P('1923','Kandinsky')},
 {type:'pic',rec:'w_poll',arec:'a_bumblebee',afrom:8.333,w:1080,h:1920,from:0,dur:3.334,cam:C(1.1,1,3.334),titles:[{at:.15,a:'1950',b:'The paint is thrown.'}],p:P('1950','Pollock')},
 {type:'pic',rec:'w_kus',arec:'a_bumblebee',afrom:11.667,w:1080,h:1920,from:0,dur:3.333,cam:C(1,1.1,3.333),titles:[{at:.15,a:'1965',b:'Dots without end.'}],p:P('1965','Kusama')},
 {type:'pic',rec:'w_har',arec:'a_bumblebee',afrom:15.0,w:1080,h:1920,from:0,dur:3.333,cam:C(1.1,1,3.333),titles:[{at:.15,a:'1982',b:'The street paints.'}],p:P('1982','Haring')},
 {type:'end',dur:2.5,e1:'Same notes.',e2:'A century apart.',ask:'Which year is yours? 👇'}]};
