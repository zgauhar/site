#!/usr/bin/env python3
"""Translated calculator pages: one English page in, one page per app language out.

Each calculator page is offered in the languages its app ships in (GROUPS below). Pages that an
app's own generator already writes (<app>/tools/web/site_pages.py) are listed under `existing`
and only get linked; every other language is built here from the English page plus a
translation file.

  python3 tools/i18n_pages.py extract <group>        print the English strings of a group's page (JSON)
  python3 tools/i18n_pages.py missing <group> <lang> print strings not yet in tools/i18n/<group>/<lang>.json
  python3 tools/i18n_pages.py build [<group>...]     write the translated pages, then link every group
                                                      with hreflang (all pages, English included) and
                                                      add the new pages to sitemap.xml
  python3 tools/i18n_pages.py noindex                only re-apply tools/i18n/noindex.json (robots meta,
                                                      hreflang, sitemap, llms.txt) without rebuilding pages

Pages listed in tools/i18n/noindex.json stay published but are kept out of Google: they get a
noindex robots meta, other pages list them only as menu links (<link rel="x-lang-menu">, not
hreflang), llms.txt skips them, and sitemap.xml drops them after `drop_from_sitemap_after`.

Translation files: tools/i18n/<group>/<lang>.json = {"English text": "translation", ...}. Keys are
the exact English strings `extract` prints (HTML inside a block is kept: links, <strong>, <br>).
Run `build` again after any generator run or English edit: generators rewrite the English pages
without the extra hreflang links, and `build` stops on English strings that have no translation.

The language menu in site-chrome.js reads the hreflang links, so a page lists exactly the
languages it exists in.
"""
import html
import json
import os
import re
import sys
from html.parser import HTMLParser

SITE = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
I18N = os.path.join(SITE, 'tools', 'i18n')
BASE = 'https://www.mintwavestudio.com/'
# site-chrome.js version on multilingual pages (the language menu needs this or newer)
CHROME_VER = '20261227a'

# hreflang code, html lang, locale (Intl + og:locale), Google Play badge code, Play hl
LANG = {
    'en': ('en', 'en', 'en-US', 'en', 'en'),
    'de': ('de', 'de', 'de-DE', 'de', 'de'),
    'fr': ('fr', 'fr', 'fr-FR', 'fr', 'fr'),
    'es': ('es', 'es', 'es-ES', 'es', 'es'),
    'it': ('it', 'it', 'it-IT', 'it', 'it'),
    'nl': ('nl', 'nl', 'nl-NL', 'nl', 'nl'),
    'pl': ('pl', 'pl', 'pl-PL', 'pl', 'pl'),
    'pt': ('pt-BR', 'pt-BR', 'pt-BR', 'pt-br', 'pt-BR'),
    'pt-PT': ('pt-PT', 'pt-PT', 'pt-PT', 'pt-pt', 'pt-PT'),
    'tr': ('tr', 'tr', 'tr-TR', 'tr', 'tr'),
    'id': ('id', 'id', 'id-ID', 'id', 'id'),
    'cs': ('cs', 'cs', 'cs-CZ', 'cs', 'cs'),
    'hu': ('hu', 'hu', 'hu-HU', 'hu', 'hu'),
    'sv': ('sv', 'sv', 'sv-SE', 'sv', 'sv'),
    'da': ('da', 'da', 'da-DK', 'da', 'da'),
    'lt': ('lt', 'lt', 'lt-LT', 'lt', 'lt'),
    'fi': ('fi', 'fi', 'fi-FI', 'fi', 'fi'),
    'ja': ('ja', 'ja', 'ja-JP', 'ja', 'ja'),
    'ko': ('ko', 'ko', 'ko-KR', 'ko', 'ko'),
    'ru': ('ru', 'ru', 'ru-RU', 'ru', 'ru'),
}
# Folder per language (pt-PT shares pt/ with Brazilian Portuguese, slugs differ)
FOLDER = {k: ('pt' if k.startswith('pt') else k) for k in LANG}

GROUPS = json.load(open(os.path.join(I18N, 'groups.json'), encoding='utf-8'))
_NI = json.load(open(os.path.join(I18N, 'noindex.json'), encoding='utf-8'))
NOINDEX = set(_NI['pages'])
NOINDEX_SITEMAP_AFTER = _NI.get('drop_from_sitemap_after', '')
NOINDEX_SINCE = _NI.get('noindex_since', '2026-12-27')

