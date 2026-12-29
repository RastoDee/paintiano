exec(open('mk2.py').read())
def only(fn,s,bpm,L=0):
    a=mel(s)[0]; write(fn,[(i*1.0,.9,k,90) for i,(t,d,k,v) in enumerate(a)],100)
only('m_auld2',A,96);only('m_birthday2',' '.join(L),104);only('m_vals2',P,160)
import json
json.dump({'auld2':[(t,d,k) for t,d,k,v in mel(A)[0]],'birthday2':[(t,d,k) for t,d,k,v in mel(' '.join(L))[0]],'vals2':[(t,d,k) for t,d,k,v in mel(P)[0]]},open('mel.json','w'))
