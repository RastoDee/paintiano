#!/usr/bin/env python3
"""weirder. – nahrá texty, snímky a nastavenia verzie do App Store Connect zo súborov repozitára weirder
(documentation/obchody/store.json, assets/store/). NA REVIEW NIČ NEPOSIELA. Nevypisuje tajné údaje."""
import json, sys, os, hashlib, glob, urllib.request
sys.path.insert(0, __file__.rsplit('/', 1)[0])
from asc_lib import call, errs, app_id
ROOT = sys.argv[1]
S = json.load(open(os.path.join(ROOT, 'documentation/obchody/store.json')))
A = app_id(); bad = []
def ok(tag, st, j, good=(200, 201, 204)):
    if st in good: print('OK', tag)
    else: print('FAIL', tag, st, errs(j)); bad.append(tag)
# 1. app: práva na obsah
st, j = call('PATCH', f'/v1/apps/{A}', {'data': {'type': 'apps', 'id': A, 'attributes': {'contentRightsDeclaration': 'DOES_NOT_USE_THIRD_PARTY_CONTENT'}}}); ok('contentRights', st, j)
# 2. appInfo: kategória, vek, lokalizácie
st, j = call('GET', f'/v1/apps/{A}/appInfos?include=ageRatingDeclaration')
info = [d for d in j['data'] if (d['attributes'].get('state') or d['attributes'].get('appStoreState')) not in ('READY_FOR_DISTRIBUTION', 'READY_FOR_SALE')][0]
IID = info['id']
st, j2 = call('PATCH', f'/v1/appInfos/{IID}', {'data': {'type': 'appInfos', 'id': IID, 'relationships': {'primaryCategory': {'data': {'type': 'appCategories', 'id': S['category']}}}}}); ok('category', st, j2)
age = [d for d in j.get('included', []) if d['type'] == 'ageRatingDeclarations']
if age:
    AID = age[0]['id']
    for k, v in age[0]['attributes'].items():
        if k in ('ageRatingOverride', 'ageRatingOverrideV2', 'koreaAgeRatingOverride', 'kidsAgeBand', 'gracRatingClassificationNumber', 'developerAgeRatingInfoUrl'): continue
        done = False
        for val in ('NONE', False):
            st, jj = call('PATCH', f'/v1/ageRatingDeclarations/{AID}', {'data': {'type': 'ageRatingDeclarations', 'id': AID, 'attributes': {k: val}}})
            if st == 200: done = True; break
        print('OK' if done else 'FAIL', 'age.' + k, '' if done else errs(jj))
        if not done: bad.append('age.' + k)
st, j = call('GET', f'/v1/appInfos/{IID}/appInfoLocalizations')
have = {d['attributes']['locale']: d['id'] for d in j.get('data', [])}
for loc, L in S['locales'].items():
    attrs = {'name': S['name'], 'subtitle': L['subtitle'], 'privacyPolicyUrl': L['privacyPolicyUrl']}
    if loc in have: st, jj = call('PATCH', f'/v1/appInfoLocalizations/{have[loc]}', {'data': {'type': 'appInfoLocalizations', 'id': have[loc], 'attributes': attrs}})
    else: st, jj = call('POST', '/v1/appInfoLocalizations', {'data': {'type': 'appInfoLocalizations', 'attributes': dict(attrs, locale=loc), 'relationships': {'appInfo': {'data': {'type': 'appInfos', 'id': IID}}}}})
    ok('infoLoc.' + loc, st, jj)
# 3. verzia: copyright, build, lokalizácie, snímky
st, j = call('GET', f'/v1/apps/{A}/appStoreVersions?filter[platform]=IOS&filter[appStoreState]=PREPARE_FOR_SUBMISSION,DEVELOPER_REJECTED,REJECTED,METADATA_REJECTED')
V = j['data'][0]['id']; print('VERSION', j['data'][0]['attributes']['versionString'])
st, jj = call('PATCH', f'/v1/appStoreVersions/{V}', {'data': {'type': 'appStoreVersions', 'id': V, 'attributes': {'copyright': S['copyright']}}}); ok('copyright', st, jj)
st, jb = call('GET', f'/v1/builds?filter[app]={A}&filter[processingState]=VALID&sort=-uploadedDate&limit=1')
B = jb['data'][0]; print('BUILD', B['attributes']['version'])
st, jj = call('PATCH', f'/v1/appStoreVersions/{V}/relationships/build', {'data': {'type': 'builds', 'id': B['id']}}); ok('build', st, jj)
st, j = call('GET', f'/v1/appStoreVersions/{V}/appStoreVersionLocalizations')
vh = {d['attributes']['locale']: d['id'] for d in j.get('data', [])}
SETS = {'iphone': 'APP_IPHONE_67', 'ipad': 'APP_IPAD_PRO_3GEN_129'}
def upload(set_id, path):
    data = open(path, 'rb').read()
    st, j = call('POST', '/v1/appScreenshots', {'data': {'type': 'appScreenshots', 'attributes': {'fileName': os.path.basename(path), 'fileSize': len(data)}, 'relationships': {'appScreenshotSet': {'data': {'type': 'appScreenshotSets', 'id': set_id}}}}})
    if st != 201: return st, j
    sid = j['data']['id']
    for op in j['data']['attributes']['uploadOperations']:
        part = data[op['offset']:op['offset'] + op['length']]
        req = urllib.request.Request(op['url'], data=part, method=op['method'], headers={h['name']: h['value'] for h in op['requestHeaders']})
        urllib.request.urlopen(req, timeout=120).read()
    return call('PATCH', f'/v1/appScreenshots/{sid}', {'data': {'type': 'appScreenshots', 'id': sid, 'attributes': {'uploaded': True, 'sourceFileChecksum': hashlib.md5(data).hexdigest()}}})
