#!/usr/bin/env python3
"""Google Play Console through its API (the service account in GOOGLE_PLAY_SA_JSON).
  play.py check     what Google has for the app: the tracks, the listings, the products
  play.py listing   the texts, the screenshots, the feature graphic and the icon from android/play → the store listing (all languages)
  play.py upload F  a release bundle (.aab) → the internal testing track
  play.py prod VC   that bundle → production, prepared but not sent to review
  play.py send      everything prepared → Google's review
  play.py release VC  that bundle → production and Google's review at once (only on the owner's word)
Every change goes through one "edit", committed at the end; a failure leaves the console as it was."""
import os, sys, json, time, glob, urllib.request, urllib.error, urllib.parse
import jwt   # pyjwt + cryptography

HERE = os.path.dirname(os.path.abspath(__file__))
PKG = os.environ.get('GOOGLE_PLAY_PACKAGE', 'app.paintiano')
API = 'https://androidpublisher.googleapis.com/androidpublisher/v3/applications/' + PKG
UP = 'https://androidpublisher.googleapis.com/upload/androidpublisher/v3/applications/' + PKG
def _ver():
    # the version name the testers see is the one the app is built with (android/app/build.gradle), so a release is never named after another version
    import re
    try: return re.search(r'versionName\s+"([^"]+)"', open(os.path.join(HERE, '..', 'app', 'build.gradle')).read()).group(1)
    except Exception: return '1.0'
VER = _ver()
def NOTES():
    # What's New of this version (android/play/notes/<language>.txt), shown with the release on every track
    return [{'language': os.path.basename(f)[:-4], 'text': open(f, encoding='utf-8').read().strip()} for f in sorted(glob.glob(os.path.join(HERE, 'notes', '*.txt')))]

def token():
    sa = json.loads(os.environ['GOOGLE_PLAY_SA_JSON']); now = int(time.time())
    a = jwt.encode({'iss': sa['client_email'], 'scope': 'https://www.googleapis.com/auth/androidpublisher', 'aud': 'https://oauth2.googleapis.com/token', 'iat': now, 'exp': now + 3000}, sa['private_key'], algorithm='RS256')
    body = ('grant_type=urn%3Aietf%3Aparams%3Aoauth%3Agrant-type%3Ajwt-bearer&assertion=' + a).encode()
    with urllib.request.urlopen(urllib.request.Request('https://oauth2.googleapis.com/token', data=body, headers={'Content-Type': 'application/x-www-form-urlencoded'})) as r:
        print('service account:', sa['client_email']); return json.load(r)['access_token']
TOK = None
def call(method, url, body=None, raw=None, ctype='application/json', ok=(200, 201, 204)):
    global TOK
    if TOK is None: TOK = token()
    data = raw if raw is not None else (json.dumps(body).encode() if body is not None else None)
    req = urllib.request.Request(url, data=data, method=method, headers={'Authorization': 'Bearer ' + TOK, 'Content-Type': ctype})
    try:
        with urllib.request.urlopen(req, timeout=300) as r: t = r.read().decode() or '{}'; return r.status, json.loads(t)
    except urllib.error.HTTPError as e:
        t = e.read().decode()[:600]
        try: j = json.loads(t)
        except Exception: j = {'raw': t}
        return e.code, j
def must(s, j, what):
    if s not in (200, 201, 204): print('FAILED', what, s, json.dumps(j)[:500]); sys.exit(2)
    return j
def step(t): print('\n==', t)

