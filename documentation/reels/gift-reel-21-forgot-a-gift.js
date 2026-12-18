// Gift reel "Forgot a gift? Da-da-da-dum." (21 Dec) — Beethoven, Fifth Symphony from its first note, uncut. Times in the recording (score time minus 0.15 s):
// the motif 0, its answer 2.26 (both held), the theme 5.08, its second line 9.53 with the chords and the held motif at 13.97; the next part starts at 15.64, where the end card comes and the sound fades.
// Painting: /play.html?piece=fifth&r=7&fs=A&artist=lichtenstein&v=1&with=mondrian.0&p=kontra
module.exports={ xf:.4, tail:2.4, gain:1,
shots:[
 {type:'text',arec:'a_fifth',afrom:0,alead:.3,afi:.008,dur:2.56,e1:'Forgot a gift?',e2:'Da-da-da-dum.'},
 {type:'pic',rec:'g4_form',arec:'a_fifth',afrom:2.26,w:1080,h:1920,from:0,dur:7.27,cam:[{t:0,cx:.5,cy:.4,z:1.4},{t:7.27,cx:.5,cy:.5,z:1},{t:8.5,cx:.5,cy:.5,z:1}],titles:[{at:.2,a:'3 days left.',b:'No time to shop.'},{at:2.9,a:'Give them their song',b:'as a painting.'}],pills:[{at:2.9,p:'inspired by <b>Lichtenstein × Mondrian</b>'}]},
 {type:'pic',rec:'g4_card',arec:'a_fifth',afrom:9.53,w:1080,h:1920,from:0,dur:6.11,cam:[{t:0,cx:.5,cy:.5,z:1.08},{t:6.11,cx:.5,cy:.5,z:1},{t:7.5,cx:.5,cy:.5,z:1}],titles:[{at:.3,a:'The gift card',b:'arrives in a minute.'}]},
 {type:'end',dur:3.0,e1:'Give Paintiano.',e2:'19,99 € · no subscription.',ask:'In the app or at paintiano.app 🎁'}]};
