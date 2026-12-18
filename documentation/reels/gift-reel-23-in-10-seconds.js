// Gift reel "A gift in 10 seconds." (23 Dec, the last post) — Liszt, Liebestraum No. 3 from its first note, uncut. Bars of 2.32 s; in the recording they start at 0.575, 5.215, 9.865, 14.505.
// The screens are the app's own (English): the paywall with "Buy as a gift", the gift window with a name typed, then the gift card. The end card comes where the tune's second line starts (14.505) and the sound fades.
// Card painting: /play.html?piece=liebestraum&r=7&fs=A&artist=matisse&v=1&with=delaunay.0&p=spectral
module.exports={ xf:.45, tail:2.6, gain:1,
shots:[
 {type:'pic',rec:'g3_a1',arec:'a_liebestraum',afrom:0,alead:.3,afi:.008,w:1080,h:1920,from:0,dur:5.515,cam:[{t:0,cx:.5,cy:.5,z:.7,dy:150},{t:5.515,cx:.5,cy:.62,z:.86,dy:150},{t:7,cx:.5,cy:.62,z:.86,dy:150}],titles:[{at:.3,a:'A gift',b:'in 10 seconds.'},{at:2.7,a:'Tap',b:'Buy as a gift.'}]},
 {type:'pic',rec:'g3_a3',arec:'a_liebestraum',afrom:5.215,w:1080,h:1920,from:0,dur:4.65,cam:[{t:0,cx:.5,cy:.5,z:.74,dy:150},{t:4.65,cx:.5,cy:.5,z:.8,dy:150},{t:6,cx:.5,cy:.5,z:.8,dy:150}],titles:[{at:.3,a:'Type a name.',b:'Tap Give.'}]},
 {type:'pic',rec:'g3_card',arec:'a_liebestraum',afrom:9.865,w:1080,h:1920,from:0,dur:4.64,cam:[{t:0,cx:.5,cy:.5,z:1.08},{t:4.64,cx:.5,cy:.5,z:1},{t:6,cx:.5,cy:.5,z:1}],titles:[{at:.3,a:'The gift card is yours.',b:'Send it or print it.'}]},
 {type:'end',dur:3.0,e1:'Give Paintiano.',e2:'19,99 € · no subscription.',ask:'In the app or at paintiano.app 🎁'}]};
