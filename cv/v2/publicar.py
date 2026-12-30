"""natochi.cv/cv (cv/index.html) = the text of cv/v2/index.html in the look of cv/v2/plantilla.html."""
import hashlib, os, re
D = os.path.dirname(os.path.abspath(__file__)); CV = os.path.dirname(D)
rd = lambda p: open(p, encoding='utf-8').read()
t = rd(D + '/index.html').split('<main>')[1].split('</main>')[0]
def link(m):
    tag, name = m[1], m[2]
    href = re.search(r'href="([^"]*)"', tag)[1]
    logo = re.search(r'data-logo="([^".]*)', tag)
    t_ = ' class="t"' if re.search(r'class="[^"]*\bt\b', tag) else ''
    ic = ''
    if logo:
        assert os.path.exists(f'{CV}/tinta/{logo[1]}.png'), f'{logo[1]}: run logos-tinta.cjs'
        ic = f'<span class="lg" style="--l:url(/cv/tinta/{logo[1]}.png)" aria-hidden="true"></span>'
    ext = '' if href.startswith('mailto:') else ' target="_blank" rel="noopener"'
    a = f'<a{t_} href="{href}"{ext}>{name}</a>'
    return f'<span class="lw">{ic}{a}</span>' if ic else a   # the logo never stays alone at a line end
t = re.sub(r'<a ([^>]*)>(.*?)</a>', link, t, flags=re.S)
t = t.replace('<h1>', '<h1 class="name">')
for s in ('3% acceptance rate', '85 NPS', '170k+ USD', '3M+ USD', '250k+ USD'):   # the hand-marker strokes
    assert s in t, s
    t = t.replace(s, f'<span class="mark">{s}</span>', 1)
# one panel per twig of the tree; only the open one shows. The white cv keeps its own order.
PANELS = [('experience', ['Experience']), ('transition', ['Career transition into AI safety']), ('projects', ['Projects', 'Awards'])]
TITLE = {'Experience': 'Working experience'}
head, *secs = re.split(r'<h2>(.*?)</h2>', t)
secs = dict(zip(secs[::2], secs[1::2]))
assert set(secs) == {h for _, hs in PANELS for h in hs}, list(secs)
for id_, hs in PANELS:
    head += f'<div class="panel" id="p-{id_}">\n' + ''.join(f'<section>\n<h2>{TITLE.get(h, h)}</h2>{secs[h]}</section>\n' for h in hs) + '</div>\n\n'
v = hashlib.sha256(open(CV + '/tree.webp', 'rb').read()).hexdigest()[:8]
out = rd(D + '/plantilla.html').replace('{{V}}', v).replace('{{CONTENIDO}}', head.strip())
open(CV + '/index.html', 'w', encoding='utf-8').write(out)