BLOCK = {'p', 'li', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'td', 'th', 'label', 'button', 'option', 'figcaption',
         'summary', 'dt', 'dd', 'caption', 'legend', 'title', 'blockquote', 'div', 'span', 'a', 'small', 'strong',
         'em', 'b', 'output', 'section', 'article', 'header', 'footer', 'main', 'nav', 'aside', 'form', 'fieldset',
         'ul', 'ol', 'table', 'thead', 'tbody', 'tr', 'details', 'figure', 'dl', 'select', 'body', 'html', 'head'}
# Containers whose own text is never a unit (their children are)
CONTAINER = {'ul', 'ol', 'table', 'thead', 'tbody', 'tr', 'dl', 'select', 'body', 'html', 'head', 'section',
             'article', 'header', 'footer', 'main', 'nav', 'aside', 'form', 'fieldset', 'details', 'figure'}
INLINE = {'a', 'strong', 'em', 'b', 'i', 'code', 'abbr', 'span', 'br', 'sup', 'sub', 'small', 'kbd', 'time', 'mark', 'wbr'}
VOID = {'br', 'img', 'input', 'meta', 'link', 'hr', 'source', 'wbr', 'area', 'base', 'col', 'embed', 'param', 'track'}
SKIP = {'script', 'style', 'svg', 'noscript', 'template'}
ATTRS = {'alt', 'title', 'placeholder', 'aria-label'}
META_KEYS = {'description', 'og:title', 'og:description', 'twitter:title', 'twitter:description', 'og:image:alt',
             'twitter:image:alt'}
LD_KEYS = {'name', 'description', 'text', 'headline', 'alternateName', 'caption', 'abstract', 'keywords'}
LETTERS = re.compile(r'[^\W\d_]', re.U)


class Node:
    __slots__ = ('tag', 'attrs', 'start', 'inner', 'end', 'children', 'parent')

    def __init__(self, tag, attrs, start, inner, parent):
        self.tag, self.attrs, self.start, self.inner, self.parent = tag, attrs, start, inner, parent
        self.end = None
        self.children = []


class Tree(HTMLParser):
    """Element tree with character offsets into the source, enough to cut out inner HTML."""

    def __init__(self, src):
        super().__init__(convert_charrefs=False)
        self.src = src
        self.lines = [0]
        for m in re.finditer('\n', src):
            self.lines.append(m.end())
        self.root = Node('#root', {}, 0, 0, None)
        self.cur = self.root
        self.feed(src)
        self.close()

    def off(self):
        line, col = self.getpos()
        return self.lines[line - 1] + col

    def handle_starttag(self, tag, attrs):
        start = self.off()
        text = self.get_starttag_text()
        n = Node(tag, dict(attrs), start, start + len(text), self.cur)
        self.cur.children.append(n)
        if tag in VOID or text.endswith('/>'):
            n.end = n.inner
        else:
            self.cur = n

    def handle_endtag(self, tag):
        pos = self.off()
        n = self.cur
        while n is not self.root and n.tag != tag:
            n = n.parent
        if n is self.root:
            return
        c = self.cur
        while c is not n:  # implicitly closed elements
            c.end = pos
            c = c.parent
        n.end = pos
        self.cur = n.parent


def walk(n):
    yield n
    for c in n.children:
        yield from walk(c)


def inside(n, tags):
    p = n.parent
    while p:
        if p.tag in tags:
            return True
        p = p.parent
    return False


def is_inline(n):
    """Inline element whose whole subtree is inline (so it can sit inside a translated run)."""
    if n.tag not in INLINE:
        return False
    return all(is_inline(c) for c in n.children)


def text_units(src, tree):
    """(start, end, text) for every run of inline content with words in it, in document order.

    A run is the text and inline elements between two non-inline children of an element
    (or its start/end): a paragraph is one run; a label with an <input> in it has runs before
    and after the input.
    """
    units = []
    for n in walk(tree.root):
        if n.tag in SKIP or n.tag in VOID or n.end is None or (n.tag != '#root' and is_inline(n)
                                                              and n.parent and n.parent.tag != '#root'):
            continue
        if n.tag == '#root' or inside(n, SKIP):
            continue
        pos, run_start = n.inner, n.inner
        for c in n.children + [None]:
            if c is not None and is_inline(c):
                continue
            end = c.start if c is not None else n.end
            seg = src[run_start:end]
            if LETTERS.search(re.sub(r'<[^>]+>|&\w+;', '', seg)):
                lead = len(seg) - len(seg.lstrip())
                trail = len(seg.rstrip())
                units.append((run_start + lead, run_start + trail, seg.strip()))
            if c is not None:
                cend = c.end if c.end is not None else c.inner
                if c.tag not in VOID and c.end is not None:
                    cend = src.find('>', c.end) + 1
                run_start = cend
    return units


