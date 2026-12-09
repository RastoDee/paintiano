#!/usr/bin/env python3
"""A TestFlight build that reached Apple but not the testers: shows its beta state and adds it to the app's internal
testing groups (PF_APP, default app.paintiano.beta; PF_BUILD = the build number). Answers export compliance with
"no non-exempt encryption" if it is still open. Sends nothing to App Review. Idempotent."""
import os, sys, json
HERE = os.path.dirname(os.path.abspath(__file__))
exec(compile(open(os.path.join(HERE, 'asc.py'), encoding='utf-8').read().split("\nNOTES = {")[0], 'asc_head', 'exec'))
APPID = os.environ.get('PF_APP', 'app.paintiano.beta'); WANT = os.environ['PF_BUILD']
step('app ' + APPID); s, j = call('GET', '/v1/apps?filter[bundleId]=' + APPID); app = [d for d in j['data'] if d['attributes'].get('bundleId') == APPID][0]['id']
s, j = call('GET', f'/v1/builds?filter[app]={app}&filter[version]={WANT}&limit=3'); bs = j.get('data', []) if s == 200 else []
if len(bs) != 1: print('build', WANT, 'found', len(bs), 'times - nothing changed'); sys.exit(2)
b = bs[0]; bid = b['id']; a = b['attributes']; print('build', a.get('version'), a.get('processingState'), '| encryption', a.get('usesNonExemptEncryption'))
s, j = call('GET', f'/v1/builds/{bid}/buildBetaDetail'); d = (j.get('data') or {}).get('attributes', {}) if s == 200 else {}
print('beta detail:', s, d.get('internalBuildState'), d.get('externalBuildState'), d.get('autoNotifyEnabled'))
if a.get('usesNonExemptEncryption') is None:
    s, r = call('PATCH', f'/v1/builds/{bid}', {'data': {'type': 'builds', 'id': bid, 'attributes': {'usesNonExemptEncryption': False}}}); print('encryption answered', s, '' if s == 200 else errs(r))
step('internal groups')
s, j = call('GET', f'/v1/apps/{app}/betaGroups?limit=20'); gs = j.get('data', []) if s == 200 else []
for g in gs:
    ga = g['attributes']; print('group', ga.get('name'), '| internal', ga.get('isInternalGroup'), '| all builds', ga.get('hasAccessToAllBuilds'))
    if not ga.get('isInternalGroup'): continue
    s, r = call('POST', f"/v1/betaGroups/{g['id']}/relationships/builds", {'data': [{'type': 'builds', 'id': bid}]}); print('  build added', s, '' if s in (200, 204) else errs(r))
step('after'); s, j = call('GET', f'/v1/builds/{bid}/buildBetaDetail'); d = (j.get('data') or {}).get('attributes', {}) if s == 200 else {}
print('beta detail:', d.get('internalBuildState'), d.get('externalBuildState'))
print('\nNothing was submitted for review.')
