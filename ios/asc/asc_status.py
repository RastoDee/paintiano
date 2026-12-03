#!/usr/bin/env python3
"""Read-only: where the App Store versions and their review submissions stand. Changes nothing.
The line starting with STATUS is for a quick look: the version PF_VER (default 1.3), its state and release type."""
import os, sys, json
HERE = os.path.dirname(os.path.abspath(__file__))
exec(compile(open(os.path.join(HERE, 'asc.py'), encoding='utf-8').read().split("\nNOTES = {")[0], 'asc_head', 'exec'))
VER = os.environ.get('PF_VER', '1.3')
step('app'); s, j = call('GET', '/v1/apps?filter[bundleId]=' + BUNDLE); app = [d for d in j['data'] if d['attributes'].get('bundleId') == BUNDLE][0]['id']
s, j = call('GET', f'/v1/apps/{app}/appStoreVersions?filter[platform]=IOS&limit=4')
want = None
for d in j.get('data', []):
    a = d['attributes']; print('version', a.get('versionString'), a.get('appStoreState'), '| release', a.get('releaseType'), '| created', (a.get('createdDate') or '')[:16])
    if a.get('versionString') == VER: want = d
s, j = call('GET', f'/v1/reviewSubmissions?filter[app]={app}&filter[platform]=IOS&limit=4')
for d in j.get('data', []): a = d['attributes']; print('submission', d['id'][:8], a.get('state'), a.get('submittedDate'))
if want:
    a = want['attributes']; s, b = call('GET', f"/v1/appStoreVersions/{want['id']}/build"); bld = (b.get('data') or {}).get('attributes', {}).get('version')
    print(f"STATUS {VER} {a.get('appStoreState')} build={bld} release={a.get('releaseType')}")
else: print('STATUS', VER, 'NOT_FOUND')
# the newest builds of both apps (Paintiano and Paintiano Beta): processing, TestFlight state — read only
for bid in (BUNDLE, 'app.paintiano.beta'):
    s, j = call('GET', '/v1/apps?filter[bundleId]=' + bid); ap = [d for d in j.get('data', []) if d['attributes'].get('bundleId') == bid]
    if not ap: print('BUILDS', bid, 'no app'); continue
    s, j = call('GET', f"/v1/builds?filter[app]={ap[0]['id']}&sort=-uploadedDate&limit=3&include=preReleaseVersion,buildBetaDetail")
    inc = {(x['type'], x['id']): x['attributes'] for x in j.get('included', [])}
    for d in j.get('data', []):
        a = d['attributes']; r = d.get('relationships', {})
        pv = inc.get(('preReleaseVersions', ((r.get('preReleaseVersion') or {}).get('data') or {}).get('id')), {})
        bd = inc.get(('buildBetaDetails', ((r.get('buildBetaDetail') or {}).get('data') or {}).get('id')), {})
        print('BUILDS', bid, pv.get('version'), '(' + str(a.get('version')) + ')', a.get('processingState'), '| uploaded', (a.get('uploadedDate') or '')[:16], '| expired', a.get('expired'),
              '| internal', bd.get('internalBuildState'), '| external', bd.get('externalBuildState'), '| encryption', a.get('usesNonExemptEncryption'))
