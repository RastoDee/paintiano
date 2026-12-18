#!/usr/bin/env python3
"""weirder. – vekové hodnotenie 4+: všetky otázky „nie / žiadne“ jedným volaním. Nevypisuje tajné údaje."""
import sys, re
sys.path.insert(0, __file__.rsplit('/', 1)[0])
from asc_lib import call, errs, app_id
A = app_id()
st, j = call('GET', f'/v1/apps/{A}/appInfos?include=ageRatingDeclaration')
age = [d for d in j['included'] if d['type'] == 'ageRatingDeclarations'][0]; AID = age['id']
SKIP = {'ageRatingOverride', 'ageRatingOverrideV2', 'koreaAgeRatingOverride', 'kidsAgeBand', 'gracRatingClassificationNumber', 'developerAgeRatingInfoUrl'}
STR = {'sexualContentGraphicAndNudity', 'horrorOrFearThemes', 'violenceRealisticProlongedGraphicOrSadistic', 'matureOrSuggestiveThemes',
       'violenceCartoonOrFantasy', 'medicalOrTreatmentInformation', 'alcoholTobaccoOrDrugUseOrReferences', 'gamblingSimulated',
       'violenceRealistic', 'profanityOrCrudeHumor', 'contests', 'gunsOrOtherWeapons', 'sexualContentOrNudity'}
attrs = {k: ('NONE' if k in STR else False) for k in age['attributes'] if k not in SKIP}
for n in range(6):
    st, jj = call('PATCH', f'/v1/ageRatingDeclarations/{AID}', {'data': {'type': 'ageRatingDeclarations', 'id': AID, 'attributes': attrs}})
    if st == 200: print('AGE_OK', jj['data']['attributes'].get('ageRatingOverrideV2'), len(attrs)); break
    msg = errs(jj); print('AGE_TRY', n, msg[:600])
    flip = set(re.findall(r"attribute '(\w+)'\. Expected a STRING", msg)); flip2 = set(re.findall(r"attribute '(\w+)'\. Expected a BOOLEAN", msg))
    gone = set(re.findall(r"'(\w+)' is not (?:a valid|allowed|an allowed)", msg)) - flip - flip2
    for k in flip: attrs[k] = 'NONE'
    for k in flip2: attrs[k] = False
    if not (flip or flip2):
        for k in set(re.findall(r"attribute '(\w+)'", msg)): attrs.pop(k, None)
else: print('AGE_FAIL')
