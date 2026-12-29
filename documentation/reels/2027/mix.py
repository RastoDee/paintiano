import subprocess as S,re,sys,glob
k=sys.argv[1];b=dict(birthday2=60/104).get(k);C=dict(auld2=(.13,.2,24.2,'polnocny-ohnostroj'),birthday2=(.156+18*60/104-.015,1.6+18*60/104-.015,23.4,'reel-bez-zvuku'),vals2=(.158,.3,22.4,'zvonenie-1902'),noct=(.115,.2,27.4,'prva-noc-roka-307'),lull=(.13,.2,23.6,'novorocna-uspavanka-307'),canon2=(.133+22.8571-.01,0,686/30,'obraz-ktory-sa-nekonci'),cancan=(.129,.3,26,'si-jeden-ton'))[k]
ss,L,D,name=C;D=round(D*30)/30
loop=k=='canon2'
pre=f"atrim=start={ss}"+(f":duration={D}" if loop else '')+",asetpts=PTS-STARTPTS,afade=t=in:d=0.008"+(f",afade=t=out:st={D-.006}:d=0.006" if loop else '')
r=S.run(['ffmpeg','-hide_banner','-nostats','-i',f'au/{k}.wav','-af',pre+',loudnorm=print_format=summary','-f','null','-'],capture_output=True,text=True).stderr
I=float(re.search(r'Input Integrated:\s+(\S+)',r)[1]);g=-16-I
seg=sorted(glob.glob(f'seg/{k}-*.mp4'),key=lambda s:int(re.search(r'-(\d+)\.',s)[1]));open(f'seg/{k}.txt','w').write(''.join(f"file '{s[4:]}'\n" for s in seg))
f=pre+f",volume={g}dB,alimiter=limit=0.84:level=0:attack=3:release=80,adelay={int(L*1000)}:all=1,aresample=async=1:first_pts=0,apad"+('' if loop else f",afade=t=out:st={D-1.2}:d=1.2")
S.run(['ffmpeg','-y','-v','error','-f','concat','-safe','0','-i',f'seg/{k}.txt','-i',f'au/{k}.wav','-filter_complex',f'[1:a]{f}[a]','-map','0:v','-map','[a]','-c:v','copy','-c:a','aac','-b:a','192k','-ar','48000','-t',str(D),'-movflags','+faststart',f'out/{name}.mp4'],check=True)
r=S.run(['ffmpeg','-hide_banner','-nostats','-i',f'out/{name}.mp4','-af','ebur128=peak=true','-f','null','-'],capture_output=True,text=True).stderr.split('Summary')[-1]
print(name,'gain',round(g,1),re.findall(r'(?:I|Peak):\s+\S+',r),S.run(['ffprobe','-v','error','-show_entries','stream=codec_type,duration,nb_frames,width,height','-of','csv=p=0',f'out/{name}.mp4'],capture_output=True,text=True).stdout.replace('\n',' '))
