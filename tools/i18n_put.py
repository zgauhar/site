#!/usr/bin/env python3
"""Save a translation as a list aligned with `i18n_pages.py extract <group>`.

  python3 tools/i18n_put.py <group> <lang> <file.json> [--like=<lang>]

<file.json> is a JSON array with one entry per string that `i18n_pages.py missing <group> <lang>` prints
(strings already translated on another page in that language are reused automatically), in the same order;
null keeps the English text (brand names, product names); an object {"part": "translation"} replaces
parts of the English string (long link lists). The result is merged into
tools/i18n/<group>/<lang>.json as {"English": "translation"}. Stops if the lengths differ or if an
entry loses or gains HTML tags compared with its English string.
"""
import json
import os
import re
import sys

sys.path.insert(0, os.path.dirname(__file__))
import i18n_pages as T  # noqa: E402

args = [a for a in sys.argv[1:] if not a.startswith('--like=')]
like = next((a.split('=', 1)[1] for a in sys.argv[1:] if a.startswith('--like=')), None)
group, lang, src = args[:3]
g = T.GROUPS[group]
en, _ = T.strings(open(os.path.join(T.SITE, g['en']), encoding='utf-8').read())
if like:  # --like=de: align with what `missing <group> de` printed before this group had any de file
    have = {}
    for gname in sorted(os.listdir(T.I18N)):
        f = os.path.join(T.I18N, gname, f'{like}.json')
        if gname != group and os.path.isfile(f):
            have.update({T.norm(k): v for k, v in json.load(open(f, encoding='utf-8')).items()})
else:
    have = T.load_t(group, lang)
en = [x for x in en if x not in have]
tr = json.load(open(src, encoding='utf-8'))
if len(tr) != len(en):
    sys.exit(f'{group}/{lang}: {len(tr)} entries for {len(en)} strings')
TAG = re.compile(r'</?([a-z]+)')
out_f = os.path.join(T.I18N, group, f'{lang}.json')
out = json.load(open(out_f, encoding='utf-8')) if os.path.exists(out_f) else {}
bad = []
for i, (e, t) in enumerate(zip(en, tr)):
    if t is None:
        t = e
    elif isinstance(t, dict):  # {"English part": "translated part", ...} applied to the English string
        x = e
        for a, b in t.items():
            if a not in x:
                bad.append(f'#{i}: {a!r} not in {e[:60]!r}')
            x = x.replace(a, b)
        t = x
    if sorted(TAG.findall(e)) != sorted(TAG.findall(t)):
        bad.append(f'#{i}: tags differ: {e[:60]!r} -> {t[:60]!r}')
    hrefs_e, hrefs_t = re.findall(r'href="([^"]*)"', e), re.findall(r'href="([^"]*)"', t)
    if sorted(hrefs_e) != sorted(hrefs_t):
        bad.append(f'#{i}: links differ: {hrefs_e} -> {hrefs_t}')
    out[e] = t
if bad:
    sys.exit('\n'.join(bad))
os.makedirs(os.path.dirname(out_f), exist_ok=True)
json.dump(out, open(out_f, 'w', encoding='utf-8'), ensure_ascii=False, indent=0)
print(f'{group}/{lang}: {len(en)} strings saved')
