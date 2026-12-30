#!/usr/bin/env python3
"""Turn on Associated Domains for app.paintiano and app.paintiano.beta, so paintiano.app/play links can open in the app
(universal links). Only adds the capability; nothing else is changed. Then lists the App Store profiles of each identifier."""
import os, sys, json
HERE = os.path.dirname(os.path.abspath(__file__))
exec(compile(open(os.path.join(HERE, 'asc.py'), encoding='utf-8').read().split("\nNOTES = {")[0], 'asc_head', 'exec'))
for ident in ('app.paintiano', 'app.paintiano.beta'):
    step('bundle id ' + ident)
    s, j = call('GET', '/v1/bundleIds?filter[identifier]=' + ident + '&limit=5')
    ids = [d for d in j.get('data', []) if d['attributes'].get('identifier') == ident]
    if not ids: print('not found'); continue
    bid = ids[0]['id']
    s, j = call('GET', f'/v1/bundleIds/{bid}/bundleIdCapabilities?limit=50')
    caps = [d['attributes'].get('capabilityType') for d in j.get('data', [])]
    print('capabilities', caps)
    if 'ASSOCIATED_DOMAINS' in caps: print('Associated Domains already on')
    else:
        s, r = call('POST', '/v1/bundleIdCapabilities', {'data': {'type': 'bundleIdCapabilities', 'attributes': {'capabilityType': 'ASSOCIATED_DOMAINS'},
                    'relationships': {'bundleId': {'data': {'type': 'bundleIds', 'id': bid}}}}})
        print('add Associated Domains', s, '' if s in (200, 201) else errs(r))
    s, j = call('GET', f'/v1/bundleIds/{bid}/profiles?limit=20')
    for d in j.get('data', []): a = d['attributes']; print('profile', a.get('name'), a.get('profileType'), a.get('profileState'), a.get('expirationDate'))