def check():
    step('edit'); s, j = call('POST', API + '/edits', {}); must(s, j, 'edit'); eid = j['id']
    step('tracks'); s, j = call('GET', f'{API}/edits/{eid}/tracks'); must(s, j, 'tracks')
    for t in j.get('tracks', []): print(t['track'], [(r.get('name'), r.get('status'), r.get('versionCodes')) for r in t.get('releases', [])])
    step('listings'); s, j = call('GET', f'{API}/edits/{eid}/listings'); must(s, j, 'listings')
    for l in j.get('listings', []): print(l['language'], '|', l.get('title'), '|', len(l.get('fullDescription', '')))
    call('DELETE', f'{API}/edits/{eid}')
    step('one-time products'); s, j = call('GET', f'{API}/oneTimeProducts'); print(s, [(p.get('productId'), [o.get('state') for o in p.get('purchaseOptions', [])]) for p in j.get('oneTimeProducts', [])] if s == 200 else json.dumps(j)[:300])
    if s == 200:   # what each product costs (a few regions)
        for p in j.get('oneTimeProducts', []):
            for o in p.get('purchaseOptions', []):
                rp = {c.get('regionCode'): c.get('price', {}) for c in o.get('regionalPricingAndAvailabilityConfigs', [])}
                print('PRICES', p.get('productId'), o.get('purchaseOptionId'), ' '.join(f"{r}={v.get('units','0')}.{str(v.get('nanos',0)).rjust(9,'0')[:2]} {v.get('currencyCode','')}" for r, v in rp.items() if r in ('SK','CZ','DE','AT','US','GB','PL','HU','BR','IN','JP')), '| regions:', len(rp))
    step('voided purchases'); s, j = call('GET', f'{API}/purchases/voidedpurchases?type=0'); print(s, json.dumps(j)[:200])
    step('public store page')
    try:
        with urllib.request.urlopen(urllib.request.Request(f'https://play.google.com/store/apps/details?id={PKG}&hl=en', headers={'User-Agent': 'Mozilla/5.0'}), timeout=60) as r: code = r.status
    except urllib.error.HTTPError as e: code = e.code
    except Exception as e: code = 'error ' + str(e)[:80]
    print('PUBLIC PAGE', code, '(200 = Paintiano is public in Google Play, 404 = not yet)')

def listing():
    step('edit'); s, j = call('POST', API + '/edits', {}); must(s, j, 'edit'); eid = j['id']
    langs = sorted(os.listdir(os.path.join(HERE, 'listing')))
    for lang in langs:
        r = lambda f: open(os.path.join(HERE, 'listing', lang, f + '.txt'), encoding='utf-8').read().strip()
        s, j = call('PUT', f'{API}/edits/{eid}/listings/{lang}', {'language': lang, 'title': r('title'), 'shortDescription': r('short'), 'fullDescription': r('full')}); must(s, j, 'listing ' + lang)
        def images(kind, files, ctype):
            call('DELETE', f'{API}/edits/{eid}/listings/{lang}/{kind}')
            for f in files:
                s, j = call('POST', f'{UP}/edits/{eid}/listings/{lang}/{kind}?uploadType=media', raw=open(f, 'rb').read(), ctype=ctype); must(s, j, f'{kind} {lang} {os.path.basename(f)}')
        images('phoneScreenshots', sorted(glob.glob(os.path.join(HERE, 'screenshots', lang, '*.jpg'))), 'image/jpeg')
        images('featureGraphic', [os.path.join(HERE, 'feature-graphic.png')], 'image/png')
        images('icon', [os.path.join(HERE, 'icon.png')], 'image/png')
        print('listing', lang, 'ok')
    step('details'); s, j = call('PUT', f'{API}/edits/{eid}/details', {'defaultLanguage': 'en-US', 'contactEmail': 'hello@paintiano.app', 'contactWebsite': 'https://paintiano.app'}); print('details', s, '' if s == 200 else json.dumps(j)[:300])
    step('commit'); s, j = call('POST', f'{API}/edits/{eid}:commit'); must(s, j, 'commit'); print('committed')

