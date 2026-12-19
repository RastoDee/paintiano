// 19 Dec · "5 days to Christmas. No gift yet?" — a song becomes a painting and the painting a poster on the wall. The END of the Flight of the Bumble-Bee, uncut,
// from where its theme returns high (61.67 s) to the last note (83.33 s): the wall comes with the closing run, the end card on the last note.
module.exports={ xf:.45, tail:2.4, gain:1,
shots:[
 {type:'text',arec:'a_bumblebee',afrom:61.667,alead:.3,afi:.008,dur:3.633,e1:'5 days to Christmas.',e2:'No gift yet?'},
 {type:'pic',rec:'w_fu',arec:'a_bumblebee',afrom:65.0,w:1080,h:1920,from:0,dur:6.667,cam:[{t:0,cx:.3,cy:.8,z:1.5},{t:6.667,cx:.5,cy:.5,z:1.2},{t:7,cx:.5,cy:.5,z:1.2}],titles:[{at:.2,a:'Take their',b:'favourite song.'}],p:'the painting forms with the music'},
 {type:'pic',rec:'w_fu',arec:'a_bumblebee',afrom:71.667,w:1080,h:1920,from:6.667,dur:6.666,cam:[{t:0,cx:.5,cy:.5,z:1.2},{t:6.666,cx:.5,cy:.5,z:1},{t:8,cx:.5,cy:.5,z:1}],titles:[{at:.2,a:'Let it',b:'paint itself.'}],p:'inspired by <b>Hokusai × Pollock</b>'},
 {type:'pic',rec:'room',arec:'a_bumblebee',afrom:78.333,w:1536,h:1024,from:0,dur:5.0,cam:[{t:0,cx:.5,cy:.5,z:1},{t:5,cx:.5,cy:.42,z:1.12},{t:6.5,cx:.5,cy:.42,z:1.14}],titles:[{at:.2,a:'Print it.',b:'Hang it.'}],p:'A3 poster, straight from the app'},
 {type:'end',dur:2.6,e1:'A song they love,',e2:'on their wall.',ask:'Whose song would you print? 👇'}]};
