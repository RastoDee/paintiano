#!/usr/bin/env python3
"""Paintiano's store numbers for the owner's private dashboard (run by .github/workflows/stats.yml). Changes nothing in the stores
except asking App Store Connect, once, to start preparing its analytics reports.
The numbers leave this run only encrypted (RSA-OAEP + AES-GCM, key pub.pem beside this file): the log of this public repo shows
which sources answered and how many days they hold, never a number."""
import os, sys, io, csv, json, gzip, base64, time, datetime, urllib.request, urllib.error, urllib.parse
from collections import defaultdict
HERE = os.path.dirname(os.path.abspath(__file__))
exec(compile(open(os.path.join(HERE, '..', 'asc.py'), encoding='utf-8').read().split("\nNOTES = {")[0], 'asc_head', 'exec'))
# This run's inputs come from the event file, not from env, so the log never shows them.
try: _INPUTS = (json.load(open(os.environ['GITHUB_EVENT_PATH'])) or {}).get('inputs') or {}
except Exception: _INPUTS = {}
for _k, _env in (('play_bucket', 'PLAY_BUCKET'), ('asc_vendor', 'ASC_VENDOR')):
    _v = str(_INPUTS.get(_k) or '').strip()
    if _v: os.environ[_env] = _v
    if os.environ.get(_env): print('::add-mask::' + os.environ[_env])
OUT = {'generated': datetime.datetime.utcnow().strftime('%Y-%m-%dT%H:%M:%SZ'), 'app_store': {}, 'google_play': {}}

def fetch(url, headers=None):
    req = urllib.request.Request(url, headers=headers or {})
    with urllib.request.urlopen(req, timeout=120) as r: return r.read()

def table(raw):
    if raw[:2] == b'\x1f\x8b': raw = gzip.decompress(raw)
    if raw[:2] in (b'\xff\xfe', b'\xfe\xff'): txt = raw.decode('utf-16')
    else: txt = raw.decode('utf-8-sig', 'replace')
    first = txt.split('\n', 1)[0]; delim = '\t' if first.count('\t') > first.count(',') else ','
    return list(csv.DictReader(io.StringIO(txt), delimiter=delim))

def num(v):
    try: return int(float(str(v).replace(',', '').strip() or 0))
    except Exception: return 0

