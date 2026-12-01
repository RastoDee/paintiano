#!/usr/bin/env python3
"""weirder. – identifikátor appky v Apple Developer a stav záznamu v App Store Connect. Nevypisuje tajné údaje."""
import os, time, json, urllib.request, urllib.error
import jwt
BASE = 'https://api.appstoreconnect.apple.com'
BUNDLE = 'app.weirder'
def token():
    now = int(time.time())
    return jwt.encode({'iss': os.environ['ASC_ISSUER_ID'], 'iat': now, 'exp': now + 900, 'aud': 'appstoreconnect-v1'},
                      os.environ['ASC_KEY_P8'], algorithm='ES256', headers={'kid': os.environ['ASC_KEY_ID'], 'typ': 'JWT'})
def call(method, path, body=None):
    data = json.dumps(body).encode() if body is not None else None
    req = urllib.request.Request(BASE + path, data=data, method=method, headers={'Authorization': 'Bearer ' + token(), 'Content-Type': 'application/json'})
    try:
        with urllib.request.urlopen(req, timeout=60) as r:
            raw = r.read(); return r.status, (json.loads(raw) if raw else {})
    except urllib.error.HTTPError as e:
        raw = e.read().decode('utf-8', 'replace')
        try: j = json.loads(raw)
        except Exception: j = {'raw': raw[:400]}
        return e.code, j
def errs(j):
    return '; '.join((e.get('code', '') + ': ' + (e.get('detail') or e.get('title') or '')) for e in j.get('errors', []))[:500] or json.dumps(j)[:300]
st, j = call('GET', '/v1/bundleIds?filter[identifier]=' + BUNDLE + '&limit=50')
hit = [d for d in j.get('data', []) if d['attributes']['identifier'] == BUNDLE] if st == 200 else []
if st != 200: print('BUNDLE_LIST_FAILED', st, errs(j))
elif hit: print('BUNDLE_EXISTS', hit[0]['attributes']['name'], hit[0]['attributes']['platform'])
else:
    st, j = call('POST', '/v1/bundleIds', {'data': {'type': 'bundleIds', 'attributes': {'identifier': BUNDLE, 'name': 'weirder', 'platform': 'IOS'}}})
    print('BUNDLE_CREATED' if st == 201 else 'BUNDLE_CREATE_FAILED %s %s' % (st, errs(j)))
st, j = call('GET', '/v1/apps?filter[bundleId]=' + BUNDLE)
apps = [d for d in j.get('data', []) if d['attributes']['bundleId'] == BUNDLE] if st == 200 else []
print('APP_RECORD', 'YES ' + apps[0]['attributes']['name'] if apps else 'NO', st)
if apps:
    st, j = call('GET', '/v1/builds?filter[app]=' + apps[0]['id'] + '&limit=5&sort=-uploadedDate')
    for b in j.get('data', []): print('BUILD', b['attributes']['version'], b['attributes']['processingState'], b['attributes']['uploadedDate'])
