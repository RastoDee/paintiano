// 19 Dec · "5 days to Christmas. No gift yet?" v2 — The Entertainer from its first note, uncut (v1 played the end of the Bumble-Bee: the same piece as the other reels of the week, and it sounded thin).
// 2/4 at 72: a bar is 1.667 s. The falling introduction 0–5.83, the tune from its pickup at 6.25, its first strain closes on the chord at 18.33: the end card comes on that chord and the sound fades before the pickup of the repeat (19.58).
module.exports={ xf:.45, tail:1.2, gain:1,
shots:[
 {type:'text',arec:'a_entertainer',afrom:0,alead:.3,afi:.008,dur:3.633,e1:'5 days to Christmas.',e2:'No gift yet?'},
 {type:'pic',rec:'v_fu',arec:'a_entertainer',afrom:3.333,w:1080,h:1920,from:0,dur:5.0,cam:[{t:0,cx:.6,cy:.3,z:1.5},{t:5.0,cx:.5,cy:.5,z:1.2},{t:5.4,cx:.5,cy:.5,z:1.2}],titles:[{at:.2,a:'Take their',b:'favourite song.'}],p:'the painting forms with the music'},
 {type:'pic',rec:'v_fu',arec:'a_entertainer',afrom:8.333,w:1080,h:1920,from:5.0,dur:6.25,cam:[{t:0,cx:.5,cy:.5,z:1.2},{t:6.25,cx:.5,cy:.5,z:1},{t:8,cx:.5,cy:.5,z:1}],titles:[{at:.2,a:'Let it',b:'paint itself.'}],p:'inspired by <b>Hokusai × Pollock</b>'},
 {type:'pic',rec:'room',arec:'a_entertainer',afrom:14.583,w:1536,h:1024,from:0,dur:3.75,cam:[{t:0,cx:.5,cy:.5,z:1},{t:3.75,cx:.5,cy:.42,z:1.1},{t:5.5,cx:.5,cy:.42,z:1.12}],titles:[{at:.2,a:'Print it.',b:'Hang it.'}],p:'A3 poster, straight from the app'},
 {type:'end',dur:2.6,e1:'A song they love,',e2:'on their wall.',ask:'Whose song would you print? 👇'}]};
