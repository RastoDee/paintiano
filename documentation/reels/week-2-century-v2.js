// 17 Dec · "One melody. 100 years of painting." v2 — Für Elise from its first note, uncut (v1 played the Bumble-Bee like the other two reels of the week: not allowed).
// A new painter takes over where a line of the tune starts: theme 0, its answer 5.0, middle part 10.625, the E bridge 15.833, the theme again 18.75; the sound ends on the A minor bar (22.5–23.33).
const P=(y,n)=>'<b>'+y+'</b> · inspired by <em>'+n+'</em>'; const C=(z0,z1,d)=>[{t:0,cx:.5,cy:.5,z:z0},{t:d,cx:.5,cy:.5,z:z1},{t:d+1.5,cx:.5,cy:.5,z:z1}];
module.exports={ xf:.4, tail:.43, gain:1,
shots:[
 {type:'pic',rec:'v_klimt',arec:'a_furelise',afrom:0,alead:.3,afi:.008,w:1080,h:1920,from:0,dur:5.3,cam:C(1.12,1,5.3),titles:[{at:.2,a:'One melody.',b:'100 years of painting.'}],pills:[{at:.6,p:P('1907','Klimt')}]},
 {type:'pic',rec:'v_kand',arec:'a_furelise',afrom:5.0,w:1080,h:1920,from:0,dur:5.625,cam:C(1,1.1,5.625),titles:[{at:.15,a:'1923',b:'Shapes take over.'}],p:P('1923','Kandinsky')},
 {type:'pic',rec:'v_poll',arec:'a_furelise',afrom:10.625,w:1080,h:1920,from:0,dur:5.208,cam:C(1.1,1,5.208),titles:[{at:.15,a:'1950',b:'The paint is thrown.'}],p:P('1950','Pollock')},
 {type:'pic',rec:'v_kus',arec:'a_furelise',afrom:15.833,w:1080,h:1920,from:0,dur:2.917,cam:C(1,1.1,2.917),titles:[{at:.15,a:'1965',b:'Dots without end.'}],p:P('1965','Kusama')},
 {type:'pic',rec:'v_har',arec:'a_furelise',afrom:18.75,w:1080,h:1920,from:0,dur:4.15,cam:C(1.1,1,4.15),titles:[{at:.15,a:'1982',b:'The street paints.'}],p:P('1982','Haring')},
 {type:'end',dur:2.5,e1:'Same notes.',e2:'A century apart.',ask:'Which year is yours? 👇'}]};
