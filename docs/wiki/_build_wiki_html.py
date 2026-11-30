#!/usr/bin/env python3
"""Build wiki.html — self-contained searchable wiki from docs/wiki/*.md.
Zero-dep. Re-run after adding pages: python3 build_wiki_html.py"""
import os, re, glob, html, json

BASE = os.path.dirname(os.path.abspath(__file__))

def parse_page(path):
    rel = os.path.relpath(path, BASE)[:-3]
    text = open(path, encoding='utf-8').read()
    meta = {}
    m = re.match(r'^---\n(.*?)\n---\n', text, re.S)
    if m:
        for line in m.group(1).splitlines():
            if ':' in line:
                k, v = line.split(':', 1)
                meta[k.strip()] = v.strip().strip('[]').replace('"','')
        text = text[m.end():]
    title = meta.get('title') or rel.rsplit('/',1)[-1]
    # The template renders <h1>${p.title}</h1> from frontmatter. Drop the
    # leading markdown H1 when it repeats that title (no doubled headings).
    first_h1 = re.match(r'^\s*#\s+(.+?)\s*\n', text)
    if first_h1 and first_h1.group(1).strip().lower() == title.strip().lower():
        text = text[first_h1.end():]
    tags = [t for t in re.split(r'[,\s]+', meta.get('tags','')) if t]
    return {'id': rel, 'title': title, 'tags': tags,
            'type': meta.get('type',''), 'updated': meta.get('updated',''),
            'body': text.strip()}

def md2html(body, all_ids):
    out, in_code, code = [], False, []
    for line in body.splitlines():
        if line.startswith('```'):
            if in_code:
                out.append('<pre><code>'+html.escape('\n'.join(code))+'</code></pre>'); code=[]
            in_code = not in_code
            continue
        if in_code: code.append(line); continue
        if line.startswith('|') and line.rstrip().endswith('|'):
            out.append('<table>'+md_inline(line, all_ids)+'</table>'); continue
        if re.match(r'^#{1,3} ', line):
            n = len(line)-len(line.lstrip('#'))
            out.append(f'<h{n}>'+md_inline(line[n+1:], all_ids)+f'</h{n}>'); continue
        if line.strip() == '---':
            out.append('<hr>'); continue
        if line.startswith('> '):
            out.append('<blockquote>'+md_inline(line[2:], all_ids)+'</blockquote>'); continue
        m = re.match(r'^(\s*)- (.*)', line)
        if m: out.append(f'<li class="d{len(m.group(1))//2}">'+md_inline(m.group(2), all_ids)+'</li>'); continue
        m = re.match(r'^\s*\d+\. (.*)', line)
        if m: out.append('<li class="ol">'+md_inline(m.group(1), all_ids)+'</li>'); continue
        if not line.strip(): continue
        out.append('<p>'+md_inline(line, all_ids)+'</p>')
    # wrap consecutive <li> in a single <ul>
    res, open_ul = [], False
    for el in out:
        if el.startswith('<li'):
            if not open_ul: res.append('<ul>'); open_ul = True
            res.append(el)
        else:
            if open_ul: res.append('</ul>'); open_ul = False
            res.append(el)
    if open_ul: res.append('</ul>')
    return '\n'.join(res)

def md_inline(s, all_ids):
    s = html.escape(s)
    s = re.sub(r'`([^`]+)`', r'<code>\1</code>', s)
    s = re.sub(r'\*\*([^*]+)\*\*', r'<b>\1</b>', s)
    # bundled diagram links [label](assets/<key>.html) -> in-page blob opener
    def diag(m):
        key = DIAG_KEYS.get(m.group(2))
        if key: return f'<a class="diag" data-diag="{key}" href="#">{m.group(1)}</a>'
        return f'<a href="{m.group(2)}" target="_blank" rel="noopener">{m.group(1)}</a>'
    s = re.sub(r'\[([^\]]+)\]\(([^)]+)\)', diag, s)
    def link(m):
        target = m.group(1).split('|')[0].strip().lower()
        label = m.group(1).split('|')[1].strip() if '|' in m.group(1) else m.group(1)
        if target in all_ids: return f'<a class="wl" data-page="{target}">{label}</a>'
        return label
    s = re.sub(r'\[\[([^\]]+)\]\]', link, s)
    return s

# bundled diagrams: key -> (filename, html content) for in-page blob opening
DIAG_FILES = {'factory-kit-architecture-v6.html': 'overview',
              'c4-all-in-one.html': 'c4',
              'design-to-ui.html': 'design-to-ui',
              'standard-circle.html': 'standard-circle',
              'fix-resume.html': 'fix-resume',
              'hospital.html': 'hospital',
              'pr-review-gate.html': 'pr-review-gate',
              'cli-preflight.html': 'cli-preflight',
              'eval-all.html': 'eval-all',
              'install.html': 'install'}
DIAGRAMS = {}
for fn, key in DIAG_FILES.items():
    fp = os.path.join(BASE, 'assets', fn)
    if os.path.exists(fp):
        DIAGRAMS[key] = open(fp, encoding='utf-8').read()
DIAG_KEYS = {f'assets/{fn}': key for fn, key in DIAG_FILES.items() if key in DIAGRAMS}

pages = [parse_page(p) for p in sorted(glob.glob(BASE+'/**/*.md', recursive=True))]
pages = [p for p in pages if not p['id'].startswith('_archive')]
ids = {os.path.basename(p['id']).lower(): p for p in pages}
def canon(p): return os.path.basename(p['id']).lower()

# group pages like index.md: by top-level dir of first H2 in index, fallback dir
groups = {}
for p in pages:
    cid = canon(p)
    if cid in ('index','log','schema'): continue
    d = p['id'].split('/')[0] if '/' in p['id'] else 'meta'
    g = {'concepts':'Concepts','entities':'Entities','comparisons':'Comparisons','queries':'Queries'}.get(d,d.title())
    groups.setdefault(g, []).append(p)

data = []
for p in pages:
    body_h = md2html(p['body'], set(ids.keys()) - {canon(p)})
    data.append({'id': canon(p), 'title': p['title'], 'tags': p['tags'],
                 'group': next((g for g,ps in groups.items() if p in ps), 'Meta'),
                 'html': body_h})

nav = ''
for g in groups:
    nav += f'<div class="grp">{g}</div>'
    for p in groups[g]:
        nav += f'<div class="item" data-page="{canon(p)}">{p["title"]}</div>'

TEMPLATE = open(os.path.join(BASE,'_template.html'), encoding='utf-8').read()
out = (TEMPLATE
       .replace('/*__NAV__*/', nav)
       .replace('/*__DATA__*/', json.dumps(data, ensure_ascii=False))
       .replace('/*__DIAGRAMS__*/', json.dumps(DIAGRAMS, ensure_ascii=False).replace('</', '<\\/')))
open(os.path.join(BASE,'wiki.html'),'w',encoding='utf-8').write(out)
print(f'wiki.html: {len(out)//1024} KB, {len(pages)} pages, groups: {list(groups)}')
