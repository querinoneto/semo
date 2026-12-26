"""Copia o jogo para dentro do aplicativo (www/) e faz as adaptações do Android. Uso: python3 monta.py <pasta do site>"""
import sys,shutil,re,os
S=sys.argv[1];W='www';SITE='https://querinoneto.github.io/semo/'
shutil.rmtree(W,ignore_errors=True);os.makedirs(W)
for f in('index.html','hifen.js','paginas.css','privacidade.html','termos.html','excluir-conta.html','livro.webp','icon.svg','icon-180.png','icon-192.png'):shutil.copy(f'{S}/{f}',W)
for d in('fonts','voz'):shutil.copytree(f'{S}/{d}',f'{W}/{d}')
h=open(W+'/index.html').read()
def troca(a,b,n=1):
    global h
    assert h.count(a)==n,(h.count(a),a[:80]);h=h.replace(a,b)
h=re.sub(r'env\((safe-area-inset-\w+),\s*0px\)',r'var(--\1,env(\1,0px))',h)
h=re.sub(r'<link rel="manifest"[^>]*>|<meta property="og:[^>]*>','',h)
# links que vão por e-mail apontam para o site
troca('HERE=()=>encodeURIComponent(location.origin+location.pathname)',f"HERE=()=>encodeURIComponent('{SITE}')")
troca("location.origin+location.pathname+'?criar'",f"'{SITE}?criar'")
troca("base=location.origin+location.pathname.replace(/[^/]*$/,'')",f"base='{SITE}'")
# o botão do Google feito para a internet não funciona dentro de aplicativo
troca("async function gBtn(v){const el=$('gB');if(!el)return;","async function gBtn(v){const el=$('gB');if(!el)return;el.hidden=true;if($('gO'))$('gO').hidden=true;return;")
i=h.index('<script');h=h[:i]+'<script src="nativo.js"></script>'+h[i:]
open(W+'/index.html','w').write(h);shutil.copy('nativo.js',W)
