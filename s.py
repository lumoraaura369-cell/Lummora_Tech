import json,base64,re
h=open('public/index.html').read()
style=h[h.index('<style>'):h.index('</style>')]
link=re.search(r'<link href="https://fonts[^>]+>',h).group(0)
logo='data:image/jpeg;base64,'+base64.b64encode(open('public/logo.jpg','rb').read()).decode()
data=json.dumps(json.load(open('content.json')),ensure_ascii=False)
three=h[h.index('if(window.THREE){'):h.rindex('</script>')]
out=f'''<!doctype html><html lang="hi-Latn"><head><meta charset="utf-8"><title>Lummora_Tech</title>
<meta name="claude:search" content="Lummora_Tech company website offering websites, web apps, mobile and desktop apps and e-commerce. Visitors read services, terms and maintenance prices on a light page with a rotating wireframe shape.">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">{link}
{style}
:root{{color-scheme:light;box-sizing:border-box;padding-top:env(safe-area-inset-top,0px);padding-bottom:env(safe-area-inset-bottom,0px)}}
body{{background:#fff}}html{{background:#fff;scroll-padding-top:env(safe-area-inset-top,0px)}}
</style></head><body>
<canvas id="bg"></canvas><header><img src="{logo}" alt="Lummora Engineering Projects Private Limited"></header>
<section class="hero"><h1 data-k="hero"></h1><p data-k="sub"></p><a class="btn" href="#contact" data-k="button"></a></section>
<main id="main"></main><section id="contact"><h2>Contact</h2><p data-k="contact"></p></section><footer data-k="footer"></footer>
<script src="https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js"></script>
<script>
const D={data},$=s=>document.querySelector(s);
const el=(t,p={{}},...k)=>{{const e=Object.assign(document.createElement(t),p);e.append(...k);return e}};
document.querySelectorAll('[data-k]').forEach(e=>e.textContent=D.settings[e.dataset.k]||'');
$('#main').append(...D.sections.map(([t,list])=>el('section',{{}},el('h2',{{textContent:t}}),el('div',{{className:'grid'}},...list.map(([a,b,c=''])=>el('article',{{className:'card'}},el('h3',{{textContent:a}}),el('p',{{textContent:b}}),el('div',{{className:'price',textContent:c}})))))));
{three}
</script></body></html>'''
open('/mnt/user-data/outputs/Lummora_Tech_Preview.html','w').write(out)