def upload(path):
    # the bundle → a release on the internal testing track; rolled out to the testers at once ('completed'), as a draft only if Google refuses that
    data = open(path, 'rb').read()
    for status in ([os.environ['PF_RELEASE_STATUS']] if os.environ.get('PF_RELEASE_STATUS') else ['completed', 'draft']):
        step('edit'); s, j = call('POST', API + '/edits', {}); must(s, j, 'edit'); eid = j['id']
        step('bundle'); s, j = call('POST', f'{UP}/edits/{eid}/bundles?uploadType=media', raw=data, ctype='application/octet-stream'); must(s, j, 'bundle'); vc = j['versionCode']; print('versionCode', vc)
        step('internal track, ' + status); s, j = call('PUT', f'{API}/edits/{eid}/tracks/internal', {'track': 'internal', 'releases': [{'name': f"{VER} ({vc})", 'versionCodes': [str(vc)], 'status': status, 'releaseNotes': NOTES()}]})
        print('track', s, '' if s == 200 else json.dumps(j)[:300])
        if s != 200: continue
        step('commit'); s, j = call('POST', f'{API}/edits/{eid}:commit'); print('commit', s, '' if s == 200 else json.dumps(j)[:300])
        if s == 200: print('committed: internal testing has', vc, 'as', status); return
    sys.exit(2)

def diag():
    def try_commit(eid, label):
        s, j = call('POST', f'{API}/edits/{eid}:validate'); print(label, 'validate', s, '' if s == 200 else json.dumps(j)[:400])
        s, j = call('POST', f'{API}/edits/{eid}:commit'); print(label, 'commit', s, '' if s == 200 else json.dumps(j)[:400])
        if s != 200:
            s, j = call('POST', f'{API}/edits/{eid}:commit?changesNotSentForReview=true'); print(label, 'commit (changesNotSentForReview)', s, '' if s == 200 else json.dumps(j)[:400])
        if s != 200: call('DELETE', f'{API}/edits/{eid}')
    step('voided purchases (financial permission)'); s, j = call('GET', f'{API}/purchases/voidedpurchases?type=0'); print(s, json.dumps(j)[:200])
    step('A: empty edit'); s, j = call('POST', API + '/edits', {}); must(s, j, 'edit'); try_commit(j['id'], 'A')
    step('B: en-US texts only'); s, j = call('POST', API + '/edits', {}); must(s, j, 'edit'); eid = j['id']
    r = lambda f: open(os.path.join(HERE, 'listing', 'en-US', f + '.txt'), encoding='utf-8').read().strip()
    s, j = call('PUT', f'{API}/edits/{eid}/listings/en-US', {'language': 'en-US', 'title': r('title'), 'shortDescription': r('short'), 'fullDescription': r('full')}); print('B put', s)
    try_commit(eid, 'B')
    step('C: contact details only'); s, j = call('POST', API + '/edits', {}); must(s, j, 'edit'); eid = j['id']
    s, j = call('GET', f'{API}/edits/{eid}/details'); print('C current details', s, json.dumps(j)[:300])
    s, j = call('PATCH', f'{API}/edits/{eid}/details', {'contactEmail': 'hello@paintiano.app', 'contactWebsite': 'https://paintiano.app'}); print('C patch', s, '' if s == 200 else json.dumps(j)[:300])
    try_commit(eid, 'C')

def closed(vc):
    # the bundle already in the library → a release in closed testing (track "alpha"), so Google runs its pre-launch report on real devices
    step('edit'); s, j = call('POST', API + '/edits', {}); must(s, j, 'edit'); eid = j['id']
    notes = [{'language': 'en-US', 'text': 'First test build'}]
    for status in ('completed', 'draft'):
        s, j = call('PUT', f'{API}/edits/{eid}/tracks/alpha', {'track': 'alpha', 'releases': [{'name': f'{VER} ({vc})', 'versionCodes': [str(vc)], 'status': status, 'releaseNotes': notes}]})
        print('alpha', status, s, '' if s == 200 else json.dumps(j)[:300])
        if s == 200:
            s2, j2 = call('POST', f'{API}/edits/{eid}:commit'); print('commit', s2, '' if s2 == 200 else json.dumps(j2)[:300])
            if s2 == 200: return
            s, j = call('POST', API + '/edits', {}); must(s, j, 'edit'); eid = j['id']
    sys.exit(2)

