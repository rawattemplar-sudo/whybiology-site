import re, sys, asyncio, os
D = '/home/claude/whybiology-site/scan/notes'
defs = open(f'{D}/_defs.html').read()
def build(name):
    src = open(f'{D}/src/{name}.html').read()
    m = re.search(r'<!--meta title="([^"]+)" tag="([^"]+)" pdf="([^"]+)"-->', src)
    title, tag, pdf = m.groups()
    html = f'''<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>{title} NEET Notes with PYQs | WhyBiology</title>
<link rel="canonical" href="https://whybiology.netlify.app/scan/notes/{name}">
<link rel="icon" href="/favicon.ico" sizes="48x48"><link rel="icon" href="/favicon.svg" type="image/svg+xml"><link rel="apple-touch-icon" href="/apple-touch-icon.png"><meta property="og:site_name" content="WhyBiology">
<meta name="description" content="Free NEET notes: {title} — hand-drawn diagrams, the why behind every NCERT section, and the PYQs asked from each.">
<link rel="stylesheet" href="notes.css"><script data-goatcounter="https://whybiology.goatcounter.com/count" async src="//gc.zgo.at/count.js"></script></head><body>
{defs}
<div class="bar"><a href="../">← PYQ Scanner</a><a class="dl" href="{pdf}" download>Download PDF</a></div>
{src}
<script>{{
const id = new URLSearchParams(location.search).get('only'), sec = id && document.getElementById(id);
if (sec){{
  document.documentElement.classList.add('embed');
  const defs = document.querySelector('body > svg'), box = document.createElement('div'); box.className = 'emb';
  box.append(sec); document.body.replaceChildren(defs, box);
  const send = () => parent.postMessage({{nh: Math.ceil(box.getBoundingClientRect().height) + 8, id}}, '*');
  new ResizeObserver(send).observe(box); addEventListener('load', send); send();
}}
}}</script>
</body></html>'''
    open(f'{D}/{name}.html', 'w').write(html)
    return pdf
async def render(names):
    from playwright.async_api import async_playwright
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome')
        pg = await b.new_page(viewport={'width': 900, 'height': 1200})
        for n in names:
            await pg.goto(f'http://localhost:8765/scan/notes/{n}.html'); await pg.wait_for_timeout(700)
            await pg.evaluate('document.fonts.ready')
            pdf = re.search(r'href="([^"]+\.pdf)"', open(f'{D}/{n}.html').read()).group(1)
            await pg.emulate_media(media='print')
            await pg.pdf(path=f'{D}/{pdf}', format='A4', print_background=True, prefer_css_page_size=True)
            for i, el in enumerate(await pg.query_selector_all('.page')):
                await el.screenshot(path=f'/home/claude/skel/notes_out/{n}_p{i+1}.png')
            # overflow check: content taller than page?
            ov = await pg.evaluate("[...document.querySelectorAll('.page')].map(p=>[p.scrollHeight,p.clientHeight, Math.max(...[...p.querySelectorAll('.sec')].map(s=>s.getBoundingClientRect().right))-p.getBoundingClientRect().right])")
            print(n, 'page heights (scroll, client, overflowX):', ov)
            await pg.emulate_media(media='screen')
        await b.close()
names = sys.argv[1:]
for n in names: build(n)
asyncio.run(render(names))
