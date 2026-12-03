# Pack notes sections into A4 pages.
# Input: scan/notes/src/<name>.secs.html  (meta line, <!--title-->...<!--/title-->, blocks separated by <!--@-->,
#        optional <!--@break--> to force a new page)
# Output: scan/notes/src/<name>.html (pages), then run build_notes.py <name>
import re, sys, asyncio, subprocess
D = '/home/claude/whybiology-site/scan/notes'
name = sys.argv[1]
raw = open(f'{D}/src/{name}.secs.html').read()
import json, html as _h
_data = json.load(open('/home/claude/whybiology-site/scan/data.json'))
_ch = next((c for c in _data['chapters'] if c['id'] == name), None)
def _short(q):
    q = q.split('\n')[0].strip()
    for pre in ['Which of the following ', 'Which one of the following ', 'Select the ', 'Identify the ', 'Choose the ']:
        if q.startswith(pre): q = q[len(pre)].upper() + q[len(pre)+1:]
    if len(q) > 95: q = q[:92].rsplit(' ', 1)[0] + '…'
    return q
def _asked(m):
    sid = m.group(1); ps = [p for p in _ch['pyqs'] if p['s'] == sid]
    if not ps: return ''
    order = lambda p: (0 if p['y'].startswith('Re') else 1, p['y'])
    ps = sorted(ps, key=lambda p: p['y'].replace('Re-NEET 2026', 'NEET 2026b'), reverse=True)
    rows = []
    for p in ps:
        y = p['y'].replace('NEET ', '')
        q = p['q']; ans = p['o'][p['a']]
        if q.startswith(('Match', 'Statement', 'Assertion', 'Given below')) or re.match(r'^([A-Ea-e]|[ivx]+)(,? ?(and )?([A-Ea-e]|[ivx]+))*( only| are true| are correct)?$', ans) or len(ans) > 70 or ans.startswith(('Both', 'A is', 'Statement')) or ans[:2] in ('A-', 'a-', 'i-') or ',' in ans and len(ans) < 14:
            line = f"{_h.escape(_short(q))} → {_h.escape(p['w'])}"
            if q.startswith(('Statement', 'Assertion')): line = _h.escape(p['w'])
        else:
            line = f"{_h.escape(_short(q))} → <b>{_h.escape(ans)}</b>"
        rows.append(f'<p><span class="yr">{y}</span>{line}</p>')
    n = len(ps)
    return f'<div class="asked"><h4>Asked in NEET{f" ({n} times)" if n > 1 else ""}</h4>' + ''.join(rows) + '</div>'
raw = re.sub(r'<!--asked:([\w.]+)-->', _asked, raw)
def _badge(m):
    n = len([p for p in _ch['pyqs'] if p['s'] == m.group(1)])
    return f'<span class="pyq{" hot" if n >= 4 else ""}">NEET ×{n}</span>' if n else '<span class="pyq none">Not asked yet</span>'
def _where(m):
    secs = _ch['sections']; cnt = [len([p for p in _ch['pyqs'] if p['s'] == x['id']]) for x in secs]
    tot = sum(cnt); mx = max(cnt) or 1; rows = len(secs); H = rows * 15 + 8
    top3 = sorted(zip(cnt, secs), key=lambda t: -t[0])[:3]; t3 = sum(c for c, _ in top3)
    bars = ''; txt = ''
    for i, (c, x) in enumerate(zip(cnt, secs)):
        y = 4 + i * 15; w = round(360 * c / mx)
        if c: bars += f'<rect class="ink {"wr" if c >= 4 else "wm"}" x="250" y="{y}" width="{w}" height="11" rx="3"/>'
        t = _h.escape(x['title']); t = t if len(t) <= 38 else t[:36] + '…'
        txt += f'<text class="lbl s" x="4" y="{y+10}">{x["num"]} {t}</text>'
        txt += f'<text class="lbl s{" r" if c >= 4 else ""}" x="{256 + w if c else 256}" y="{y+10}">{("×" + str(c)) if c else "not asked yet"}</text>'
    names = ', '.join(_h.escape(x['title'].split(':')[0].lower()) for _, x in top3)
    return (f'<section class="sec"><div class="sh"><span class="n" style="background:var(--ink)">★</span><h2>Where NEET asks from in this chapter'
            f'<small>{tot} questions in 11 papers · {names} give {t3} of them</small></h2></div>'
            f'<figure class="full" style="margin:1mm 0 0"><svg viewBox="0 0 700 {H}" role="img" aria-label="Number of NEET questions from each section"><g class="rough">{bars}</g>{txt}</svg></figure></section>')
