"""weirder. – spoločné volania App Store Connect API (kľúč zo secrets, nič tajné nevypisuje)."""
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
        with urllib.request.urlopen(req, timeout=120) as r:
            raw = r.read(); return r.status, (json.loads(raw) if raw else {})
    except urllib.error.HTTPError as e:
        raw = e.read().decode('utf-8', 'replace')
        try: j = json.loads(raw)
        except Exception: j = {'raw': raw[:400]}
        return e.code, j
def errs(j):
    return '; '.join((e.get('code', '') + ': ' + (e.get('detail') or e.get('title') or '')) for e in j.get('errors', []))[:800] or json.dumps(j)[:300]
def app_id():
    st, j = call('GET', '/v1/apps?filter[bundleId]=' + BUNDLE)
    return [d for d in j['data'] if d['attributes']['bundleId'] == BUNDLE][0]['id']
