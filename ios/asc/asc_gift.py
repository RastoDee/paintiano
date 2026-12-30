#!/usr/bin/env python3
"""The Christmas gift (Dec 2026, the owner's word): app.paintiano.gift, a consumable in-app purchase for 19.99 € that gives
the buyer a Pro + 12-month AI key to hand on to someone else. Makes the product, its names in 9 languages, the price,
availability everywhere the app is sold and (if ios/asc/iap-gift.png exists) the review screenshot. Idempotent.
Sends nothing to App Review: the product goes to review with the next app version."""
import os, sys, json, hashlib, urllib.request
HERE = os.path.dirname(os.path.abspath(__file__))
exec(compile(open(os.path.join(HERE, 'asc.py'), encoding='utf-8').read().split("\nNOTES = {")[0], 'asc_head', 'exec'))
sys.path.insert(0, HERE); from gift_texts import T
PID = 'app.paintiano.gift'; PRICE = ('19.99', '19.990')
NOTE = ('Consumable gift: the buyer pays for Paintiano Pro + 12 months of AI for someone else. After the purchase the app shows a '
        'gift card with a new licence key to send; the recipient enters it under Pro > "I have a key" (the same key Pro and the '
        'AI pass give when bought here). It can be bought again for each person. Open: the Pro screen > "Buy as a gift".')
LOC = {'en-US': 'en', 'en-GB': 'en', 'sk': 'sk', 'de-DE': 'de', 'fr-FR': 'fr', 'es-ES': 'es', 'es-MX': 'es', 'pt-PT': 'pt', 'zh-Hans': 'zhs', 'zh-Hant': 'zht', 'ja': 'ja'}
step('app'); s, j = call('GET', '/v1/apps?filter[bundleId]=' + BUNDLE); app = [d for d in j['data'] if d['attributes'].get('bundleId') == BUNDLE][0]['id']
s, j = call('GET', f'/v1/apps/{app}/inAppPurchasesV2?limit=50'); iaps = {d['attributes']['productId']: d for d in j['data']}
for pid, d in iaps.items(): print(pid, '|', d['attributes'].get('inAppPurchaseType'), '|', d['attributes'].get('state'))
step('product'); g = iaps.get(PID)
if not g:
    s, j = call('POST', '/v2/inAppPurchases', {'data': {'type': 'inAppPurchases', 'attributes': {'name': 'Gift Pro + AI', 'productId': PID,
        'inAppPurchaseType': 'CONSUMABLE', 'reviewNote': NOTE, 'familySharable': False}, 'relationships': {'app': {'data': {'type': 'apps', 'id': app}}}}})
    print('create', s, '' if s == 201 else errs(j))
    if s != 201: sys.exit(1)
    g = j['data']
gid = g['id']; print('id', gid, g['attributes'].get('inAppPurchaseType'), g['attributes'].get('state'))
step('names')
s, j = call('GET', f'/v2/inAppPurchases/{gid}/inAppPurchaseLocalizations?limit=50'); have = {d['attributes']['locale']: d for d in j.get('data', [])} if s == 200 else {}
for loc, k in LOC.items():
    n, d = T[k]
    if loc in have:
        a = have[loc]['attributes']
        if a.get('name') == n and a.get('description') == d: print(loc, 'as it should be'); continue
        s, r = call('PATCH', '/v1/inAppPurchaseLocalizations/' + have[loc]['id'], {'data': {'type': 'inAppPurchaseLocalizations', 'id': have[loc]['id'], 'attributes': {'name': n, 'description': d}}}); print(loc, 'update', s, '' if s == 200 else errs(r)); continue
    s, r = call('POST', '/v1/inAppPurchaseLocalizations', {'data': {'type': 'inAppPurchaseLocalizations', 'attributes': {'locale': loc, 'name': n, 'description': d},
        'relationships': {'inAppPurchaseV2': {'data': {'type': 'inAppPurchases', 'id': gid}}}}})
    print(loc, s, '' if s == 201 else errs(r))
base = 'SVK'
step('price ' + PRICE[0] + ' in ' + base)
s, j = call('GET', f'/v2/inAppPurchases/{gid}/iapPriceSchedule?include=manualPrices')
if s == 200 and j.get('included'): print('price schedule already there')
else:
    pts = []; url = f'/v2/inAppPurchases/{gid}/pricePoints?filter[territory]={base}&limit=200'
    while url:
        s, j = call('GET', url); pts += j.get('data', []) if s == 200 else []; url = (j.get('links') or {}).get('next') if s == 200 else None
        if url and url.startswith('http'): url = url.split('appstoreconnect.apple.com', 1)[-1]
    pp = next((d for d in pts if d['attributes'].get('customerPrice') in PRICE), None)
    print('price points', len(pts), 'picked', pp and pp['attributes'])
    if not pp: print('no 19.99 price point - stop'); sys.exit(1)
    s, j = call('POST', '/v1/inAppPurchasePriceSchedules', {'data': {'type': 'inAppPurchasePriceSchedules', 'relationships': {
        'inAppPurchase': {'data': {'type': 'inAppPurchases', 'id': gid}}, 'baseTerritory': {'data': {'type': 'territories', 'id': base}},
        'manualPrices': {'data': [{'type': 'inAppPurchasePrices', 'id': '${p1}'}]}}},
        'included': [{'type': 'inAppPurchasePrices', 'id': '${p1}', 'attributes': {'startDate': None},
                      'relationships': {'inAppPurchaseV2': {'data': {'type': 'inAppPurchases', 'id': gid}}, 'inAppPurchasePricePoint': {'data': {'type': 'inAppPurchasePricePoints', 'id': pp['id']}}}}]})
    print('schedule', s, '' if s == 201 else errs(j))
