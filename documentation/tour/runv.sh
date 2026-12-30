cd /tmp/w; export L=${LG:-SK}
printf '%s\n' ${@:-C A D E N B F G P H} | xargs -P 3 -I{} sh -c 'timeout 200 node takes.cjs {} v 3 || timeout 200 node takes.cjs {} v 3'
echo ALLDONE
