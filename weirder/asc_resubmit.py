#!/usr/bin/env python3
"""weirder. – znova odoslať verziu na review po odpovedi Apple (Rastovo „odošli“ 19. 12. 2026)."""
import sys
sys.path.insert(0, __file__.rsplit('/', 1)[0])
from asc_lib import call, errs, app_id
A = app_id()
st, j = call('GET', f'/v1/reviewSubmissions?filter[app]={A}&limit=5')
for d in j.get('data', []): print('SUB_BEFORE', d['id'], d['attributes'].get('state'))
subs = [d for d in j.get('data', []) if d['attributes'].get('state') in ('UNRESOLVED_ISSUES', 'READY_FOR_REVIEW')]
if subs:
    S = subs[0]['id']
    st, ji = call('GET', f'/v1/reviewSubmissions/{S}/items')
    for it in ji.get('data', []):
        if it['attributes'].get('state') == 'REJECTED':
            st2, r2 = call('PATCH', f"/v1/reviewSubmissionItems/{it['id']}", {'data': {'type': 'reviewSubmissionItems', 'id': it['id'], 'attributes': {'resolved': True}}})
            print('ITEM_RESOLVED', st2, r2.get('data', {}).get('attributes') if st2 == 200 else errs(r2))
    st, r = call('PATCH', f'/v1/reviewSubmissions/{S}', {'data': {'type': 'reviewSubmissions', 'id': S, 'attributes': {'submitted': True}}})
    print('RESUBMIT', st, r.get('data', {}).get('attributes', {}).get('state') if st == 200 else errs(r))
else: print('NO_OPEN_SUBMISSION')
st, j = call('GET', f'/v1/apps/{A}/appStoreVersions?filter[platform]=IOS&limit=3')
for d in j.get('data', []): print('VERSION', d['attributes']['versionString'], d['attributes'].get('appStoreState'))
