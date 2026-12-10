// Diagnostic only (thread "Android tap"): puts a logger into ios-web/index.html that writes the AudioContext's life
// (created, resume, suspend, state changes, user activation) and the touches to the console, which logcat shows.
import { readFileSync, writeFileSync } from 'node:fs';
const f = 'ios-web/index.html';
const js = `<script>(function(){var T0=Date.now();function L(){try{var a=[].slice.call(arguments);var u=navigator.userActivation;console.log('PFDBG +'+(Date.now()-T0)+'ms act='+(u?(u.isActive?'A':'-')+(u.hasBeenActive?'S':'-'):'?')+' '+a.join(' '));}catch(e){}}
window.__pfL=L;var AC=window.AudioContext||window.webkitAudioContext;if(AC){var n=0;var W=function(o){var c=new AC(o);c.__id=++n;L('AC new #'+c.__id+' state='+c.state+' sr='+c.sampleRate);c.addEventListener('statechange',function(){L('AC #'+c.__id+' statechange -> '+c.state);});return c;};W.prototype=AC.prototype;try{Object.setPrototypeOf(W,AC);}catch(e){}window.AudioContext=W;if(window.webkitAudioContext)window.webkitAudioContext=W;
var r=AC.prototype.resume,s=AC.prototype.suspend;AC.prototype.resume=function(){var c=this;L('resume() #'+c.__id+' from '+c.state);var p=r.apply(this,arguments);p.then(function(){L('resume ok #'+c.__id+' '+c.state);},function(e){L('resume FAIL #'+c.__id+' '+e);});return p;};
AC.prototype.suspend=function(){L('suspend() #'+this.__id+' from '+this.state+' '+(new Error().stack||'').split('\\n').slice(2,5).join(' | ').replace(/https:\\/\\/localhost\\/assets\\//g,''));return s.apply(this,arguments);};}
['touchstart','touchend','click','pointerdown'].forEach(function(t){document.addEventListener(t,function(e){L(t);},true);});
window.addEventListener('error',function(e){L('ERR '+e.message);});})();</script>`;
let h = readFileSync(f, 'utf8'); h = h.replace(/<head[^>]*>/i, m => m + js); writeFileSync(f, h); console.log('probe in');