def loose_text(src, tree):
    return []


ATTR_RE = re.compile(r'(\s)(alt|title|placeholder|aria-label|content|value)="([^"]*)"')


def tag_strings(src, tree):
    """(start, end, text) of translatable attribute values."""
    out = []
    for n in walk(tree.root):
        if n.tag in ('#root',) or n.tag in SKIP:
            continue
        tag_src = src[n.start:n.inner]
        meta_key = n.attrs.get('name') or n.attrs.get('property')
        for m in ATTR_RE.finditer(tag_src):
            k, v = m.group(2), m.group(3)
            if k == 'content' and not (n.tag == 'meta' and meta_key in META_KEYS):
                continue
            if k == 'value' and not (n.tag == 'input' and n.attrs.get('type') in ('button', 'submit')):
                continue
            if not LETTERS.search(v):
                continue
            s = n.start + m.start(3)
            out.append((s, s + len(v), v))
    return out


def json_blocks(tree):
    return [n for n in walk(tree.root) if n.tag == 'script' and n.attrs.get('type') in ('application/ld+json', 'application/json') and n.end]


def json_strings(obj, ld, path=()):
    """Yield (path, value) for translatable strings."""
    if isinstance(obj, dict):
        for k, v in obj.items():
            if isinstance(v, str):
                if (ld and k in LD_KEYS) or (not ld and k not in ('locale',)):
                    if LETTERS.search(v):
                        yield path + (k,), v
            else:
                yield from json_strings(v, ld, path + (k,))
    elif isinstance(obj, list):
        for i, v in enumerate(obj):
            if isinstance(v, str):
                if LETTERS.search(v) and (not ld or (path and path[-1] in LD_KEYS)):
                    yield path + (i,), v
            else:
                yield from json_strings(v, ld, path + (i,))


def norm(s):
    return re.sub(r'\s+', ' ', s).strip()


def strings(src):
    tree = Tree(src)
    seen, out = set(), []

    def add(s):
        s = norm(s)
        if s and s not in seen:
            seen.add(s)
            out.append(s)
    for _, _, t in sorted(text_units(src, tree) + tag_strings(src, tree)):
        add(t)
    for n in json_blocks(tree):
        data = json.loads(src[n.inner:n.end])
        for _, v in json_strings(data, n.attrs.get('type') == 'application/ld+json'):
            add(v)
    return out, loose_text(src, tree)


# ---------------------------------------------------------------- build

def url_of(path):
    return BASE + path


def lang_paths(g):
    """lang -> site path for every language of a group (English, generator pages, our pages)."""
    paths = {'en': g['en']}
    paths.update(g.get('existing', {}))
    paths.update(g.get('slugs', {}))
    return paths


def all_links():
    """English path -> {lang: path} for every group, to point in-page links at same-language pages."""
    return {g['en']: lang_paths(g) for g in GROUPS.values()}


def translate_page(gname, g, lang, src, T):
    missing = []

    def tr(s):
        k = norm(s)
        if k in T:
            return T[k]
        missing.append(k)
        return s

    tree = Tree(src)
    edits = []  # (start, end, new)
    for s, e, t in text_units(src, tree):
        edits.append((s, e, tr(t)))
    for s, e, t in tag_strings(src, tree):
        edits.append((s, e, tr(t).replace('"', '&quot;')))  # same escaping as the source value
    path = g['slugs'][lang]
    hreflang, html_lang, locale, badge, hl = LANG[lang]
    for n in json_blocks(tree):
        raw = src[n.inner:n.end]
        data = json.loads(raw)
        ld = n.attrs.get('type') == 'application/ld+json'
        for p, v in list(json_strings(data, ld)):
            ref = data
            for k in p[:-1]:
                ref = ref[k]
            ref[p[-1]] = tr(v)
        data = fix_json(data, g['en'], path, hreflang, locale, ld)
        edits.append((n.inner, n.end, json.dumps(data, ensure_ascii=False)))
    if missing:
        return None, missing
    edits.sort()
    out, pos = [], 0
    for s, e, new in edits:
        if s < pos:
            continue
        out.append(src[pos:s])
        out.append(new)
        pos = e
    out.append(src[pos:])
    page = ''.join(out)
    return finish(page, g, lang, path, html_lang, locale, badge, hl), []