def prod(vc):
    # the bundle already in the library → the production track, prepared but NOT sent to Google's review (changesNotSentForReview);
    # sending is a separate step ("send") that is taken only on the owner's word
    step('edit'); s, j = call('POST', API + '/edits', {}); must(s, j, 'edit'); eid = j['id']
    step('countries of production'); s, j = call('GET', f'{API}/edits/{eid}/countryAvailability/production'); print(s, json.dumps(j)[:400])
    step('production release'); s, j = call('PUT', f'{API}/edits/{eid}/tracks/production', {'track': 'production', 'releases': [{'name': f'{VER} ({vc})', 'versionCodes': [str(vc)], 'status': 'completed', 'releaseNotes': NOTES()}]})
    print('production', s, '' if s == 200 else json.dumps(j)[:500])
    if s != 200: call('DELETE', f'{API}/edits/{eid}'); sys.exit(2)
    step('validate'); s, j = call('POST', f'{API}/edits/{eid}:validate'); print('validate', s, '' if s == 200 else json.dumps(j)[:600])
    step('commit, not sent for review'); s, j = call('POST', f'{API}/edits/{eid}:commit?changesNotSentForReview=true'); print('commit', s, '' if s == 200 else json.dumps(j)[:600])
    if s == 200: print('PREPARED: production has', vc, '- not sent to review'); return
    call('DELETE', f'{API}/edits/{eid}'); print('NOT PREPARED (nothing was sent)'); sys.exit(2)

def notes(vc):
    # What's New (android/play/notes) put on the internal testing release VC; nothing goes to review
    step('edit'); s, j = call('POST', API + '/edits', {}); must(s, j, 'edit'); eid = j['id']
    n = NOTES(); print('languages', [x['language'] for x in n])
    step('internal track'); s, j = call('PUT', f'{API}/edits/{eid}/tracks/internal', {'track': 'internal', 'releases': [{'name': f'{VER} ({vc})', 'versionCodes': [str(vc)], 'status': 'completed', 'releaseNotes': n}]})
    print('track', s, '' if s == 200 else json.dumps(j)[:500])
    if s != 200: call('DELETE', f'{API}/edits/{eid}'); sys.exit(2)
    step('commit'); s, j = call('POST', f'{API}/edits/{eid}:commit'); print('commit', s, '' if s == 200 else json.dumps(j)[:500])
    if s == 200: print('committed: internal testing', vc, "has What's New"); return
    call('DELETE', f'{API}/edits/{eid}'); sys.exit(2)

def send():
    # all changes prepared earlier go to Google's review (an empty edit committed without changesNotSentForReview)
    step('edit'); s, j = call('POST', API + '/edits', {}); must(s, j, 'edit'); eid = j['id']
    step('commit, sent for review'); s, j = call('POST', f'{API}/edits/{eid}:commit'); print('commit', s, '' if s == 200 else json.dumps(j)[:600])
    if s == 200: print('SENT for review'); return
    call('DELETE', f'{API}/edits/{eid}'); sys.exit(2)

