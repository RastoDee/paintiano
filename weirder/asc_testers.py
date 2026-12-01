#!/usr/bin/env python3
"""weirder. – interná testovacia skupina v TestFlighte: tí istí testeri ako pri Paintiano Beta. Nevypisuje e-maily."""
import os
HERE = os.path.dirname(os.path.abspath(__file__))
src = open(os.path.join(HERE, 'asc_bundle.py'), encoding='utf-8').read().split("\nst, j = call('GET', '/v1/bundleIds")[0]
exec(compile(src, 'head', 'exec'))
def app(bid):
    st, j = call('GET', '/v1/apps?filter[bundleId]=' + bid)
    a = [d for d in j.get('data', []) if d['attributes']['bundleId'] == bid] if st == 200 else []
    return a[0]['id'] if a else None
W, B = app('app.weirder'), app('app.paintiano.beta')
print('APPS', bool(W), bool(B))
st, j = call('GET', '/v1/apps/%s/betaGroups?limit=50' % W)
groups = j.get('data', []) if st == 200 else []
g = next((x for x in groups if x['attributes'].get('isInternalGroup')), None)
if g: print('GROUP_EXISTS', g['attributes']['name'])
else:
    st, j = call('POST', '/v1/betaGroups', {'data': {'type': 'betaGroups', 'attributes': {'name': 'Interní', 'isInternalGroup': True, 'hasAccessToAllBuilds': True},
                 'relationships': {'app': {'data': {'type': 'apps', 'id': W}}}}})
    print('GROUP_CREATED' if st == 201 else 'GROUP_FAILED %s %s' % (st, errs(j)))
    g = j.get('data')
ids = set()
st, j = call('GET', '/v1/apps/%s/betaGroups?limit=50' % B)
for bg in (j.get('data', []) if st == 200 else []):
    if not bg['attributes'].get('isInternalGroup'): continue
    st2, t = call('GET', '/v1/betaGroups/%s/betaTesters?limit=50' % bg['id'])
    for x in (t.get('data', []) if st2 == 200 else []): ids.add(x['id'])
print('TESTERS_FOUND', len(ids))
if g:
    st, u = call('GET', '/v1/users?limit=50')
    users = u.get('data', []) if st == 200 else []
    print('USERS', len(users), st)
    for x in users:
        at = x['attributes']
        st, j = call('POST', '/v1/betaTesters', {'data': {'type': 'betaTesters', 'attributes': {'email': at['username'], 'firstName': at.get('firstName') or 'Tester', 'lastName': at.get('lastName') or '-'},
                     'relationships': {'betaGroups': {'data': [{'type': 'betaGroups', 'id': g['id']}]}}}})
        print('TESTER', 'ADDED' if st == 201 else 'FAILED %s %s' % (st, errs(j)[:160]))
if g:
    st, t = call('GET', '/v1/betaGroups/%s/betaTesters?limit=50' % g['id'])
    print('GROUP_TESTERS', len(t.get('data', [])) if st == 200 else st)
