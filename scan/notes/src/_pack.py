# Pack notes sections into A4 pages.
# Input: scan/notes/src/<name>.secs.html  (meta line, <!--title-->...<!--/title-->, blocks separated by <!--@-->,
#        optional <!--@break--> to force a new page)
# Output: scan/notes/src/<name>.html (pages), then run build_notes.py <name>
import re, sys, asyncio, subprocess
D = '/home/claude/whybiology-site/scan/notes'
name = sys.argv[1]
raw = open(f'{D}/src/{name}.secs.html').read()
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
