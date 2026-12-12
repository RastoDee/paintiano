// "A gift you can't wrap." — the post for the gift (Pro + AI for a year, 19.99 €). Gymnopédie No. 1, uncut from the bar at 6.0 s (two bars of the accompaniment),
// the tune enters at 12.0 with the finished painting, its first line closes on the long F sharp (22.0): the gift card comes at 18.0, the end card at 24.0, the sound fades before the next bar (27.0).
// Painting: /play.html?piece=gymnopedie&r=7&fs=A&artist=gold&v=1&with=kusama.0&p=harmony
module.exports={ xf:.5, tail:2.6, gain:1,
shots:[
 {type:'pic',rec:'g_form',arec:'a_gymnopedie',afrom:6.0,alead:.3,afi:.02,w:1080,h:1920,from:0,dur:6.3,cam:[{t:0,cx:.45,cy:.4,z:1.45},{t:6.3,cx:.5,cy:.5,z:1.2},{t:7,cx:.5,cy:.5,z:1.2}],titles:[{at:.3,a:'A gift',b:"you can't wrap."}],p:'the painting forms with the music'},
 {type:'pic',rec:'g_form',arec:'a_gymnopedie',afrom:12.0,w:1080,h:1920,from:6.3,dur:6.0,cam:[{t:0,cx:.5,cy:.5,z:1.2},{t:6,cx:.5,cy:.5,z:1},{t:7,cx:.5,cy:.5,z:1}],titles:[{at:.3,a:'Every song they love',b:'becomes a painting.'}],p:'inspired by <b>Klimt × Kusama</b>'},
 {type:'pic',rec:'g_card',arec:'a_gymnopedie',afrom:18.0,w:1080,h:1920,from:0,dur:6.0,cam:[{t:0,cx:.5,cy:.5,z:1.08},{t:6,cx:.5,cy:.5,z:1},{t:7,cx:.5,cy:.5,z:1}],titles:[{at:.3,a:'Pro for life',b:'+ AI for a year.'}]},
 {type:'end',dur:3.0,e1:'Give Paintiano.',e2:'19,99 € · no subscription.',ask:'In the app or at paintiano.app 🎁'}]};
