// 15 Dec · "We didn't pick the painters." — the ✦ Signature. The seven bars are the app's own measure of the Flight of the Bumble-Bee (sig.cjs: the trait from −1…1 shown as 0…100 %),
// the painting is the cast the piece chose (Klimt × Pollock, Collage, Harmony). Then Clair de lune from its first note: a calm piece, another cast (Sam Francis × Matisse × Delaunay).
module.exports={ xf:.45, tail:2.2, gain:1, cut:1,
shots:[
 {type:'pic',rec:'w_bsig',arec:'a_bumblebee',afrom:0,alead:.3,afi:.008,w:1080,h:1920,from:30,dur:2.8,cam:[{t:0,cx:.5,cy:.5,z:.62,dy:120},{t:2.8,cx:.5,cy:.5,z:.66,dy:120},{t:4,cx:.5,cy:.5,z:.67,dy:120}],titles:[{at:.2,a:"We didn't pick",b:'the painters.'}]},
 {type:'text',arec:'a_bumblebee',afrom:2.5,dur:2.5,e1:'The song is measured',e2:'on seven traits.',bars:[["energy", 0.995], ["light", 0.255], ["order", 0.25], ["flow", 0.025], ["tension", 0.925], ["richness", 0.79], ["weight", 0.425]],grow:.7},
 {type:'pic',rec:'w_bsig',arec:'a_bumblebee',afrom:5.0,w:1080,h:1920,from:0,dur:6.667,cam:[{t:0,cx:.5,cy:.4,z:1.25},{t:6.667,cx:.5,cy:.5,z:1},{t:8,cx:.5,cy:.5,z:1}],titles:[{at:.2,a:'Then it chooses',b:'its own painters.'}],pills:[{at:1.2,p:'<b>✦ Signature</b> · inspired by <em>Klimt × Pollock</em>'}]},
 {type:'pic',rec:'w_csig',arec:'a_clairdelune',afrom:0,alead:.25,afi:.008,w:1080,h:1920,from:0,dur:8.1,cam:[{t:0,cx:.5,cy:.45,z:1.2},{t:8.1,cx:.5,cy:.5,z:1},{t:9.5,cx:.5,cy:.5,z:1}],titles:[{at:.3,a:'A calm song',b:'chooses differently.'}],pills:[{at:1.6,p:'<b>✦ Signature</b> · inspired by <em>Sam Francis × Matisse × Delaunay</em>'}]},
 {type:'end',dur:2.5,e1:'Every song has',e2:'one painting of its own.',ask:'Which song should choose next? 👇'}]};
