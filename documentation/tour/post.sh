# per language: sound, picture, final file
cd /tmp/w; L=$1; node build.cjs $L plan > plan-$L.txt || exit 1; node aud.cjs $L > aud-$L.txt 2>&1 || exit 1
for i in 0 1 2; do node build.cjs $L frames $i 3 & done; wait
printf "file 'seg-$L-%s.mp4'\n" 0 1 2 > l-$L.txt; mkdir -p out
ffmpeg -v error -y -f concat -safe 0 -i l-$L.txt -i out-$L.m4a -map 0:v -map 1:a -vf scale=720:1280:flags=lanczos -c:v libx264 -preset slow -crf 28 -pix_fmt yuv420p -c:a aac -b:a 112k -shortest -movflags +faststart out/guide_$L.mp4 && ls -la out/guide_$L.mp4 && echo "$L done" >> all.log
