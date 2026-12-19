#!/usr/bin/env python3
"""weirder. – kontakt pre App Review pri verzii na odoslanie: prevezme ho z poslednej verzie Paintiana (ten istý vývojár).
Hodnoty nevypisuje."""
import sys
sys.path.insert(0, __file__.rsplit('/', 1)[0])
from asc_lib import call, errs, app_id
F = ('contactFirstName', 'contactLastName', 'contactPhone', 'contactEmail')
st, j = call('GET', '/v1/apps?filter[bundleId]=app.paintiano')
P = [d for d in j['data'] if d['attributes']['bundleId'] == 'app.paintiano'][0]['id']
st, j = call('GET', f'/v1/apps/{P}/appStoreVersions?filter[platform]=IOS&limit=10')
src = None
for v in j.get('data', []):
    st, r = call('GET', f"/v1/appStoreVersions/{v['id']}/appStoreReviewDetail")
    if st == 200 and r.get('data') and all(r['data']['attributes'].get(k) for k in F): src = r['data']['attributes']; break
if not src: print('REVIEW_FAIL no Paintiano contact'); sys.exit(0)
A = app_id()
st, j = call('GET', f'/v1/apps/{A}/appStoreVersions?filter[platform]=IOS&filter[appStoreState]=PREPARE_FOR_SUBMISSION,REJECTED,METADATA_REJECTED,DEVELOPER_REJECTED')
V = j['data'][0]['id']
attrs = {k: src[k] for k in F}; attrs.update(demoAccountRequired=False, notes=open(__file__.rsplit('/', 1)[0] + '/review_notes.txt').read().strip())
st, r = call('GET', f'/v1/appStoreVersions/{V}/appStoreReviewDetail')
if st == 200 and r.get('data'):
    RID = r['data']['id']; st, r = call('PATCH', f'/v1/appStoreReviewDetails/{RID}', {'data': {'type': 'appStoreReviewDetails', 'id': RID, 'attributes': attrs}})
else:
    st, r = call('POST', '/v1/appStoreReviewDetails', {'data': {'type': 'appStoreReviewDetails', 'attributes': attrs, 'relationships': {'appStoreVersion': {'data': {'type': 'appStoreVersions', 'id': V}}}}})
print('REVIEW_OK' if st in (200, 201) else 'REVIEW_FAIL %s %s' % (st, errs(r)))
