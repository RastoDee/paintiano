import json,sys,subprocess
d=sys.argv[1]; outp=sys.argv[2]
J=json.load(open(f'{d}/times.json'))
a0=float(open(f'{d}/audio_t0.txt').read())
off=(a0-J['ffT0'])/1000.0
print('audio offset',round(off,3))
subprocess.run(['ffmpeg','-loglevel','error','-y','-i',f'{d}/screen.mkv','-itsoffset',f'{off:.3f}','-i',f'{d}/audio.webm','-map','0:v','-map','1:a','-vf','format=yuv420p','-c:v','libx264','-crf','17','-preset','medium','-c:a','aac','-b:a','192k',outp],check=True)
