#!/usr/bin/env python3
"""Read-only: the newest App Store versions, their state and build, and the review submissions. Changes nothing."""
import os, sys, json
HERE = os.path.dirname(os.path.abspath(__file__))
exec(compile(open(os.path.join(HERE, 'asc.py'), encoding='utf-8').read().split("\nNOTES = {")[0], 'asc_head', 'exec'))
step('app'); s, j = call('GET', '/v1/apps?filter[bundleId]=' + BUNDLE); app = [d for d in j['data'] if d['attributes'].get('bundleId') == BUNDLE][0]['id']
s, j = call('GET', f'/v1/apps/{app}/appStoreVersions?filter[platform]=IOS&limit=3&include=build')
bl = {d['id']: d['attributes'].get('version') for d in j.get('included', []) if d['type'] == 'builds'}
for d in j.get('data', []):
    b = ((d.get('relationships') or {}).get('build') or {}).get('data') or {}
    print('STATE version', d['attributes'].get('versionString'), d['attributes'].get('appStoreState'), '| build', bl.get(b.get('id')), '| release', d['attributes'].get('releaseType'))
s, j = call('GET', f'/v1/reviewSubmissions?filter[app]={app}&filter[platform]=IOS&limit=3')
for d in j.get('data', []): print('STATE submission', d['id'][:8], d['attributes'].get('state'), d['attributes'].get('submittedDate'))