for loc, L in S['locales'].items():
    attrs = {k: L[k] for k in ('description', 'keywords', 'promotionalText', 'supportUrl')}
    if loc in vh: st, jj = call('PATCH', f'/v1/appStoreVersionLocalizations/{vh[loc]}', {'data': {'type': 'appStoreVersionLocalizations', 'id': vh[loc], 'attributes': attrs}}); LID = vh[loc]
    else:
        st, jj = call('POST', '/v1/appStoreVersionLocalizations', {'data': {'type': 'appStoreVersionLocalizations', 'attributes': dict(attrs, locale=loc), 'relationships': {'appStoreVersion': {'data': {'type': 'appStoreVersions', 'id': V}}}}})
        LID = jj.get('data', {}).get('id')
    ok('verLoc.' + loc, st, jj)
    if not LID: continue
    st, js = call('GET', f'/v1/appStoreVersionLocalizations/{LID}/appScreenshotSets')
    sets = {d['attributes']['screenshotDisplayType']: d['id'] for d in js.get('data', [])}
    for dev, dt in SETS.items():
        files = sorted(glob.glob(os.path.join(ROOT, 'assets/store', dev, L['dir'], '*.jpg')))
        if dt in sets:
            st, jo = call('GET', f'/v1/appScreenshotSets/{sets[dt]}/appScreenshots')
            for d in jo.get('data', []): call('DELETE', f"/v1/appScreenshots/{d['id']}")
            SID = sets[dt]
        else:
            st, jo = call('POST', '/v1/appScreenshotSets', {'data': {'type': 'appScreenshotSets', 'attributes': {'screenshotDisplayType': dt}, 'relationships': {'appStoreVersionLocalization': {'data': {'type': 'appStoreVersionLocalizations', 'id': LID}}}}})
            if st != 201: ok(f'set.{loc}.{dt}', st, jo); continue
            SID = jo['data']['id']
        n = 0
        for f in files:
            st, jo = upload(SID, f)
            if st == 200: n += 1
            else: print('FAIL shot', loc, dev, os.path.basename(f), st, errs(jo)); bad.append('shot')
        print('SHOTS', loc, dev, n, '/', len(files))
# 4. cena (zdarma) a dostupnosť (všetky krajiny)
st, j = call('GET', f'/v1/apps/{A}/appPriceSchedule?include=manualPrices')
if not any(d['type'] == 'appPrices' for d in j.get('included', [])):
    st, jp = call('GET', f'/v1/apps/{A}/appPricePoints?filter[territory]=USA&limit=200')
    free = [d for d in jp.get('data', []) if float(d['attributes']['customerPrice']) == 0]
    if free:
        st, jj = call('POST', '/v1/appPriceSchedules', {'data': {'type': 'appPriceSchedules', 'relationships': {'app': {'data': {'type': 'apps', 'id': A}}, 'baseTerritory': {'data': {'type': 'territories', 'id': 'USA'}}, 'manualPrices': {'data': [{'type': 'appPrices', 'id': '${p0}'}]}}},
            'included': [{'type': 'appPrices', 'id': '${p0}', 'attributes': {'startDate': None}, 'relationships': {'appPricePoint': {'data': {'type': 'appPricePoints', 'id': free[0]['id']}}}}]})
        ok('price.free', st, jj)
    else: print('FAIL price.free no point', st, errs(jp)); bad.append('price')
else: print('OK price (already set)')
st, j = call('GET', f'/v1/apps/{A}/appAvailabilityV2')
if st == 404:
    st, jt = call('GET', '/v1/territories?limit=200'); T = [d['id'] for d in jt.get('data', [])]
    inc = [{'type': 'territoryAvailabilities', 'id': '${t%d}' % i, 'attributes': {'available': True}, 'relationships': {'territory': {'data': {'type': 'territories', 'id': t}}}} for i, t in enumerate(T)]
    st, jj = call('POST', '/v2/appAvailabilities', {'data': {'type': 'appAvailabilities', 'attributes': {'availableInNewTerritories': True}, 'relationships': {'app': {'data': {'type': 'apps', 'id': A}}, 'territoryAvailabilities': {'data': [{'type': 'territoryAvailabilities', 'id': x['id']} for x in inc]}}}, 'included': inc})
    ok('availability %d' % len(T), st, jj)
else: print('OK availability (already set)', st)
print('NOT_BY_API: App Privacy (Údaje sa nezbierajú), kontakt na review (meno, telefón, e-mail)')
print('DONE', 'bad=' + ','.join(bad) if bad else 'all ok')