# ── App Store: Analytics Reports API ──
def app_store():
    A = OUT['app_store']
    step('App Store: app'); s, j = call('GET', '/v1/apps?filter[bundleId]=' + BUNDLE)
    if s != 200: print('apps', s, errs(j)); A['error'] = 'apps %d' % s; return
    app = [d for d in j['data'] if d['attributes'].get('bundleId') == BUNDLE][0]['id']
    step('App Store: report requests'); s, j = call('GET', f'/v1/apps/{app}/analyticsReportRequests?limit=20')
    if s != 200: print('requests', s, errs(j)); A['error'] = 'requests %d' % s; return
    reqs = j.get('data', []); have = {r['attributes'].get('accessType') for r in reqs if not r['attributes'].get('stoppedDueToInactivity')}
    for kind in ('ONGOING', 'ONE_TIME_SNAPSHOT'):
        if kind not in have:
            s, k = call('POST', '/v1/analyticsReportRequests', {'data': {'type': 'analyticsReportRequests', 'attributes': {'accessType': kind}, 'relationships': {'app': {'data': {'type': 'apps', 'id': app}}}}})
            print('asked for', kind, s, '' if s in (200, 201) else errs(k))
            if s in (200, 201): reqs.append(k['data'])
    print('requests', [r['attributes'].get('accessType') for r in reqs])
    WANT = {'App Store Discovery and Engagement Standard': 'engagement', 'App Downloads Standard': 'downloads', 'App Store Purchases Standard': 'purchases'}
    rows = {'engagement': {}, 'downloads': {}, 'purchases': {}}               # per (instance date) the rows, the newest request wins per day
    for r in reqs:
        for cat in ('APP_STORE_ENGAGEMENT', 'COMMERCE'):
            s, j = call('GET', f"/v1/analyticsReportRequests/{r['id']}/reports?filter[category]={cat}&limit=50")
            if s != 200: print('reports', cat, s, errs(j)); continue
            print('report names', cat, sorted(x['attributes'].get('name') for x in j.get('data', [])))
            for rep in j.get('data', []):
                key = WANT.get(rep['attributes'].get('name'))
                if not key: continue
                s, ij = call('GET', f"/v1/analyticsReports/{rep['id']}/instances?filter[granularity]=DAILY&limit=200")
                inst = ij.get('data', []) if s == 200 else []
                print(r['attributes'].get('accessType'), key, 'instances', len(inst))
                for ins in inst:
                    d = ins['attributes'].get('processingDate')
                    if d in rows[key]: continue
                    s, sj = call('GET', f"/v1/analyticsReportInstances/{ins['id']}/segments?limit=50"); got = []
                    for seg in (sj.get('data', []) if s == 200 else []):
                        try: got += table(fetch(seg['attributes']['url']))
                        except Exception as e: print('segment', key, d, type(e).__name__)
                    rows[key][d] = got
    eng = defaultdict(lambda: defaultdict(int)); src = defaultdict(int); dl = defaultdict(lambda: defaultdict(int)); terr = defaultdict(int); dsrc = defaultdict(int)
    terr_day = defaultdict(int); pur = defaultdict(lambda: defaultdict(float)); prod = defaultdict(int)
    seen = set()
    for d, rs in rows['engagement'].items():
        for x in rs:
            day = x.get('Date') or d; ev = (x.get('Event') or '').strip().lower(); c = num(x.get('Counts'))
            k = (day, ev, x.get('Page Type'), x.get('Source Type'), x.get('Engagement Type'), x.get('Device'), x.get('Platform Version'), x.get('Territory'))
            if k in seen: continue
            seen.add(k)
            if 'impression' in ev: eng[day]['impressions'] += c; src[x.get('Source Type') or '?'] += c
            elif 'page view' in ev: eng[day]['page_views'] += c
            elif ev: eng[day]['other_' + ev.replace(' ', '_')] += c
    seen = set()
    for d, rs in rows['downloads'].items():
        for x in rs:
            day = x.get('Date') or d; t = (x.get('Download Type') or '').strip().lower(); c = num(x.get('Counts'))
            k = tuple(x.get(f) for f in ('Date', 'Download Type', 'App Version', 'Device', 'Platform Version', 'Source Type', 'Source Info', 'Campaign', 'Page Type', 'Page Title', 'Pre-Order', 'Territory'))
            if k in seen: continue
            seen.add(k)
            if 'first' in t: dl[day]['first_time'] += c; terr[x.get('Territory') or '?'] += c; dsrc[x.get('Source Type') or '?'] += c; terr_day[(day, x.get('Territory') or '?')] += c
            elif 'redownload' in t: dl[day]['redownloads'] += c
            elif 'update' in t: dl[day]['updates'] += c
            else: dl[day]['other'] += c
    seen = set(); NUMS = ('Purchases', 'Proceeds in USD', 'Sales in USD', 'Paying Users', 'Counts')
    for d, rs in rows['purchases'].items():
        if rs: print('purchases columns', sorted(rs[0].keys()))
        for x in rs:
            day = x.get('Date') or d; k = tuple(v for f, v in sorted(x.items()) if f not in NUMS)
            if k in seen: continue
            seen.add(k); n = num(x.get('Purchases') or x.get('Counts'))
            try: usd = float(str(x.get('Proceeds in USD') or 0).replace(',', '') or 0)
            except ValueError: usd = 0.0
            pur[day]['purchases'] += n; pur[day]['proceeds_usd'] += usd; prod[x.get('Content Name') or x.get('Content Apple Identifier') or '?'] += n
    days = sorted(set(eng) | set(dl) | set(pur))
    A['daily'] = [{'date': d, **eng.get(d, {}), **{('downloads_' + k): v for k, v in dl.get(d, {}).items()},
                   **({'purchases': int(pur[d]['purchases']), 'proceeds_usd': round(pur[d]['proceeds_usd'], 2)} if d in pur else {})} for d in days]
    A['territory_daily'] = [{'date': d, 'territory': t, 'downloads': c} for (d, t), c in sorted(terr_day.items()) if c]
    A['purchase_products'] = dict(prod)
    A['territories'] = dict(sorted(terr.items(), key=lambda kv: -kv[1])[:40]); A['impression_sources'] = dict(src); A['download_sources'] = dict(dsrc)
    print('App Store days', len(days), 'engagement instances', len(rows['engagement']), 'download instances', len(rows['downloads']), 'purchase instances', len(rows['purchases']))