step('availability (as the AI pass)')
s, j = call('GET', f'/v2/inAppPurchases/{gid}/inAppPurchaseAvailability')
if s == 200 and j.get('data'): print('already set', j['data']['attributes'])
else:
    ref = iaps.get('app.paintiano.aipass12m') or iaps.get('app.paintiano.pro'); terr = []
    if ref:
        s, a = call('GET', f"/v2/inAppPurchases/{ref['id']}/inAppPurchaseAvailability")
        if s == 200 and a.get('data'):
            url = f"/v1/inAppPurchaseAvailabilities/{a['data']['id']}/availableTerritories?limit=200"
            while url:
                s, t = call('GET', url); terr += [d['id'] for d in t.get('data', [])] if s == 200 else []; url = (t.get('links') or {}).get('next') if s == 200 else None
                if url and url.startswith('http'): url = url.split('appstoreconnect.apple.com', 1)[-1]
    print('territories from', ref and ref['attributes']['productId'], len(terr))
    if not terr: print('no territories found - stop'); sys.exit(1)
    s, j = call('POST', '/v1/inAppPurchaseAvailabilities', {'data': {'type': 'inAppPurchaseAvailabilities', 'attributes': {'availableInNewTerritories': True},
        'relationships': {'inAppPurchase': {'data': {'type': 'inAppPurchases', 'id': gid}}, 'availableTerritories': {'data': [{'type': 'territories', 'id': t} for t in terr]}}}})
    print('availability', s, '' if s == 201 else errs(j))
step('review screenshot')
s, j = call('GET', f'/v2/inAppPurchases/{gid}/appStoreReviewScreenshot'); png = os.path.join(HERE, 'iap-gift.png')
if s == 200 and j.get('data') and os.path.exists(png) and (((j['data'].get('attributes') or {}).get('assetDeliveryState') or {}).get('state') == 'FAILED' or (j['data'].get('attributes') or {}).get('sourceFileChecksum') != hashlib.md5(open(png, 'rb').read()).hexdigest()):
    print('old upload failed or changed, removing it', call('DELETE', '/v1/inAppPurchaseAppStoreReviewScreenshots/' + j['data']['id'])[0]); s, j = 404, {}
if s == 200 and j.get('data'): print('already there')
elif not os.path.exists(png): print('not yet: ios/asc/iap-gift.png comes with the build that has the gift button')
else:
    blob = open(png, 'rb').read()
    s, j = call('POST', '/v1/inAppPurchaseAppStoreReviewScreenshots', {'data': {'type': 'inAppPurchaseAppStoreReviewScreenshots', 'attributes': {'fileName': 'iap-gift.png', 'fileSize': len(blob)},
        'relationships': {'inAppPurchaseV2': {'data': {'type': 'inAppPurchases', 'id': gid}}}}})
    if s == 201:
        sid = j['data']['id']
        for op in j['data']['attributes']['uploadOperations']:
            req = urllib.request.Request(op['url'], data=blob[op['offset']:op['offset'] + op['length']], method=op['method'], headers={h['name']: h['value'] for h in op.get('requestHeaders', [])})
            with urllib.request.urlopen(req, timeout=120) as r: print('part', r.status)
        s, j = call('PATCH', '/v1/inAppPurchaseAppStoreReviewScreenshots/' + sid, {'data': {'type': 'inAppPurchaseAppStoreReviewScreenshots', 'id': sid, 'attributes': {'uploaded': True, 'sourceFileChecksum': hashlib.md5(blob).hexdigest()}}})
        print('commit', s, '' if s == 200 else errs(j))
    else: print('reserve FAIL', s, errs(j))
step('check')
s, j = call('GET', f'/v2/inAppPurchases/{gid}/appStoreReviewScreenshot'); print('screenshot', s, ((j.get('data') or {}).get('attributes') or {}).get('assetDeliveryState'))
s, j = call('GET', f'/v2/inAppPurchases/{gid}/inAppPurchaseLocalizations?limit=50')
for d in (j.get('data') or []): print('loc', d['attributes'].get('locale'), d['attributes'].get('state'))
s, j = call('GET', f'/v2/inAppPurchases/{gid}/content'); print('content', s)
step('after'); s, j = call('GET', f'/v2/inAppPurchases/{gid}'); print(PID, (j.get('data') or {}).get('attributes', {}).get('state'))
print('\nNothing was submitted for review.')
