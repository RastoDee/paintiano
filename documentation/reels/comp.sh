#!/bin/bash
# comp.sh raw start dur cardA cardB out [zoom]
raw=$1; ss=$2; d=$3; A=$4; B=$5; out=$6; zoom=$7
ea=$(python3 -c "print($d-6)"); sb=$(python3 -c "print($d-5.4)"); fo=$(python3 -c "print($d-1.2)")
if [ -n "$zoom" ]; then
  # zoom from 2.2x to 1x, eased, centered at 38% / 40%; source is 2160x3840
  V="[0:v]scale=2160:3840,zoompan=z='1+1.2*pow(1-min(1,on/($d*30*0.85)),2)':x='(iw-iw/zoom)*0.45':y='(ih-ih/zoom)*0.52':d=1:s=1080x1920:fps=30[v0]"
else V="[0:v]fps=30,scale=1080:1920[v0]"; fi
ffmpeg -loglevel error -y -ss $ss -t $d -i $raw -loop 1 -t $d -i $A -loop 1 -t $d -i $B -filter_complex "$V;[1]format=rgba,fade=t=in:st=0.3:d=0.6:alpha=1,fade=t=out:st=$ea:d=0.6:alpha=1[a];[2]format=rgba,fade=t=in:st=$sb:d=0.6:alpha=1[b];[v0][a]overlay[v1];[v1][b]overlay,format=yuv420p[v];[0:a]afade=t=in:st=0:d=0.4,afade=t=out:st=$fo:d=1.2[au]" -map "[v]" -map "[au]" -c:v libx264 -crf 18 -preset medium -profile:v high -c:a aac -b:a 192k -movflags +faststart -t $d $out