def fix_json(data, en_path, path, hreflang, locale, ld):
    def walkj(o):
        if isinstance(o, dict):
            for k, v in o.items():
                if isinstance(v, str):
                    if v.startswith(url_of(en_path)):
                        o[k] = url_of(path) + v[len(url_of(en_path)):]
                    elif k == 'inLanguage':
                        o[k] = hreflang
                    elif k == 'locale' and not ld:
                        o[k] = locale
                else:
                    walkj(v)
        elif isinstance(o, list):
            for v in o:
                walkj(v)
    walkj(data)
    return data


def finish(page, g, lang, path, html_lang, locale, badge, hl):
    depth = path.count('/')
    up = '../' * depth
    links = all_links()

    def rel(m):
        attr, q, val = m.group(1), m.group(2), m.group(3)
        if re.match(r'^(https?:|mailto:|tel:|data:|#|/|javascript:)', val) or val == '':
            return m.group(0)
        target, frag = (val.split('#', 1) + [''])[:2]
        target_file = target.split('?')[0]
        if target_file in links and lang in links[target_file] and os.path.exists(os.path.join(SITE, links[target_file][lang])):
            target = links[target_file][lang] + target[len(target_file):]
        if target.startswith('./'):
            target = target[2:]
        new = (up + target or './') + (('#' + frag) if frag else '')
        return f'{attr}={q}{new}{q}'
    page = re.sub(r'\b(href|src)=(["\'])([^"\']*)\2', rel, page)
    page = re.sub(r'<html lang="[^"]*"', f'<html lang="{html_lang}"', page, count=1)
    page = page.replace(f'href="{url_of(g["en"])}"', f'href="{url_of(path)}"')
    page = page.replace(f'content="{url_of(g["en"])}"', f'content="{url_of(path)}"')
    page = re.sub(r'<meta property="og:locale" content="[^"]*">', f'<meta property="og:locale" content="{locale.replace("-", "_")}">', page)
    page = page.replace('/badges/en_badge_web_generic.png', f'/badges/{badge}_badge_web_generic.png')
    page = re.sub(r'(play\.google\.com/store/apps/details\?id=[\w.]+)&amp;hl=en\b', rf'\1&amp;hl={hl}', page)
    page = re.sub(r'(play\.google\.com/store/apps/details\?id=[\w.]+)&hl=en\b', rf'\1&hl={hl}', page)
    return page


HREF_BLOCK = re.compile(r'(?:<link rel="(?:alternate" hreflang|x-lang-menu" data-lang)="[^"]*" href="[^"]*">\n?)+')


def link_group(g):
    paths = lang_paths(g)
    order = ['en'] + sorted(k for k in paths if k != 'en')
    # Indexable versions as hreflang; noindexed ones only as menu links Google doesn't read
    block = ''.join(
        f'<link rel="x-lang-menu" data-lang="{LANG[k][0]}" href="{url_of(paths[k])}">\n' if paths[k] in NOINDEX
        else f'<link rel="alternate" hreflang="{LANG[k][0]}" href="{url_of(paths[k])}">\n' for k in order)
    block += f'<link rel="alternate" hreflang="x-default" href="{url_of(paths["en"])}">\n'
    for k, p in paths.items():
        f = os.path.join(SITE, p)
        s = open(f, encoding='utf-8').read()
        if HREF_BLOCK.search(s):
            s2 = HREF_BLOCK.sub(lambda m: block, s, count=1)
        else:
            s2 = re.sub(r'(<link rel="canonical"[^>]*>\n)', lambda m: m.group(1) + block, s, count=1)
            if s2 == s:
                sys.exit(f'{p}: no canonical link to put hreflang after')
        s2 = re.sub(r'site-chrome\.js\?v=\w+', f'site-chrome.js?v={CHROME_VER}', s2)
        if s2 != s:
            open(f, 'w', encoding='utf-8', newline='\n').write(s2)


ROBOTS = re.compile(r'<meta name="robots"[^>]*>\n?')
NOINDEX_META = '<meta name="robots" content="noindex, follow" data-i18n-noindex>\n'


