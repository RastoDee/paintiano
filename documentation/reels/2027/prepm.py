import re,base64,glob
s=open('/home/user/paintiano/src/paintiano/03-i18n.jsx',encoding='utf8').read()
b=re.search(r'SAMPLE_MIDI_B64_GYMNOPEDIE\s*=\s*["\']([^"\']+)',s)[1]
j=open(glob.glob('/home/user/paintiano/dist/assets/play-*.js')[0],encoding='utf8').read()
print(j.count(b))
for m in "m_auld2 m_birthday2 m_vals2".split(): open(f'{m}.js','w',encoding='utf8').write(j.replace(b,base64.b64encode(open(f'mid/{m}.mid','rb').read()).decode()))
