#!/usr/bin/env python3
"""weirder. – iba čítanie: stav záznamu v App Store Connect pred nahratím textov a snímok. Nevypisuje tajné údaje."""
import json, sys
sys.path.insert(0, __file__.rsplit('/', 1)[0])
from asc_lib import call, errs, app_id
A = app_id()
st, j = call('GET', f'/v1/apps/{A}'); print('APP', st, {k: j['data']['attributes'].get(k) for k in ('name', 'primaryLocale', 'contentRightsDeclaration')} if st == 200 else errs(j))
st, j = call('GET', f'/v1/apps/{A}/appInfos?include=primaryCategory,ageRatingDeclaration')
for d in j.get('data', []): print('APPINFO', d['id'], d['attributes'].get('appStoreState') or d['attributes'].get('state'))
for d in j.get('included', []):
    if d['type'] == 'ageRatingDeclarations': print('AGE_ATTRS', json.dumps(d['attributes']))
    else: print('INCL', d['type'], d['id'])
for d in j.get('data', []):
    st2, j2 = call('GET', f"/v1/appInfos/{d['id']}/appInfoLocalizations")
    for l in j2.get('data', []): print('  INFO_LOC', l['attributes'].get('locale'), json.dumps({k: l['attributes'].get(k) for k in ('name', 'subtitle', 'privacyPolicyUrl')}, ensure_ascii=False))
st, j = call('GET', f'/v1/apps/{A}/appStoreVersions?filter[platform]=IOS')
for d in j.get('data', []):
    a = d['attributes']; print('VERSION', d['id'], a.get('versionString'), a.get('appStoreState') or a.get('appVersionState'))
    st2, j2 = call('GET', f"/v1/appStoreVersions/{d['id']}/appStoreVersionLocalizations")
    for l in j2.get('data', []): print('  VER_LOC', l['attributes'].get('locale'), bool(l['attributes'].get('description')))
    st2, j2 = call('GET', f"/v1/appStoreVersions/{d['id']}/build"); print('  BUILD_ATTACHED', (j2.get('data') or {}).get('attributes', {}).get('version') if st2 == 200 else st2)
st, j = call('GET', f'/v1/builds?filter[app]={A}&limit=5&sort=-uploadedDate')
for b in j.get('data', []): print('BUILD', b['id'], b['attributes']['version'], b['attributes']['processingState'], b['attributes'].get('usesNonExemptEncryption'))
st, j = call('GET', f'/v1/apps/{A}/appPriceSchedule'); print('PRICE_SCHEDULE', st, errs(j) if st != 200 else 'ok')
st, j = call('GET', f'/v2/appAvailabilities/{A}') if False else call('GET', f'/v1/apps/{A}/appAvailabilityV2'); print('AVAILABILITY', st, errs(j) if st != 200 else json.dumps(j['data']['attributes']))
st, j = call('GET', f'/v1/reviewSubmissions?filter[app]={A}&limit=5')
for d in j.get('data', []): print('SUBMISSION', d['id'], json.dumps(d['attributes']))
for d in j.get('data', []):
    st2, j2 = call('GET', f"/v1/reviewSubmissions/{d['id']}/items")
    for it in j2.get('data', []): print('  ITEM', it['id'], json.dumps(it['attributes']))