def robots(path):
    """Noindex meta on listed pages; take our marker off pages no longer listed."""
    f = os.path.join(SITE, path)
    if not os.path.exists(f):
        return
    s = open(f, encoding='utf-8').read()
    if path in NOINDEX:
        if NOINDEX_META in s:
            return
        s2 = ROBOTS.sub('', s)  # one robots meta, so nothing contradicts the noindex
        s2 = re.sub(r'(<link rel="canonical"[^>]*>\n)', lambda m: m.group(1) + NOINDEX_META, s2, count=1)
        if NOINDEX_META not in s2:
            sys.exit(f'{path}: no canonical link to put the noindex meta after')
    else:
        s2 = s.replace(NOINDEX_META, '')
    if s2 != s:
        open(f, 'w', encoding='utf-8', newline='\n').write(s2)


def sync_noindex_sitemaps(built_paths):
    """Noindexed pages live in sitemap-noindex.xml (lastmod = noindex_since) until drop_from_sitemap_after,
    so Google recrawls them soon and Search Console can report on them as one sitemap; then that file goes.
    sitemap.xml never lists them, and gets back any built page that has left the noindex list."""
    f = os.path.join(SITE, 'sitemap.xml')
    s = open(f, encoding='utf-8').read()
    s2 = s
    for p in NOINDEX:
        s2 = re.sub(r'  <url><loc>' + re.escape(url_of(p)) + r'</loc>.*?</url>\n', '', s2)
    add = ''.join(f'  <url><loc>{url_of(p)}</loc><lastmod>{TODAY}</lastmod></url>\n'
                  for p in sorted(built_paths) if p not in NOINDEX and f'<loc>{url_of(p)}</loc>' not in s2)
    if add:
        s2 = s2.replace('</urlset>', add + '</urlset>')
    if s2 != s:
        open(f, 'w', encoding='utf-8', newline='\n').write(s2)

    nf = os.path.join(SITE, 'sitemap-noindex.xml')
    rf = os.path.join(SITE, 'robots.txt')
    line = 'Sitemap: ' + url_of('sitemap-noindex.xml')
    robots_txt = open(rf, encoding='utf-8').read()
    keep = NOINDEX_SITEMAP_AFTER and TODAY < NOINDEX_SITEMAP_AFTER
    if keep:
        urls = ''.join(f'  <url><loc>{url_of(p)}</loc><lastmod>{NOINDEX_SINCE}</lastmod></url>\n'
                       for p in sorted(NOINDEX) if os.path.exists(os.path.join(SITE, p)))
        open(nf, 'w', encoding='utf-8', newline='\n').write(
            '<?xml version="1.0" encoding="UTF-8"?>\n'
            '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + urls + '</urlset>\n')
        if line not in robots_txt:
            main_line = 'Sitemap: ' + url_of('sitemap.xml')
            robots_txt = robots_txt.replace(main_line, main_line + '\n' + line) if main_line in robots_txt \
                else robots_txt.rstrip('\n') + '\n' + line + '\n'
            open(rf, 'w', encoding='utf-8', newline='\n').write(robots_txt)
    else:
        if os.path.exists(nf):
            os.remove(nf)
        if line in robots_txt:
            open(rf, 'w', encoding='utf-8', newline='\n').write(robots_txt.replace(line + '\n', '').replace(line, ''))


def apply_noindex():
    """Hreflang, robots meta, sitemap and llms.txt in line with tools/i18n/noindex.json."""
    for name in GROUPS:
        g = GROUPS[name]
        built = {k: p for k, p in g.get('slugs', {}).items() if os.path.exists(os.path.join(SITE, p))}
        link_group({**g, 'slugs': built})
        for p in lang_paths({**g, 'slugs': built}).values():
            robots(p)
    built = [p for name in GROUPS for k, p in GROUPS[name].get('slugs', {}).items()
             if os.path.exists(os.path.join(SITE, p))]
    sync_noindex_sitemaps(built)
    llms()


def sitemap(new_paths):
    f = os.path.join(SITE, 'sitemap.xml')
    s = open(f, encoding='utf-8').read()
    add = ''
    for p in new_paths:
        if p in NOINDEX:  # listed in sitemap-noindex.xml instead, see sync_noindex_sitemaps
            continue
        if f'<loc>{url_of(p)}</loc>' not in s:
            add += f'  <url><loc>{url_of(p)}</loc><lastmod>{TODAY}</lastmod></url>\n'
    if add:
        s = s.replace('</urlset>', add + '</urlset>')
        open(f, 'w', encoding='utf-8', newline='\n').write(s)


TODAY = __import__('datetime').date.today().isoformat()


NAMES = {'de': 'German', 'fr': 'French', 'es': 'Spanish', 'it': 'Italian', 'nl': 'Dutch', 'pl': 'Polish',
         'pt': 'Portuguese (Brazil)', 'pt-PT': 'Portuguese (Portugal)', 'tr': 'Turkish', 'id': 'Indonesian',
         'cs': 'Czech', 'hu': 'Hungarian', 'sv': 'Swedish', 'da': 'Danish', 'lt': 'Lithuanian', 'fi': 'Finnish',
         'ja': 'Japanese', 'ko': 'Korean', 'ru': 'Russian'}


def llms():
    """One line per translated page group (app pages, guides, calculators) in llms.txt (between i18n markers)."""
    f = os.path.join(SITE, 'llms.txt')
    s = open(f, encoding='utf-8').read()
    lines = ['<!-- i18n calculators -->', '## App pages, guides and calculators in other languages', '']
    for g in GROUPS.values():
        paths = {k: p for k, p in lang_paths(g).items()
                 if k != 'en' and p not in NOINDEX and os.path.exists(os.path.join(SITE, p))}
        if not paths:
            continue
        links = ', '.join(f'[{NAMES[k]}]({url_of(p)})' for k, p in sorted(paths.items(), key=lambda kv: NAMES[kv[0]]))
        lines.append(f'- {url_of(g["en"])} ({g["app"]}): {links}')
    lines.append('<!-- /i18n calculators -->')
    block = '\n'.join(lines)
    if '<!-- i18n calculators -->' in s:
        s = re.sub(r'<!-- i18n calculators -->.*?<!-- /i18n calculators -->', lambda m: block, s, flags=re.S)
    else:
        s = s.replace('\n## Policies', '\n' + block + '\n\n## Policies', 1) if '\n## Policies' in s else s.rstrip('\n') + '\n\n' + block + '\n'
    open(f, 'w', encoding='utf-8', newline='\n').write(s)


_POOL = {}


def pool(lang):
    """Every translation for a language across all groups: a string translated once is reused."""
    if lang not in _POOL:
        out = {}
        for gname in sorted(os.listdir(I18N)):
            f = os.path.join(I18N, gname, f'{lang}.json')
            if os.path.isfile(f):
                out.update({norm(k): v for k, v in json.load(open(f, encoding='utf-8')).items()})
        _POOL[lang] = out
    return _POOL[lang]


def load_t(gname, lang):
    """The group's own translations, falling back to the same English string translated elsewhere."""
    f = os.path.join(I18N, gname, f'{lang}.json')
    own = {norm(k): v for k, v in json.load(open(f, encoding='utf-8')).items()} if os.path.exists(f) else {}
    return {**pool(lang), **own}


def main():
    cmd = sys.argv[1] if len(sys.argv) > 1 else 'build'
    if cmd == 'extract':
        g = GROUPS[sys.argv[2]]
        s, loose = strings(open(os.path.join(SITE, g['en']), encoding='utf-8').read())
        print(json.dumps(s, ensure_ascii=False, indent=1))
        if loose:
            print('LOOSE TEXT (not extracted):', loose, file=sys.stderr)
        return
    if cmd == 'missing':
        g = GROUPS[sys.argv[2]]
        s, _ = strings(open(os.path.join(SITE, g['en']), encoding='utf-8').read())
        T = load_t(sys.argv[2], sys.argv[3])
        print(json.dumps([x for x in s if x not in T], ensure_ascii=False, indent=1))
        return
    if cmd == 'build':
        names = sys.argv[2:] or list(GROUPS)
        new, problems = [], []
        for name in names:
            g = GROUPS[name]
            src = open(os.path.join(SITE, g['en']), encoding='utf-8').read()
            for lang, path in g.get('slugs', {}).items():
                T = load_t(name, lang)
                page, missing = translate_page(name, g, lang, src, T)
                if missing:
                    problems.append(f'{name}/{lang}: {len(missing)} untranslated, e.g. {missing[0][:70]!r}')
                    continue
                out = os.path.join(SITE, path)
                os.makedirs(os.path.dirname(out), exist_ok=True)
                open(out, 'w', encoding='utf-8', newline='\n').write(page)
                new.append(path)
        sitemap(new)
        apply_noindex()  # every group (pages may exist from earlier builds): hreflang, robots, llms.txt
        print(f'built {len(new)} page(s)')
        for p in problems:
            print('SKIPPED', p)
        return
    if cmd == 'noindex':
        apply_noindex()
        print(f'noindex applied to {len(NOINDEX)} page(s); listed in sitemap-noindex.xml until {NOINDEX_SITEMAP_AFTER}')
        return
    sys.exit(__doc__)


if __name__ == '__main__':
    main()