def probe(vc):
    # read-only: may the service account release to production? (every edit is deleted, nothing is committed)
    step('A: empty edit, validate'); s, j = call('POST', API + '/edits', {}); must(s, j, 'edit'); eid = j['id']
    s, j = call('POST', f'{API}/edits/{eid}:validate'); print('A validate', s, '' if s == 200 else json.dumps(j)[:300]); call('DELETE', f'{API}/edits/{eid}')
    step('B: internal release, validate'); s, j = call('POST', API + '/edits', {}); must(s, j, 'edit'); eid = j['id']
    s, j = call('PUT', f'{API}/edits/{eid}/tracks/internal', {'track': 'internal', 'releases': [{'name': f'{VER} ({vc})', 'versionCodes': [str(vc)], 'status': 'completed'}]}); print('B put', s)
    s, j = call('POST', f'{API}/edits/{eid}:validate'); print('B validate', s, '' if s == 200 else json.dumps(j)[:300]); call('DELETE', f'{API}/edits/{eid}')
    step('C: production release, validate'); s, j = call('POST', API + '/edits', {}); must(s, j, 'edit'); eid = j['id']
    s, j = call('PUT', f'{API}/edits/{eid}/tracks/production', {'track': 'production', 'releases': [{'name': f'{VER} ({vc})', 'versionCodes': [str(vc)], 'status': 'completed'}]}); print('C put', s)
    s, j = call('POST', f'{API}/edits/{eid}:validate'); print('C validate', s, '' if s == 200 else json.dumps(j)[:300]); call('DELETE', f'{API}/edits/{eid}')

def release(vc):
    # the bundle already in the library → production, rolled out to everyone once Google approves it;
    # this app's changes go to Google's review at once on commit, so this runs only on the owner's word
    step('edit'); s, j = call('POST', API + '/edits', {}); must(s, j, 'edit'); eid = j['id']
    step('production release'); s, j = call('PUT', f'{API}/edits/{eid}/tracks/production', {'track': 'production', 'releases': [{'name': f'{VER} ({vc})', 'versionCodes': [str(vc)], 'status': 'completed', 'releaseNotes': NOTES()}]})
    print('production', s, '' if s == 200 else json.dumps(j)[:500])
    if s != 200: call('DELETE', f'{API}/edits/{eid}'); sys.exit(2)
    step('validate'); s, j = call('POST', f'{API}/edits/{eid}:validate'); print('validate', s, '' if s == 200 else json.dumps(j)[:600])
    if s != 200: call('DELETE', f'{API}/edits/{eid}'); sys.exit(2)
    step('commit, sent for review'); s, j = call('POST', f'{API}/edits/{eid}:commit'); print('commit', s, '' if s == 200 else json.dumps(j)[:600])
    if s == 200: print('SENT: production has', vc, 'and is with Google for review'); return
    call('DELETE', f'{API}/edits/{eid}'); sys.exit(2)

def shots():
    # the phone screenshots (android/play/screenshots/<lang>/*.jpg) and the banner (android/play/banner/<lang>.png, if there) → the store listing of every language; texts and icon stay as they are
    step('edit'); s, j = call('POST', API + '/edits', {}); must(s, j, 'edit'); eid = j['id']
    for lang in sorted(os.listdir(os.path.join(HERE, 'screenshots'))):
        files = sorted(glob.glob(os.path.join(HERE, 'screenshots', lang, '*.jpg')))
        call('DELETE', f'{API}/edits/{eid}/listings/{lang}/phoneScreenshots')
        for f in files:
            s, j = call('POST', f'{UP}/edits/{eid}/listings/{lang}/phoneScreenshots?uploadType=media', raw=open(f, 'rb').read(), ctype='image/jpeg'); must(s, j, f'screenshot {lang} {os.path.basename(f)}')
        print('screenshots', lang, len(files))
        fg = os.path.join(HERE, 'banner', lang + '.png')                    # the feature graphic (1024×500), when one is kept for this language
        if os.path.exists(fg):
            call('DELETE', f'{API}/edits/{eid}/listings/{lang}/featureGraphic')
            s, j = call('POST', f'{UP}/edits/{eid}/listings/{lang}/featureGraphic?uploadType=media', raw=open(fg, 'rb').read(), ctype='image/png'); must(s, j, f'banner {lang}')
            print('banner', lang)
    step('commit'); s, j = call('POST', f'{API}/edits/{eid}:commit'); must(s, j, 'commit'); print('committed: new screenshots sent to Google')

