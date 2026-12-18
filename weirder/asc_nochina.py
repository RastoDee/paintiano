#!/usr/bin/env python3
"""weirder. – bez pevninskej Číny (Rastova voľba 18. 12. 2026): tam treba bezpečnostné posúdenie a licencie, ktoré weirder. nemá."""
import sys
sys.path.insert(0, __file__.rsplit('/', 1)[0])
from asc_lib import call, errs, app_id
A = app_id()
st, j = call('GET', f'/v1/apps/{A}/appAvailabilityV2'); AV = j['data']['id']
st, j = call('GET', f'/v2/appAvailabilities/{AV}/territoryAvailabilities?include=territory&limit=200')
for d in j.get('data', []):
    if d['relationships']['territory']['data']['id'] == 'CHN':
        st, r = call('PATCH', f"/v1/territoryAvailabilities/{d['id']}", {'data': {'type': 'territoryAvailabilities', 'id': d['id'], 'attributes': {'available': False}}})
        print('CHN_OFF' if st == 200 else 'CHN_FAIL %s %s' % (st, errs(r))); break
else: print('CHN_NOT_FOUND', st, len(j.get('data', [])), errs(j) if st != 200 else '')