# ── App Store: Sales and Trends (daily units: first downloads, redownloads, updates, in-app purchases) ──
def asc_gz(path):
    req = urllib.request.Request(BASE + path, headers={'Authorization': 'Bearer ' + token(), 'Accept': 'application/a-gzip'})
    try:
        with urllib.request.urlopen(req, timeout=60) as r: return r.status, r.read()
    except urllib.error.HTTPError as e: return e.code, e.read()

def app_store_sales():
    A = OUT['app_store']; vendor = os.environ.get('ASC_VENDOR', '').strip()
    if not vendor: print('App Store sales: no vendor number given yet'); A['sales_error'] = 'no vendor'; return
    step('App Store: sales reports')
    daily = defaultdict(lambda: defaultdict(int)); terr = defaultdict(int); kinds = set(); found = 0; errors = defaultdict(int)
    today = datetime.datetime.utcnow().date()
    for back in range(1, 96):
        day = (today - datetime.timedelta(days=back)).isoformat()
        q = urllib.parse.urlencode({'filter[frequency]': 'DAILY', 'filter[reportDate]': day, 'filter[reportSubType]': 'SUMMARY',
                                    'filter[reportType]': 'SALES', 'filter[vendorNumber]': vendor, 'filter[version]': '1_1'})
        s, raw = asc_gz('/v1/salesReports?' + q)
        if s == 404: continue                      # no sales that day, or not ready yet
        if s != 200:
            errors[s] += 1
            if s in (401, 403): break
            continue
        found += 1
        for x in table(raw):
            t = (x.get('Product Type Identifier') or '').strip(); u = num(x.get('Units')); kinds.add(t)
            if t in ('1', '1F', '1T'): daily[day]['downloads'] += u; terr[(day, (x.get('Country Code') or '?').strip())] += u
            elif t in ('3', '3F', '3T'): daily[day]['redownloads'] += u
            elif t in ('7', '7F', '7T'): daily[day]['updates'] += u
            elif t.startswith('IA'): daily[day]['iap'] += u
    A['sales_daily'] = [{'date': d, **v} for d, v in sorted(daily.items())]
    A['sales_territory_daily'] = [{'date': d, 'territory': c, 'downloads': n} for (d, c), n in sorted(terr.items()) if n]
    if errors: A['sales_error'] = 'http ' + ','.join(str(k) for k in sorted(errors))
    print('App Store sales: days with a report', found, 'errors', sorted(errors), 'product types', sorted(kinds))

