// Gift reel 2 · "For the one who has everything." — Chopin, Fantaisie-Impromptu from its first note, uncut (4/4 at 168: a bar is 1.4286 s, lines of four bars).
// The opening octave and the left hand 0–5.714, the theme's first line 5.714–11.43 (the painting is finished at its end), its second line 11.43–17.14 with the gift card;
// the end card comes where the theme starts again (17.14) and the sound fades out there.
// Painting: /play.html?piece=fantaisie&r=7&fs=A&artist=mondrian&v=0&with=kandinsky.3&p=spectral
module.exports={ xf:.45, tail:2.6, gain:1,
shots:[
 {type:'pic',rec:'g2_form',arec:'a_fantaisie',afrom:0,alead:.3,afi:.008,w:1080,h:1920,from:0,dur:6.014,cam:[{t:0,cx:.5,cy:.35,z:1.45},{t:6.014,cx:.5,cy:.5,z:1.2},{t:7,cx:.5,cy:.5,z:1.2}],titles:[{at:.3,a:'For the one',b:'who has everything.'}],p:'the painting forms with the music'},
 {type:'pic',rec:'g2_form',arec:'a_fantaisie',afrom:5.714,w:1080,h:1920,from:6.014,dur:5.714,cam:[{t:0,cx:.5,cy:.5,z:1.2},{t:5.714,cx:.5,cy:.5,z:1},{t:7,cx:.5,cy:.5,z:1}],titles:[{at:.3,a:'Give them their song',b:'as a painting.'}],p:'inspired by <b>Mondrian × Kandinsky</b>'},
 {type:'pic',rec:'g2_card',arec:'a_fantaisie',afrom:11.428,w:1080,h:1920,from:0,dur:5.715,cam:[{t:0,cx:.5,cy:.5,z:1.08},{t:5.715,cx:.5,cy:.5,z:1},{t:7,cx:.5,cy:.5,z:1}],titles:[{at:.3,a:'Pro for life',b:'+ AI for a year.'}]},
 {type:'end',dur:3.0,e1:'Give Paintiano.',e2:'19,99 € · no subscription.',ask:'In the app or at paintiano.app 🎁'}]};
