"""só para o teste: põe no www/ um jogador de mentira, sem conta nem banco"""
f='www/index.html';s=open(f).read()
def t(a,b):
    global s
    assert s.count(a)>=1,a;s=s.replace(a,b,1)
t('function sync(){','function sync(){if(window.TST)return Promise.resolve(false);')
t("/* ---------- ajuda","""window.ev=c=>eval(c);window.go=(n,b,s,sd)=>{window.TST=1;A.x={n:'Ana'};U='x';$('home').hidden=true;document.body.classList.remove('out');S=fresh();S.b=b;S.s=s;IDS.slice(0,n).forEach(r=>{S.p[r]={l:1};W(r).forEach(w=>S.w[w]=1)});if(sd){S.m={sun:Date.now()}}menu()};/* ajuda""")
open(f,'w').write(s)