# Google Play prices of Pro and the AI pass set to the web's (Paddle's) prices — 4 Dec 2026.
# Every euro country gets 9,99 €; the countries with their own price on the web get that one; all other regions keep Google's.
WEB_PRICES = {'CZ': ('CZK', 249, 0), 'PL': ('PLN', 42, 990000000), 'HU': ('HUF', 3990, 0), 'GB': ('GBP', 8, 990000000),
              'US': ('USD', 9, 990000000), 'BR': ('BRL', 34, 900000000), 'IN': ('INR', 449, 0)}
# Europe's euro countries only; the African countries Google prices in euro (7,99 €) keep Google's price.
EURO_EU = set('AT BE BG CY DE EE ES FI FR GR HR IE IT LT LU LV MT NL PT SI SK MC SM VA AD ME XK'.split())
def gift():
    # The Christmas gift (Dec 2026, the owner's word): app.paintiano.gift, Pro + 12 months of AI for someone else, 19.99 EUR.
    # Made like the AI pass (bought again and again, used up by the app after each purchase); prices converted from 19.99 EUR
    # by Google, euro countries exactly 19.99. Listings in 9 languages. Idempotent; nothing goes to review.
    import copy
    sys.path.insert(0, HERE); from gift_texts import T
    PID = 'app.paintiano.gift'
    LANG = {'en-US': 'en', 'sk': 'sk', 'de-DE': 'de', 'fr-FR': 'fr', 'es-ES': 'es', 'pt-PT': 'pt', 'zh-CN': 'zhs', 'zh-TW': 'zht', 'ja-JP': 'ja'}
    step('the AI pass as the model'); s, ref = call('GET', f'{API}/oneTimeProducts/app.paintiano.aipass12m'); must(s, ref, 'aipass12m')
    print('keys', sorted(ref.keys())); rv = (ref.get('regionsVersion') or {}).get('version') or '2022/02'
    o = ref['purchaseOptions'][0]; print('option keys', sorted(o.keys()), '| regions', len(o.get('regionalPricingAndAvailabilityConfigs', [])))
    step('prices from 19.99 EUR'); s, cv = call('POST', f'{API}/pricing:convertRegionPrices', {'price': {'currencyCode': 'EUR', 'units': '19', 'nanos': 990000000}}); must(s, cv, 'convert')
    conv = {k: v.get('price') for k, v in (cv.get('convertedRegionPrices') or {}).items()}
    regs = []
    for c in o.get('regionalPricingAndAvailabilityConfigs', []):
        rc = c.get('regionCode'); cur = (c.get('price') or {}).get('currencyCode'); nc = copy.deepcopy(c)
        # twice the AI pass's own price there (Pro + AI = 2 x 9.99), a .98 ending made .99: the gift costs what Pro + AI cost
        pr = c.get('price') or {}; n = (int(pr.get('units', 0) or 0) * 1000000000 + int(pr.get('nanos', 0) or 0)) * 2
        if n % 1000000000 == 980000000: n += 10000000
        nc['price'] = {'currencyCode': cur, 'units': str(n // 1000000000), 'nanos': n % 1000000000}
        regs.append(nc)
    print('regions priced', len(regs), '| e.g.', [(r['regionCode'], r['price']) for r in regs if r['regionCode'] in ('SK', 'US', 'CZ', 'GB')])
    no = copy.deepcopy(o); no.pop('state', None); no['regionalPricingAndAvailabilityConfigs'] = regs
    body = {'packageName': PKG, 'productId': PID, 'listings': [{'languageCode': l, 'title': T[k][0], 'description': T[k][1]} for l, k in LANG.items()],
            'purchaseOptions': [no]}
    if ref.get('taxAndComplianceSettings'): body['taxAndComplianceSettings'] = ref['taxAndComplianceSettings']
    step('product'); s, j = call('PATCH', f'{API}/onetimeproducts/{PID}?allowMissing=true&updateMask=listings,purchaseOptions,taxAndComplianceSettings&regionsVersion.version={urllib.parse.quote(rv, safe="")}', body)
    print('save', s, '' if s == 200 else json.dumps(j)[:800])
    if s != 200: sys.exit(2)
    step('switch on'); s, j = call('POST', f'{API}/oneTimeProducts/{PID}/purchaseOptions:batchUpdateStates', {'requests': [{'activatePurchaseOptionRequest': {'packageName': PKG, 'productId': PID, 'purchaseOptionId': no.get('purchaseOptionId', 'buy')}}]})
    print('activate', s, '' if s == 200 else json.dumps(j)[:500])
    s, j = call('GET', f'{API}/oneTimeProducts/{PID}'); print('now', s, [(x.get('purchaseOptionId'), x.get('state')) for x in j.get('purchaseOptions', [])] if s == 200 else json.dumps(j)[:300])

def prices(go=False):
    for pid in ('app.paintiano.pro', 'app.paintiano.aipass12m'):
        step('prices ' + pid + (' (apply)' if go else ' (dry run)'))
        s, p = call('GET', f'{API}/oneTimeProducts/{pid}'); must(s, p, 'product ' + pid)
        ch = []
        for o in p.get('purchaseOptions', []):
            for c in o.get('regionalPricingAndAvailabilityConfigs', []):
                rc, pr = c.get('regionCode'), c.get('price') or {}
                cur = pr.get('currencyCode')
                want = WEB_PRICES.get(rc) or (('EUR', 9, 990000000) if cur == 'EUR' and rc in EURO_EU else None)
                if not want: continue
                if want[0] != cur: print('SKIP', rc, 'is priced in', cur, 'not', want[0]); continue
                old = (int(pr.get('units', 0) or 0), int(pr.get('nanos', 0) or 0))
                if old == (want[1], want[2]): continue
                ch.append(f"{rc} {old[0]}.{str(old[1]).rjust(9,'0')[:2]}→{want[1]}.{str(want[2]).rjust(9,'0')[:2]} {cur}")
                c['price'] = {'currencyCode': cur, 'units': str(want[1]), 'nanos': want[2]}
        print('changes', len(ch), ' | '.join(ch))
        if go and ch:
            rv = (p.get('regionsVersion') or {}).get('version') or '2022/02'
            print('regionsVersion', rv, '| keys', sorted(p.keys()))
            for k in ('regionsVersion',): p.pop(k, None)
            s, j = call('PATCH', f'{API}/onetimeproducts/{pid}?updateMask=purchaseOptions&regionsVersion.version={urllib.parse.quote(rv, safe="")}', p)
            must(s, j, 'patch ' + pid); print('saved', pid)

def certs(vc):
    # the SHA-256 of the certificates Google Play signs this app with (for /.well-known/assetlinks.json: links open in the app)
    step('generated apks ' + str(vc)); s, j = call('GET', f'{API}/generatedApks/{vc}'); print('status', s)
    for g in (j.get('generatedApks') or []): print('certificateSha256Hash', g.get('certificateSha256Hash'))
    if s != 200: print(json.dumps(j)[:600])

if __name__ == '__main__':
    m = sys.argv[1] if len(sys.argv) > 1 else 'check'
    if m == 'check': check()
    elif m == 'listing': listing()
    elif m == 'upload': upload(sys.argv[2])
    elif m == 'diag': diag()
    elif m == 'closed': closed(sys.argv[2])
    elif m == 'prod': prod(sys.argv[2])
    elif m == 'notes': notes(sys.argv[2])
    elif m == 'gift': gift()
    elif m == 'send': send()
    elif m == 'probe': probe(sys.argv[2])
    elif m == 'release': release(sys.argv[2])
    elif m == 'prices': prices(len(sys.argv) > 2 and sys.argv[2] == 'go')
    elif m == 'shots': shots()
    elif m == 'certs': certs(sys.argv[2])
    else: print(__doc__); sys.exit(1)