raw = re.sub(r'<!--where-->', _where, raw)
raw = re.sub(r'<!--badge:([\w.]+)-->', _badge, raw)
meta = re.search(r'<!--meta[^>]*-->', raw).group(0)
tag = re.search(r'tag="([^"]+)"', meta).group(1)
title = re.search(r'<!--title-->(.*?)<!--/title-->', raw, re.S).group(1)
body = raw.split('<!--/title-->', 1)[1]
parts = re.split(r'(<!--@break-->|<!--@floatend-->|<!--@float-->|<!--@-->)', body)
blocks = []; brk = False; flt = False; floats = set(); late = set()
for p in parts:
    if p == '<!--@break-->': brk = True; continue
    if p == '<!--@float-->': flt = True; continue
    if p == '<!--@floatend-->': flt = True; late.add(len(blocks)); continue
    if p == '<!--@-->' or not p.strip(): continue
    if flt: floats.add(len(blocks))
    blocks.append((p.strip(), brk)); brk = False; flt = False
head = f'<div class="head"><span class="q">?</span><span class="pill">WHY<i>BIOLOGY</i></span><span class="tag">{tag}</span></div>'
FOOT1 = '<span><b>WhyBiology</b> · whybiology.netlify.app · YouTube @whybiology.medico · Instagram @why_biology</span>'
FOOTN = '<span><b>WhyBiology</b> · whybiology.netlify.app</span>'
FOOTL = '<span>Scan any NCERT line for its PYQs: <b>whybiology.netlify.app/scan</b></span>'
def page(inner, first, n, N, last):
    f = FOOT1 if first else (FOOTL if last else FOOTN)
    return f'<div class="page">\n {head}\n {title if first else ""}\n <div class="flowp">\n{inner}\n </div>\n <div class="foot">{f}<span>Page {n} / {N}</span></div>\n</div>\n'
def write(pages):
    N = len(pages)
    html = meta + '\n' + ''.join(page('\n'.join(b), i == 0, i + 1, N, i == N - 1) for i, b in enumerate(pages))
    open(f'{D}/src/{name}.html', 'w').write(html)
async def measure():
    from playwright.async_api import async_playwright
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome'); pg = await b.new_page(viewport={'width': 900, 'height': 1200})
        await pg.goto(f'http://localhost:8765/scan/notes/{name}.html'); await pg.wait_for_timeout(600)
        await pg.evaluate('document.fonts.ready'); await pg.emulate_media(media='print')
        r = await pg.evaluate("""(()=>{const ps=[...document.querySelectorAll('.page')];
          return ps.map(p=>{const f=p.querySelector('.flowp'), foot=p.querySelector('.foot');
            const top=f.getBoundingClientRect().top, avail=foot.getBoundingClientRect().top-top-4;
            return {avail, h:[...f.children].map(k=>k.getBoundingClientRect().height)}})})()""")
        await b.close(); return r
# pass 1: everything on one tall page per forced break to get heights; use page 1 with title and page 2 without title for avail
write([[blocks[0][0]], ['<div></div>'], [b for b, _ in blocks[1:]] or ['<div></div>']])
subprocess.run(['python3', '/home/claude/skel/build_notes.py', name], capture_output=True)
m = asyncio.run(measure())
avail1, availN = m[0]['avail'], m[1]['avail']
hs = m[0]['h'] + m[2]['h']
GAP = 13
pages = [[]]; used = 0; cap = avail1; useds = [0]
for i, ((b, brk), h) in enumerate(zip(blocks, hs)):
    if i in floats: continue
    need = h + (GAP if pages[-1] else 0)
    if pages[-1] and (brk or used + need > cap):
        pages.append([]); used = 0; cap = availN; need = h; useds.append(0)
    pages[-1].append(b); used += need; useds[-1] = used
for i in sorted(floats):
    b, h = blocks[i][0], hs[i]
    for k in (range(len(pages) - 1, -1, -1) if i in late else range(len(pages))):
        c = avail1 if k == 0 else availN
        if useds[k] + h + GAP <= c:
            pages[k].append(b); useds[k] += h + GAP; break
    else:
        pages.append([b]); useds.append(h)
write(pages)
r = subprocess.run(['python3', '/home/claude/skel/build_notes.py', name], capture_output=True, text=True)
print(r.stdout.strip()[-400:], r.stderr.strip()[-400:])
print('avail', round(avail1), round(availN), 'heights', [round(x) for x in hs])
print('pages', [len(p) for p in pages])
