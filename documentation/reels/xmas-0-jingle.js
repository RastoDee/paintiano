// 20 Dec · "Tomorrow it begins" — the reel that opens the three days of pairs. ONLY Jingle Bells, and its WHOLE chorus (23.18–45.0 s into the app's arrangement, both halves
// up to the closing note at 43.64), never a few seconds of it (his word: the ragtime is a bad sample as a short excerpt). The carol's painting forms through the first half;
// the second half shows the three days, a picture above and a painting below, one day per two bars (2.72 s).
const D='/tmp/reel/';
module.exports={ css:'.top{height:820px;background:linear-gradient(rgba(6,5,10,.97),rgba(6,5,10,.9) 55%,rgba(6,5,10,0))}', xf:.45, tail:.75, gain:1,
shots:[
 {type:'pic',rec:'p2a',arec:'a_jinglebells',afrom:23.175,alead:.35,afi:.008,w:1080,h:1920,from:0,dur:11.26,
  cam:[{t:0,cx:.5,cy:.5,z:1.6},{t:5.8,cx:.5,cy:.35,z:1.3},{t:11.26,cx:.5,cy:.5,z:1},{t:12,cx:.5,cy:.5,z:1}],
  titles:[{at:.3,a:'Tomorrow',b:'it begins.'},{at:3.07,a:'3 days.',b:'6 stories.'},{at:5.8,a:'At noon',b:'a picture plays.'},{at:8.52,a:'At seven',b:'a song paints.'}],
  p:'<b>Jingle Bells</b> · inspired by <em>Haring × Lichtenstein × Kusama</em>'},
 {type:'duo',arec:'a_jinglebells',afrom:34.085,dur:2.72,top:D+'pic/g_er/f00108.jpg',bot:D+'img/p1/full.png',a:'Dec 21',b:'Hidden Christmas.',l1t:'a picture plays',l2t:'a carol paints'},
 {type:'duo',arec:'a_jinglebells',afrom:36.805,dur:2.72,top:D+'pic/hiroshige/f00037.jpg',bot:D+'img/p2b/full.png',a:'Dec 22',b:'Sound and colour.',l1t:'four paintings play',l2t:'three carols paint'},
 {type:'duo',arec:'a_jinglebells',afrom:39.525,dur:2.72,top:D+'pic/j_ct/f00076.jpg',bot:D+'img/p3c/full.png',a:'Dec 23',b:'Two by two.',l1t:'two composers',l2t:'two painters'},
 {type:'pic',rec:'p2a',arec:'a_jinglebells',afrom:42.245,w:1080,h:1920,from:20,dur:2.0,cam:[{t:0,cx:.5,cy:.5,z:1},{t:2.0,cx:.5,cy:.5,z:1.08},{t:4,cx:.5,cy:.5,z:1.1}],
  titles:[{at:.2,a:'Jingle',b:'all the way.'}],p:'<b>Jingle Bells</b> · inspired by <em>Haring × Lichtenstein × Kusama</em>'},
 {type:'end',dur:2.3,e1:'Starts tomorrow.',e2:'Two a day.',ask:'Follow so you don\'t miss it 👇'}]};