# ── Google Play: the monthly CSV reports in the developer's Cloud Storage bucket ──
def google_play():
    G = OUT['google_play']; bucket = os.environ.get('PLAY_BUCKET', '').strip().replace('gs://', '').strip('/').split('/')[0]
    if not bucket: print('Google Play: no bucket given yet'); G['error'] = 'no bucket'; return
    from google.oauth2 import service_account
    import google.auth.transport.requests as gtr
    cred = service_account.Credentials.from_service_account_info(json.loads(os.environ['GOOGLE_PLAY_SA_JSON']), scopes=['https://www.googleapis.com/auth/devstorage.read_only'])
    cred.refresh(gtr.Request()); H = {'Authorization': 'Bearer ' + cred.token}
    def listing(prefix):
        url = f'https://storage.googleapis.com/storage/v1/b/{bucket}/o?prefix=' + urllib.parse.quote(prefix)
        try: return [o['name'] for o in json.loads(fetch(url, H)).get('items', [])]
        except urllib.error.HTTPError as e: print('Google Play list', prefix.split('/')[1], e.code); G['error'] = 'list %d' % e.code; return []
    def get(name): return table(fetch(f'https://storage.googleapis.com/storage/v1/b/{bucket}/o/' + urllib.parse.quote(name, safe='') + '?alt=media', H))
    inst = [n for n in listing('stats/installs/installs_app.paintiano_') if n.endswith('_overview.csv')]
    ctry = [n for n in listing('stats/installs/installs_app.paintiano_') if n.endswith('_country.csv')]
    perf = [n for n in listing('stats/store_performance/store_performance_app.paintiano_') if n.endswith('_overview.csv')]
    print('Google Play files: installs', len(inst), 'country', len(ctry), 'store performance', len(perf))
    daily = defaultdict(dict)
    for n in inst:
        for x in get(n):
            d = x.get('Date'); daily[d].update({'installs': num(x.get('Daily User Installs') or x.get('Daily Device Installs')), 'uninstalls': num(x.get('Daily User Uninstalls') or x.get('Daily Device Uninstalls')),
                                                'install_events': num(x.get('Install events')), 'active_devices': num(x.get('Active Device Installs')), 'total_users': num(x.get('Total User Installs'))})
    for n in perf:
        for x in get(n):
            d = x.get('Date'); daily[d].update({'listing_visitors': num(x.get('Store listing visitors')), 'listing_acquisitions': num(x.get('Store listing acquisitions'))})
    terr = defaultdict(int); cday = defaultdict(int)
    for n in ctry:
        for x in get(n):
            c = num(x.get('Daily User Installs') or x.get('Daily Device Installs')); terr[x.get('Country') or '?'] += c
            if x.get('Date'): cday[(x.get('Date'), x.get('Country') or '?')] += c
    G['daily'] = [{'date': d, **v} for d, v in sorted(daily.items()) if d]; G['territories'] = dict(sorted(terr.items(), key=lambda kv: -kv[1])[:40])
    G['country_daily'] = [{'date': d, 'country': c, 'installs': n} for (d, c), n in sorted(cday.items()) if n]
    print('Google Play days', len(G['daily']))

for part in (app_store, app_store_sales, google_play):
    try: part()
    except Exception as e:
        print(part.__name__, 'failed', type(e).__name__, str(e)[:160])
        if part is app_store_sales: OUT['app_store']['sales_error'] = type(e).__name__
        else: OUT[part.__name__]['error'] = type(e).__name__

# ── encrypted out ──
from cryptography.hazmat.primitives import serialization, hashes
from cryptography.hazmat.primitives.asymmetric import padding
from cryptography.hazmat.primitives.ciphers.aead import AESGCM
pub = serialization.load_pem_public_key(open(os.path.join(HERE, 'pub.pem'), 'rb').read())
key = AESGCM.generate_key(256); nonce = os.urandom(12); ct = AESGCM(key).encrypt(nonce, json.dumps(OUT, separators=(',', ':')).encode(), None)
ek = pub.encrypt(key, padding.OAEP(mgf=padding.MGF1(hashes.SHA256()), algorithm=hashes.SHA256(), label=None))
blob = base64.b64encode(json.dumps({'k': base64.b64encode(ek).decode(), 'n': base64.b64encode(nonce).decode(), 'c': base64.b64encode(ct).decode()}).encode()).decode()
# In groups of three: the log masks secrets and run inputs (4+ characters), and a chance match inside the blob would break it.
spaced = ' '.join(blob[i:i + 3] for i in range(0, len(blob), 3))
print('\nPFSTATS-BEGIN'); [print(spaced[i:i + 3200]) for i in range(0, len(spaced), 3200)]; print('PFSTATS-END')
