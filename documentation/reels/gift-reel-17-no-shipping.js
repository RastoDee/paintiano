// Gift reel "No shipping. It arrives now." (planned as version 5, moved to 19 Dec) — Mussorgsky, Promenade from its first note, uncut (a beat is 0.682 s).
// The tune alone 0–7.5 (the painting forms), the same line in full chords 7.5–15.0 with the gift card; the end card comes where the next line starts (15.0) and the sound fades out there.
// Liebestraum of the storyboard could not be used on 19 Dec: it plays in the Together reel of 14 Dec, the same week.
// Painting: /play.html?piece=promenade&r=7&fs=E&artist=hokusai&v=1&with=monet.0&p=harmony
module.exports={ xf:.45, tail:2.6, gain:1,
shots:[
 {type:'pic',rec:'g5_form',arec:'a_promenade',afrom:0,alead:.3,afi:.008,w:1080,h:1920,from:0,dur:7.8,cam:[{t:0,cx:.5,cy:.4,z:1.4},{t:7.8,cx:.5,cy:.5,z:1},{t:9,cx:.5,cy:.5,z:1}],titles:[{at:.3,a:'No shipping.',b:'It arrives now.'},{at:4.1,a:'A painting',b:'of every song they love.'}],pills:[{at:4.1,p:'inspired by <b>Hokusai × Monet</b>'}]},
 {type:'pic',rec:'g5_card',arec:'a_promenade',afrom:7.5,w:1080,h:1920,from:0,dur:7.5,cam:[{t:0,cx:.5,cy:.5,z:1.08},{t:7.5,cx:.5,cy:.5,z:1},{t:9,cx:.5,cy:.5,z:1}],titles:[{at:.3,a:'Pro for life',b:'+ AI for a year.'}]},
 {type:'end',dur:3.0,e1:'Give Paintiano.',e2:'19,99 € · no subscription.',ask:'In the app or at paintiano.app 🎁'}]};
