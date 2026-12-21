import json,sys
d=sys.argv[1];fr=json.load(open(d+'/fr.json'))
with open(d+'/list.txt','w') as f:
  for i,(n,t) in enumerate(fr):
    nt=fr[i+1][1] if i+1<len(fr) else t+0.5
    f.write(f"file 'fr/{n}.jpg'\nduration {max(nt-t,0.001):.4f}\n")
  f.write(f"file 'fr/{fr[-1][0]}.jpg'\n")
