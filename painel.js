/* Semo: área do admin, em três telas: Painel (todos os dados), Correio e Ajustes. Só mostra e pede; quem decide se a conta pode é o
   banco, em cada função (banco/15-comando.sql e 16-automaticos.sql). J é o que o jogo empresta: desenhos, palavras, janelas e a conexão.
   Nada do que chega do servidor vira código: entra sempre como texto. */
export function painel(J){
const {$,token,box,IDS,BEDS,W,FR,AF,I,FLOR,flat,mean,nomeP,frase,get,put}=J;
const A=$('adm'),rpc=async(f,b={})=>J.api('/rest/v1/rpc/'+f,{b,at:await token()});
/* h('p.classe',{atributos},filhos…) */
const h=(t,p,...k)=>{const [g,...c]=t.split('.'),e=document.createElement(g||'div');if(c.length)e.className=c.join(' ');if(g==='button')e.type='button';
  if(p!==null&&(typeof p!=='object'||p?.nodeType||Array.isArray(p))){k.unshift(p);p=null}
  for(const a in p||{}){const v=p[a];if(v===undefined||v===null||v===false)continue;if(a.startsWith('on')||['value','checked','disabled','hidden','selected','open'].includes(a))e[a]=v;else if(a==='st')e.style.cssText=v;else e.setAttribute(a,v===true?'':v)}
  e.append(...k.flat(9).filter(x=>x!==null&&x!==undefined&&x!==false&&x!==''));return e};
const sv=(vb,d)=>{const e=document.createElementNS('http://www.w3.org/2000/svg','svg');e.setAttribute('viewBox',vb);e.setAttribute('aria-hidden','true');e.innerHTML=d;return e},
 flor=r=>sv('0 0 40 40',FLOR[IDS.indexOf(r)]),ico=d=>sv('0 0 24 24',`<path d="${d}"/>`),
 semente=()=>sv('0 0 40 40','<path transform="translate(9 5) scale(1.1)" d="M10 0q9 9 8 17a8 8 0 0 1-16 0Q1 9 10 0Z" fill="#d99a4e"/>');
const LIXO='M5 7h14M10 7V4.500h4V7M7 7l1 13h8l1-13M10.500 11v5M13.500 11v5',VOLTA='M15 5l-7 7 7 7',NOME={painel:'Painel',correio:'Correio',ajustes:'Ajustes'};

/* ---------- datas e números ---------- */
const TZ='America/Sao_Paulo',nn=n=>Number(n||0).toLocaleString('pt-BR'),pl=(n,a,b)=>`${nn(n)} ${+n===1?a:b}`,
 dia=x=>new Date(x).toLocaleDateString('sv-SE',{timeZone:TZ}),brA=x=>x.split('-').reverse().join('/'),br=x=>brA(x).slice(0,5),hora=x=>new Date(x).toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit',timeZone:TZ}),
 mais=(x,n)=>{const e=new Date(x+'T12:00:00Z');e.setUTCDate(e.getUTCDate()+n);return e.toISOString().slice(0,10)},entre=(a,b)=>Math.round((new Date(b)-new Date(a))/864e5),
 MES=['jan','fev','mar','abr','mai','jun','jul','ago','set','out','nov','dez'],
 haD=x=>{if(!x)return 'nunca';const n=entre(x,HJ);return n<1?'hoje':n===1?'ontem':n<30?`há ${n} dias`:brA(x)},quando=x=>`${haD(dia(x))}, ${hora(x)}`,
 lista=v=>v.length<2?v.join(''):v.slice(0,-1).join(', ')+' e '+v.at(-1),pri=t=>(t||'Sem nome').split(/\s+/)[0];
let HJ=dia(Date.now()),D=null,P=[],sec='painel',corpo,relogio;

/* ---------- moldura e peças ---------- */
const monta=()=>A.replaceChildren(h('header.alto1',h('button.ib',{'aria-label':'Voltar ao jogo',onclick:()=>J.menu()},ico(VOLTA)),h('nav',{'aria-label':'Admin'},Object.keys(NOME).map(k=>h('button',{'data-k':k,onclick:()=>ir(k)},NOME[k],h('i',{hidden:true}))))),corpo=h('div.corpo'));
const selos=()=>{if(!D)return;for(const [k,n,t] of[['painel',J.avi().contas,pl(J.avi().contas,'conta nova','contas novas')],['correio',D.relatos.length,pl(D.relatos.length,'relato','relatos')]]){const b=A.querySelector(`[data-k=${k}]`),i=b?.querySelector('i');if(i){i.hidden=!n;i.textContent=n;b.setAttribute('aria-label',n?`${NOME[k]}, ${t}`:NOME[k])}}};
const diz=(t,ruim)=>{A.querySelector('.aviso1')?.remove();clearTimeout(relogio);const e=h('p.aviso1',{role:ruim?'alert':'status','data-livre':true},t);A.append(e);relogio=setTimeout(()=>e.remove(),ruim?5200:2600)},
 falha=x=>x?.off?'Sem internet. Tente de novo.':x?.st===403||x?.c==='42501'?'Esta conta não tem acesso.':'Não deu certo. Tente de novo.';
/* botão que trabalha: trava enquanto espera e avisa se falhar */
const bt=(c,t,f,p={})=>h('button.'+c,{...p,onclick:async e=>{const b=e.currentTarget;b.disabled=true;try{await f(b)}catch(x){diz(typeof x==='string'?x:falha(x),1)}b.disabled=false}},t),
 lk=(t,f,c='')=>h('button.lk'+c,{onclick:f},t),bl=(t,...k)=>h('section.bl',t&&h('h2',t),k),campo=(t,e)=>h('label.cp',h('span',t),e),
 fil=(L,v,f,r)=>{const e=h('div.fil',{role:'group','aria-label':r},L.map(([k,t,n])=>h('button',{'aria-pressed':String(k===v),onclick:b=>{for(const x of e.children)x.setAttribute('aria-pressed',String(x===b.currentTarget));f(k)}},t,n===undefined?null:h('i',nn(n)))));return e},
 pede=(t,d,b,f,mal=1)=>new Promise(ok=>{box('<h2></h2><p></p><p id="mE" role="alert"></p><div class="par"><button class="go'+(mal?' dgb':'')+'" id="sim"></button><button class="soft" data-x>Cancelar</button></div>');const B=$('dlgB');B.children[0].textContent=t;B.children[1].textContent=d;$('sim').textContent=b;
   $('sim').onclick=async()=>{$('sim').disabled=true;try{await f();$('dlg').close();ok(1)}catch(x){if($('mE')){$('sim').disabled=false;$('mE').textContent=typeof x==='string'?x:falha(x)}}}}),
 chave=(t,v,f)=>{const b=h('button.chave1',{role:'switch','aria-checked':String(!!v),'aria-label':typeof t==='string'?t:null,onclick:async()=>{const n=b.getAttribute('aria-checked')!=='true';b.disabled=true;b.setAttribute('aria-checked',String(n));try{await f(n);diz('Salvo')}catch(e){b.setAttribute('aria-checked',String(!n));if(e!=='nao')diz(typeof e==='string'?e:falha(e),1)}b.disabled=false}},typeof t==='string'&&t?h('span',t):null,h('i'));return b},
 /* partes que abrem e fecham: ficam como a pessoa deixou */
 ABERTO=new Set,dob=(t,n,...k)=>{const e=h('details.dob',{open:ABERTO.has(t)},h('summary',h('h2',t),n!==''&&h('span',n)),h('div.dent',k));e.ontoggle=()=>ABERTO[e.open?'add':'delete'](t);return e},
 poe=(L,v,n,f)=>{L.replaceChildren(...v.slice(0,n).map(f));if(v.length>n)L.append(lk(`Mostrar mais ${nn(Math.min(40,v.length-n))}`,()=>poe(L,v,n+40,f)));return L},
 deitada=(L,tot,cor='')=>h('div.dei',L.map(([t,n,x])=>h('div',h('span',{'data-livre':true},t),h('span',x),h('span.tk',h('i'+cor,{st:`width:${tot?Math.min(100,n/tot*100):0}%`})))));
const baixa=(n,t)=>{const a=h('a');a.href=URL.createObjectURL(new Blob([t],{type:'text/csv'}));a.download=n;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5e3)},
 cel=x=>{x=String(x??'');if(/^[=+\-@\t]/.test(x))x="'"+x;return `"${x.replace(/"/g,'""')}"`},csv=L=>'\ufeff'+L.map(l=>l.map(cel).join(',')).join('\r\n');

/* ---------- dados ---------- */
async function carrega(){const x=await rpc('admin_tudo');if(!x||!Array.isArray(x.pessoas))throw 0;D=x;HJ=dia(Date.now());
  P=x.pessoas.map(c=>{const p=IDS.filter(r=>c.p.includes(r)),dias=c.dias.slice().sort(),ult=dias.at(-1)||'';
    return {...c,nome:c.nome||'Sem nome',eu:(c.email||'').toLowerCase()===J.eu().toLowerCase(),p,n:p.length,dias,ult,q:ult?entre(ult,HJ):999,feito:p.length===40,criada1:dia(c.criada)}});
  selos()}
const nova=x=>{const v=D.avisos?.visto_contas;return !x.eu&&(!v||new Date(x.criada)>new Date(v))},
 jogou=(a,b)=>P.filter(c=>c.dias.some(x=>x>=a&&x<=b)),criou=(a,b)=>P.filter(c=>c.criada1>=a&&c.criada1<=b),
 soma=(L,a,b,k)=>L.filter(m=>m.dia>=a&&m.dia<=b).reduce((s,m)=>s+ +m[k],0);
/* os mesmos grupos da função admin_envio_criar, no banco */
const GR={todas:['Todas',()=>1],semana:['Ativas',x=>x.q<7],novas:['Novas',x=>entre(x.criada1,HJ)<7],esfria:['Esfriando',x=>!x.feito&&x.ult&&x.q>=3&&x.q<=14],
 paradas:['Paradas',x=>!x.feito&&(x.ult?x.q:entre(x.criada1,HJ))>14],zero:['Não começaram',x=>!x.n],fim:['Concluíram',x=>x.feito]},grupo=k=>P.filter(GR[k][1]);
const ir=(k=sec)=>{sec=k;for(const b of A.querySelectorAll('nav [data-k]'))b.dataset.k===k?b.setAttribute('aria-current','page'):b.removeAttribute('aria-current');
  corpo.replaceChildren(...[TELAS[k]()].flat(9).filter(Boolean));scrollTo(0,0);if(k==='painel'){const u=P.reduce((a,x)=>x.criada>a?x.criada:a,'');if(J.avi().contas&&u)J.visto('contas',u);selos()}},
 refaz=async()=>{const y=scrollY;await carrega();ir();scrollTo(0,y)};

/* ======================== PAINEL ======================== */
/* o campo: cada pessoa é uma planta, que cresce com o progresso e murcha quando ela some */
const campoG=()=>{const v=P.slice().sort((a,b)=>a.q-b.q||b.n-a.n).slice(0,60),dorme=x=>x.q>14&&x.n&&!x.feito,f=sv('0 0 100 100','<path d="M0 52Q22 40 48 50T100 44V100H0Z" fill="#b6e59a"/><path d="M0 70Q40 62 100 69V100H0Z" fill="#8fd685"/><path d="M0 82.500Q50 80.500 100 82.500V100H0Z" fill="#4b2c1b"/>');
  f.setAttribute('preserveAspectRatio','none');f.setAttribute('class','fundo');
  return h('div.campo',f,h('div.canteiro',{tabindex:0,'aria-label':'Cada planta é uma pessoa'},v.map(x=>h('div.pe1'+(dorme(x)?'.dorme':''),{st:`--z:${(.62+.38*x.n/40).toFixed(2)}`},
    x.n?dorme(x)?sv('8 0 84 130',J.SECA.replace(/^<svg[^>]*>|<\/svg>$/g,'')):sv('8 0 84 130',J.grow(x.p.at(-1),x.n/40,1,'').replace('class="pop"','')):sv('8 0 84 130','<ellipse cx="50" cy="118" rx="24" ry="6" fill="#5b3420"/><path d="M50 88q13 10 7 21-7 7-14 0-6-11 7-21Z" fill="#e0a45a"/>'),h('span',pri(x.nome))))))};
const avisos=()=>{const o=[],f=(t,b,k)=>o.push(h('button.fazer',{onclick:()=>ir(k)},h('span',t),h('span',b)));
  if(J.jogo().pausa)f('O jogo está parado para todo mundo','Mudar','ajustes');if(D.sistema.hora>=20)f(`${nn(D.sistema.hora)} contas criadas numa hora só`,'Mudar','ajustes');
  if(D.sistema.falhas.length||D.sistema.copia&&Date.now()-new Date(D.sistema.copia)>36*36e5)f('A cópia de segurança está atrasada','Ver','ajustes');
  if(D.relatos.length)f(pl(D.relatos.length,'relato para ler','relatos para ler'),'Ler','correio');if(D.envio?.faltam)f(`${pl(D.envio.faltam,'e-mail','e-mails')} do último envio na fila`,'Continuar','correio');
  if(!D.convites.aberto)f('A criação de contas está suspensa','Mudar','ajustes');return o.length?h('div.linhas.espera',o):null};
const numeros=()=>{const c=f=>[0,6,27].map(n=>h('td',nn(f(mais(HJ,-n),HJ))));return h('table',h('thead',h('tr',h('th'),['Hoje','7 dias','28 dias'].map(x=>h('th',x)))),h('tbody',[['Jogaram',c((a,b)=>jogou(a,b).length)],['Contas novas',c((a,b)=>criou(a,b).length)],['Partidas',c((a,b)=>soma(D.movimento,a,b,'partidas'))],['Respostas',c((a,b)=>soma(D.movimento,a,b,'respostas'))],['Plantas cultivadas',c((a,b)=>soma(D.plantadas,a,b,'n'))]].map(([t,x])=>h('tr',h('td',t),x))))};
let mt='jog',pr='Dia';
const seg0=x=>mais(x,-((new Date(x+'T12:00:00Z').getUTCDay()+6)%7)),mesA=i=>{const e=new Date(HJ.slice(0,7)+'-01T12:00:00Z');e.setUTCMonth(e.getUTCMonth()-i);return e.toISOString().slice(0,7)},
 PER={Dia:()=>[...Array(innerWidth<900?21:28)].map((_,i,a)=>{const k=a.length-1-i,x=mais(HJ,-k);return {a:x,b:x,r:!k?'Hoje':k%7===0?br(x):'',n:!k?'hoje':k===1?'ontem':'em '+br(x)}}),
  Semana:()=>[...Array(10)].map((_,i)=>{const k=9-i,x=mais(seg0(HJ),-7*k);return {a:x,b:mais(x,6),r:k%2===0||!k?br(x):'',n:!k?'nesta semana':k===1?'na semana passada':`de ${br(x)} a ${br(mais(x,6))}`}}),
  Mês:()=>[...Array(8)].map((_,i)=>{const k=7-i,x=mesA(k);return {a:x+'-01',b:x+'-31',r:MES[+x.slice(5)-1],n:!k?'neste mês':`em ${MES[+x.slice(5)-1]} de ${x.slice(0,4)}`}})},
 MED={jog:['Jogaram','pessoa jogou','pessoas jogaram',(a,b)=>jogou(a,b).length],nov:['Contas novas','conta nova','contas novas',(a,b)=>criou(a,b).length],par:['Partidas','partida','partidas',(a,b)=>soma(D.movimento,a,b,'partidas')]};
const grafico=()=>{const e=h('div'),desenha=()=>{const m=MED[mt],F=PER[pr]().map(f=>({...f,q:m[3](f.a,f.b)})),mx=Math.max(1,...F.map(f=>f.q)),lei=h('p.lei1',{role:'status','data-livre':true}),
    G=h('div.bars',F.map((f,i)=>h('button',{'aria-label':`${pl(f.q,m[1],m[2])} ${f.n}`,onclick:()=>marca(i)},h('span',h('i',{st:`height:${f.q?Math.max(4,f.q/mx*100):0}%`})),h('small',f.r)))),
    marca=i=>{const f=F[i];[...G.children].forEach((b,k)=>b.setAttribute('aria-pressed',String(k===i)));lei.replaceChildren(h('b',nn(f.q)),`${f.q===1?m[1]:m[2]} ${f.n}`)};
    e.replaceChildren(h('div.esc',fil(Object.entries(MED).map(([k,x])=>[k,x[0]]),mt,k=>{mt=k;desenha()},'O que contar'),fil(Object.keys(PER).map(k=>[k,k]),pr,k=>{pr=k;desenha()},'Período')),lei,G);marca(F.length-1)};desenha();return e};
/* entre as contas com idade para isso, quantas jogaram de novo n dias depois ou mais tarde */
const voltam=()=>{const L=[1,3,7,14,30].map(n=>{const v=P.filter(x=>!x.eu&&entre(x.criada1,HJ)>=n);return [n,v.length,v.filter(x=>x.dias.some(d=>entre(x.criada1,d)>=n)).length]}).filter(x=>x[1]);
  return L.length?bl('Quem volta',deitada(L.map(([n,v,s])=>[n===1?'No dia seguinte':`Depois de ${n} dias`,s/v*100,`${s} de ${v}`]),100)):null};
/* quantas pessoas cultivaram cada planta do curso */
const cerca=()=>{const N=IDS.map(r=>P.filter(x=>x.p.includes(r)).length),m=Math.max(1,...N);return h('div.cerca',{role:'img','aria-label':BEDS.map((_,i)=>`Canteiro ${i+1}: ${pl(N[i*4+3],'pessoa completou','pessoas completaram')}`).join('. ')},h('div',BEDS.map((b,i)=>h('div.c4',{'data-n':`Canteiro ${i+1}`},b.map((r,j)=>{const n=N[i*4+j];return h('div'+(n?'':'.zero'),{st:`--v:${n/m}`,title:`${flat(W(r)[0])}: ${nn(n)}`},flor(r),h('span',nn(n)))})))))};
const nomeK=k=>k[0]==='-'?[nomeP(k.slice(1)),AF[k.slice(1)]?.[0]]:k[0]==='§'?[J.REG[+k.slice(1)]?.[0],'']:k[0]==='#'?(()=>{const m=/^#(\D+)(\d)$/.exec(k),f=m&&FR[m[1]]?.[m[2]]&&J.frase(m[1],+m[2]);return f?[f.eo,'']:['','']})():[flat(k),mean(k)||''],
 TD=[['','Tudo',()=>1],['pal','Palavras',k=>!/^[-§#]/.test(k)],['afx','Afixos',k=>k[0]==='-'],['reg','Regras',k=>k[0]==='§'],['fra','Frases',k=>k[0]==='#']];let tipoD='';
const dificil=()=>{const T=D.aprendizado.filter(x=>+x.dif&&nomeK(x.item)[0]).sort((a,b)=>b.dif-a.dif||b.custa-a.custa);if(!T.length)return null;const L=h('div'),
  mostra=(n=8)=>{const v=T.filter(x=>TD.find(t=>t[0]===tipoD)[2](x.item));L.replaceChildren(deitada(v.slice(0,n).map(x=>{const [a,b]=nomeK(x.item);return [[h('b',{lang:x.item[0]==='§'?null:'eo'},a),b?h('span.mudo',` ${b}`):null],+x.dif,`${x.dif}%`]}),100,'.r'),v.length>n?lk('Mostrar mais',()=>mostra(n+20)):'')};mostra();
  return bl('O que mais erram',fil(TD.filter(t=>T.some(x=>t[2](x.item))).map(t=>[t[0],t[1]]),tipoD,k=>{tipoD=k;mostra()},'O que comparar'),L)};
/* pessoas */
let FG='todas',q1='';
const trilho=x=>h('span.tr10',{role:'img','aria-label':`${x.n} de 40 plantas`},BEDS.map(b=>{const q=b.filter(r=>x.p.includes(r)).length;return h('i'+(q===4?'.ch':q?'.me':''),q&&q<4?{st:`--q:${q*25}%`}:null)})),
 gente=x=>h('div.gente',x.n?flor(x.p.at(-1)):semente(),h('span.nm',nova(x)&&h('span.nv',{role:'img','aria-label':'Conta nova:'}),x.nome),h('span.em1',x.email),trilho(x),h('span.qd',x.ult?haD(x.ult):'nunca jogou'),
   x.eu?h('span'):h('button.ib',{'aria-label':`Apagar a conta de ${x.nome}`,onclick:()=>pede(`Apagar a conta de ${x.nome}?`,'A conta e o progresso somem na hora. Não dá para desfazer.','Apagar',async()=>{await rpc('admin_apagar_conta',{alvo:x.id})}).then(async()=>{await refaz();diz('Conta apagada')})},ico(LIXO))),
 pessoas=()=>{const L=h('div.linhas'),mostra=()=>{const t=q1.trim().toLowerCase();poe(L,grupo(FG).filter(x=>(x.nome+' '+x.email).toLowerCase().includes(t)).sort((a,b)=>nova(b)-nova(a)||b.ult.localeCompare(a.ult)),20,gente)},v=pend();mostra();
  return h('section.bl',h('div.cab',h('h2','Pessoas'),h('div.lks1',lk('Convidar',convidar),lk('Baixar planilha',()=>baixa(`Semo pessoas ${HJ}.csv`,csv([['nome','email','conta_criada','ultimo_dia_de_jogo','plantas','certificado','dias_de_jogo','recebe_novidades'],...P.map(x=>[x.nome,x.email,brA(x.criada1),x.ult?brA(x.ult):'',x.n,x.certificado?'sim':'não',x.dias.length,x.novidades?'sim':'não'])]))))),
   fil(Object.keys(GR).map(k=>[k,GR[k][0],grupo(k).length]),FG,k=>{FG=k;mostra()},'Grupos'),
   P.length>30?h('input',{type:'search',placeholder:'Nome ou e-mail','aria-label':'Nome ou e-mail',value:q1,st:'margin-top:12px',oninput:e=>{q1=e.target.value;mostra()}}):null,L,
   v.length?dob('Convites pendentes',nn(v.length),h('div.linhas',v.map(c=>h('div.lin1',h('span',c.email),h('span.lks1',bt('lk',c.enviado?'Enviar de novo':'Enviar',async()=>{await chama([c.email]);ir()}),bt('lk.mal','Revogar',async()=>{await rpc('admin_convite_remover',{endereco:c.email});D.convites=await rpc('admin_convites');ir()})))))):null)};
const pend=()=>D.convites.lista.filter(c=>!c.conta),
 posta=async b=>J.api('/functions/v1/novidades',{b,at:await token()}),falhaE=x=>x.off?'Sem internet. Tente de novo daqui a pouco.':({'falta configurar':'O serviço de e-mail ainda não foi ligado.',limite:'O limite de envios de hoje acabou. Continue amanhã.',chave:'O Brevo não aceitou a chave de acesso.',remetente:'Falta confirmar o remetente no Brevo.',ativar:'O Brevo ainda não liberou o envio desta conta.',ip:'O Brevo bloqueou o acesso. Desligue lá o bloqueio de IP para chaves de API.',texto:'Escreva o assunto e a mensagem.'})[x.msg]||'Não deu certo agora. Tente de novo.',
 chama=async v=>{try{await posta({acao:'chamar',enderecos:v});diz(v.length===1?'Convite enviado':'Convites enviados')}catch(x){diz('Convite salvo, mas o e-mail não saiu. '+falhaE(x),1)}D.convites=await rpc('admin_convites')},
 convidar=()=>{box('<h2>Convidar por e-mail</h2><form id="cF" class="kf"><textarea class="campo2" id="cT" rows="4" placeholder="Um em cada linha" aria-label="E-mails" autocapitalize="none" spellcheck="false"></textarea><p id="mE" role="alert"></p><div class="par"><button class="go">Convidar</button><button type="button" class="soft" data-x>Cancelar</button></div></form>');$('cT').focus();
   $('cF').onsubmit=async e=>{e.preventDefault();const m=t=>{$('mE').textContent=t},b=$('cF').querySelector('.go'),v=[...new Set($('cT').value.toLowerCase().split(/[\s,;]+/).filter(Boolean))],ruim=v.find(x=>!/^[^@\s<>"()]+@[^@\s<>"()]+\.[^@\s.<>"()]{2,}$/.test(x));
     if(!v.length)return m('Escreva pelo menos um e-mail.');if(ruim)return m('Confira este e-mail: '+ruim);if(v.length>50)return m('Convide até 50 pessoas por vez.');b.disabled=true;
     try{const y=await rpc('admin_convidar',{enderecos:v});if(!y.length){b.disabled=false;return m(v.length===1?'Esta pessoa já tem conta.':'Essas pessoas já têm conta.')}$('dlg').close();await chama(y);ir()}catch(x){b.disabled=false;m(falha(x))}}};
const telaP=()=>{const h1=jogou(HJ,HJ),f=!h1.length?'Ninguém jogou hoje ainda.':h1.length<5?`${lista(h1.map(x=>x.eu?'você':pri(x.nome)).sort((a,b)=>(a==='você')-(b==='você')))} ${h1.length>1?'jogaram':'jogou'} hoje.`:`${nn(h1.length)} pessoas jogaram hoje.`;
  return [campoG(),h('h1',f[0].toUpperCase()+f.slice(1)),avisos(),h('div.cols',h('div',bl('',numeros()),bl('',grafico())),h('div',voltam(),dificil())),h('section.bl.larga',h('h2','Quem cultivou cada planta'),cerca()),pessoas()]};

/* ======================== CORREIO ======================== */
/* textos prontos para cada grupo; {nome} vira o primeiro nome de quem recebe */
const PRONTO={'':['Novidade no Semo','Olá, {nome}!\n\nTem novidade no Semo. Entre no jogo e veja o que mudou no seu jardim.'],
 novas:['{nome}, boas-vindas ao Semo!','Olá, {nome}! Que bom ter você no jardim.\n\nPara aprender de verdade, jogue um pouco por dia: cinco minutos já bastam. Quando completar um canteiro, use as práticas para juntar sementes e abrir o próximo.\n\nSe algo não funcionar, responda a este e-mail.'],
 semana:['{nome}, o seu jardim está lindo!','Olá, {nome}! Você jogou nesta semana, e é a constância que faz a gente aprender uma língua.\n\nQue tal chamar alguém para cultivar junto? É só mandar o endereço semo.app.br.\n\nObrigado por fazer parte do Semo!'],
 esfria:['{nome}, as suas plantas estão com sede','Olá, {nome}! Faz alguns dias que você não rega o jardim.\n\nUma lição curta hoje já refresca a memória e salva as flores que murcharam. Volte antes que as palavras fujam!'],
 paradas:['{nome}, o jardim sente a sua falta','Olá, {nome}! Faz tempo que você não aparece no Semo, mas o seu progresso continua guardado.\n\nVocê pode recomeçar de onde parou. As primeiras lições de volta são rápidas e ajudam a lembrar o que você já aprendeu.\n\nSe alguma coisa fez você parar, responda e conte para a gente.'],
 zero:['{nome}, a sua primeira flor está esperando','Olá, {nome}! Você criou a conta no Semo, mas ainda não plantou nada.\n\nA primeira planta leva menos de cinco minutos e já ensina a primeira palavra: suno, que quer dizer sol.\n\nVamos começar?'],
 fim:['{nome}, conte como foi','Olá, {nome}! Você completou os dez canteiros do Semo, e isso merece aplauso.\n\nO que você achou do curso? O que mudaria? Responda a este e-mail: a sua opinião ajuda quem está começando.\n\nE não deixe o buquê murchar: revise de vez em quando.']},
 AUTO={pouco:'7 dias sem jogar, no começo do curso',muito:'7 dias sem jogar, perto do fim',certificado:'Ganhou o certificado'};
/* botões que põem {nome}, {canteiro}… no lugar do cursor */
const poeV=(L,...E)=>{let u=E.at(-1);for(const e of E)e.addEventListener('focus',()=>{u=e});return h('div.marcas',{role:'group','aria-label':'Pôr no texto'},L.map(([k,t])=>h('button',{onpointerdown:e=>e.preventDefault(),onclick:()=>{u.focus();u.setRangeText(`{${k}}`,u.selectionStart,u.selectionEnd,'end');u.dispatchEvent(new Event('input'))}},t)))},
 le=(a,t)=>{const x={assunto:a.value.trim(),texto:t.value.trim()};if(x.assunto.length<3||x.texto.length<3)throw 'Escreva o assunto e a mensagem.';return x},
 testar=f=>bt('soft','Enviar teste para mim',async()=>{const x=f();try{await posta({acao:'teste',...x});diz('Teste enviado')}catch(e){throw falhaE(e)}});
const automatico=a=>{let aberto=null;const s=h('input',{maxlength:120,value:a.assunto}),t=h('textarea',{rows:9,maxlength:4000,value:a.texto}),b=h('input',{maxlength:30,value:a.botao}),e=h('div.auto'),
   salva=async(m={})=>{const x={tipo:a.tipo,ativo:a.ativo,assunto:a.assunto,texto:a.texto,botao:a.botao,...m};await rpc('admin_automatico',x);Object.assign(a,x)},
   junta=()=>{const x={...le(s,t),botao:b.value.trim()};if(x.botao.length<2)throw 'Escreva o texto do botão.';return x},
   abre1=h('button.lkT',{'aria-expanded':'false',onclick:()=>{if(aberto){aberto.remove();aberto=null}else e.append(aberto=h('div.frm',campo('Assunto',s),campo('Mensagem',t),poeV([['nome','Nome'],['dias','Dias sem jogar'],['canteiro','Canteiro'],['plantas','Plantas'],['faltam','Quanto falta']],s,t),campo('Botão',b),h('div.acoes',bt('go','Salvar',async()=>{await salva(junta());diz('Salvo')}),testar(junta))));abre1.setAttribute('aria-expanded',String(!!aberto))}},AUTO[a.tipo]);
   e.append(h('div.lin1',abre1,h('span.ad',h('span.mudo',{'data-livre':true},nn(a.idos),' ',+a.idos===1?'enviado':'enviados'),(()=>{const c=chave('',a.ativo,async v=>{await salva({ativo:v})});c.setAttribute('aria-label',AUTO[a.tipo]);return c})())));return e};
let G1='';const RASC={};
const escreve=()=>{const s=h('input',{maxlength:120,'aria-label':'Assunto'}),t=h('textarea',{rows:9,maxlength:8000}),n=k=>k?grupo(k).filter(x=>x.novidades).length:D.novidades.filter(x=>!x.cancelado).length,E=D.envio||{},
   g=h('select',[['','Todos os inscritos'],...Object.keys(PRONTO).filter(Boolean).map(k=>[k,GR[k][0]])].map(([k,x])=>h('option',{value:k,selected:k===G1},`${x} (${nn(n(k))})`))),
   mostra=()=>{const r=RASC[G1]||PRONTO[G1];s.value=r[0];t.value=r[1]};s.oninput=t.oninput=()=>{RASC[G1]=[s.value,t.value]};g.onchange=()=>{G1=g.value;mostra()};mostra();
   return bl('Escrever e-mail',E.faltam?h('div.acoes',{st:'margin-bottom:16px'},bt('go',`Continuar o último envio (${nn(E.faltam)})`,async()=>{try{const y=await posta({acao:'enviar',envio:E.id});await refaz();diz(foram(y))}catch(x){throw falhaE(x)}})):null,
    h('div.frm',campo('Para',g),campo('Assunto',s),campo('Mensagem',t),poeV([['nome','Nome']],s,t),h('div.acoes',bt('go','Enviar',async()=>{const x=le(s,t),q=n(G1);if(!q)throw 'Ninguém deste grupo recebe e-mails.';let y;
      if(await pede(`Enviar para ${pl(q,'pessoa','pessoas')}?`,x.assunto,'Enviar',async()=>{try{y=await posta({acao:'enviar',...x,grupo:G1})}catch(e){throw falhaE(e)}},0)){delete RASC[G1];await refaz();diz(foram(y))}}),testar(()=>le(s,t)))))},
 foram=r=>`${pl(r.enviados,'e-mail enviado','e-mails enviados')}.${r.faltam>0?` ${r.faltam===1?'Falta 1':'Faltam '+r.faltam}: continue amanhã.`:''}`,
 relato=x=>{const cx=(x.tela||'').split('\n').map(l=>{const i=l.indexOf(': ');return i>0?[l.slice(0,i),l.slice(i+2)]:['Onde',l]}).filter(l=>l[1]);
  return h('article.rel',h('div.cab',h('b',x.nome||'Sem nome'),h('span.mudo',quando(x.criado))),h('blockquote',{'data-livre':true},x.texto),cx.length?h('dl.dd',cx.map(([a,b])=>h('div',h('dt',a),h('dd',b)))):null,
   h('div.acoes',h('a.go',{href:`mailto:${encodeURIComponent(x.email)}?subject=${encodeURIComponent('Sobre o seu relato no Semo')}&body=${encodeURIComponent(`Olá, ${pri(x.nome)}!\n\n\n\nVocê escreveu:\n${x.texto}`)}`},'Responder'),bt('soft','Resolver',async()=>{await rpc('admin_resolver',{relato:x.id});D.relatos=D.relatos.filter(y=>y!==x);selos();const y=scrollY;ir();scrollTo(0,y);diz('Relato resolvido e apagado')})))};
/* recados no jogo: um cartão que cada pessoa vê uma vez, no jardim */
const RC0=()=>({titulo:'',texto:'',desenho:'leter',botao:'',destino:'',url:'',sementes:0,ate:''});let RC=RC0();
const DES=['leter','sun','flor','donac','akv','libr','stel','am-o','mond','arb','lum','kuk','esper-o','kant-o'].filter(k=>I[k]),
 recado=()=>{const inp=(k,p={})=>h(p.t||'input',{...p,t:null,value:RC[k]??'',oninput:e=>{RC[k]=e.target.value}}),cu=campo('Endereço',inp('url',{placeholder:'https://',inputmode:'url'})),cb=campo('Texto do botão',inp('botao',{maxlength:24})),
   de=h('select',[['','Nenhum'],['cultivar','Começar a próxima lição'],['certificado','Abrir o certificado'],['url','Abrir um endereço']].map(([k,t])=>h('option',{value:k,selected:k===RC.destino},t))),mostra=()=>{RC.destino=de.value;cu.hidden=RC.destino!=='url';cb.hidden=!RC.destino};de.onchange=mostra;mostra();
   const ds=h('div.des1',DES.map(k=>h('button',{'aria-label':'Desenho '+k,'aria-pressed':String(k===RC.desenho),onclick:e=>{RC.desenho=k;for(const b of ds.children)b.setAttribute('aria-pressed',String(b===e.currentTarget))}},sv('0 0 40 40',I[k])))),
   junta=()=>{const x={titulo:RC.titulo.trim(),texto:RC.texto.trim(),desenho:RC.desenho,botao:RC.destino?RC.botao.trim():'',destino:RC.destino==='url'?RC.url.trim():RC.destino,sementes:Math.round(+RC.sementes)||0,ate:RC.ate?new Date(RC.ate+'T23:59:59-03:00').toISOString():null};
     if(x.titulo.length<2||x.texto.length<2)throw 'Escreva o título e o texto.';if(RC.destino==='url'&&!/^https:\/\/\S+$/.test(x.destino))throw 'O endereço precisa começar com https://';if(RC.destino&&!x.botao)throw 'Escreva o texto do botão.';if(x.sementes<0||x.sementes>200)throw 'As sementes vão de 0 a 200.';if(x.ate&&new Date(x.ate)<=new Date)throw 'O prazo já passou.';return x};
   return dob('Recado dentro do jogo',D.recados.length?nn(D.recados.length)+' no ar':'',
    D.recados.length?h('div.linhas',{st:'margin-bottom:18px'},D.recados.map(r=>h('div.lin1',h('span',r.titulo),h('span.ad',h('span.mudo',`lido por ${nn(r.vistos)} de ${nn(P.length)}${r.tem_botao?`, ${pl(r.cliques,'toque','toques')}`:''}`),bt('lk.mal','Tirar',async()=>{await rpc('admin_recado_encerrar',{recado:r.id});await refaz();diz('O recado saiu do jogo')}))))):null,
    h('div.frm',campo('Título',inp('titulo',{maxlength:60})),campo('Texto',inp('texto',{t:'textarea',rows:4,maxlength:600})),h('div.cp',h('span','Desenho'),ds),h('div.duas',campo('Sementes de presente',inp('sementes',{type:'number',min:0,max:200,inputmode:'numeric'})),campo('No ar até',inp('ate',{type:'date',min:HJ}))),campo('Botão',de),cb,cu,
     h('div.acoes',bt('go','Publicar',async()=>{const x=junta();if(await pede('Publicar para todas as contas?',x.titulo,'Publicar',()=>rpc('admin_recado_criar',x),0)){RC=RC0();await refaz();diz('Recado publicado')}}),
      bt('soft','Ver como fica',async()=>{const x=junta();box(J.recadoHTML(x)+'<div class="par"><button class="go" data-x></button></div>');$('dlgB').style.textAlign='center';$('dlgB').querySelector('.go').textContent=x.botao||'Entendi'}))))},
 GN=k=>k?GR[k]?.[0]||'':'Todos os inscritos',SITE=location.origin+location.pathname.replace(/[^/]*$/,''),
 telaC=()=>{const v=D.novidades.filter(x=>!x.cancelado);return [D.relatos.length?bl('Relatos',h('div.linhas',D.relatos.map(relato))):null,h('div.cols.meio',h('div',bl('E-mails automáticos',h('div.linhas',D.automaticos.map(automatico))),recado(),
   dob('E-mails enviados',nn(D.envios.length),h('div.linhas',D.envios.map(e=>h('div.lin1',h('span',e.assunto),h('span.ad',h('span.mudo',`${GN(e.grupo)}, ${br(dia(e.criado))}`),lk('Usar de novo',()=>{G1=PRONTO[e.grupo]?e.grupo:'';RASC[G1]=[e.assunto,e.texto];ir();A.querySelector('.cols>div+div').scrollIntoView()})))))),
   dob('Inscritos',nn(v.length),h('div.linhas',v.map(x=>h('div.lin1',h('span',x.email),bt('lk.mal','Remover',async()=>{if(await pede('Remover da lista?',x.email,'Remover',()=>rpc('admin_remover_email',{endereco:x.email}))){await refaz();diz('Removido')}})))),v.length?lk('Baixar a lista',()=>baixa(`Semo inscritos ${HJ}.csv`,csv([['email','nome','origem','aceito_em','link_cancelar'],...v.map(x=>[x.email,x.nome,x.origem==='conta'?'conta':'página inicial',`${brA(dia(x.aceito))}, ${hora(x.aceito)}`,SITE+'emails.html?c='+x.chave])]))):null)),h('div',escreve()))]};

/* ======================== AJUSTES ======================== */
const muda=async(m,acao)=>{const x=await rpc('admin_jogo',{mudanca:m,acao});J.trocar(x);put('semoJ',x);D.jogo=x};
/* editor do bilhete: o texto vira uma lista de parágrafos com trechos [texto, negrito, itálico, tamanho] */
const TAM=[.7,.8,.9,1,1.15,1.3,1.5,1.75,2.1];
const editor=()=>{const E=h('div.papel',{contenteditable:'true',role:'textbox','aria-multiline':'true','aria-label':'Texto do bilhete','data-livre':true,spellcheck:'true'});let sel=[0,0];
  const pinta=B=>E.replaceChildren(...B.map(({a,r})=>h('p',{'data-a':a==='c'?'c':null},r.some(x=>x[0])?r.filter(x=>x[0]).map(([t,n,i,z])=>h('span',{'data-n':n?1:null,'data-i':i?1:null,'data-z':z!==1?z:null,st:`font-weight:${n?700:500};font-style:${i?'italic':'normal'};${z!==1?`font-size:${z}em;line-height:1.35`:''}`},t)):h('br')))),
   le1=()=>{const o=[];let c=null;const novo=a=>{c={a,r:[]};o.push(c)},anda=(n,s)=>{if(n.nodeType===3){const t=n.data.replace(/[\n\u200b]/g,'').replace(/\u00a0/g,' ');if(!t)return;if(!c)novo('');const u=c.r.at(-1);u&&u[1]===s[0]&&u[2]===s[1]&&u[3]===s[2]?u[0]+=t:c.r.push([t,...s]);return}if(n.nodeType!==1)return;
      if(n.tagName==='BR'){if(n.nextSibling&&c)novo(c.a);return}const y=n.style,k=[...s];if(/^(B|STRONG)$/.test(n.tagName)||y.fontWeight)k[0]=/^(B|STRONG)$/.test(n.tagName)&&!y.fontWeight||y.fontWeight==='bold'||+y.fontWeight>=600?1:0;if(/^(I|EM)$/.test(n.tagName)||y.fontStyle)k[1]=y.fontStyle?y.fontStyle==='italic'?1:0:1;if(n.dataset.z)k[2]=+n.dataset.z;
      if(/^(P|DIV)$/.test(n.tagName))novo(n.dataset.a==='c'||y.textAlign==='center'?'c':'');for(const x of n.childNodes)anda(x,k)};for(const x of E.childNodes)anda(x,[0,0,1]);return o.length?o:[{a:'',r:[]}]},
   conta=(n,o)=>{const r=document.createRange();r.setStart(E,0);r.setEnd(n,o);const f=r.cloneContents();return f.textContent.length+Math.max(0,f.querySelectorAll('p,div').length-1)},
   guarda=()=>{const s=getSelection();if(s.rangeCount&&E.contains(s.anchorNode)&&E.contains(s.focusNode)){const a=conta(s.anchorNode,s.anchorOffset),b=conta(s.focusNode,s.focusOffset);sel=[Math.min(a,b),Math.max(a,b)];acende()}},
   acha=p=>{for(const q of E.children){const l=q.textContent.length;if(p<=l){const w=document.createTreeWalker(q,4);let n;while(n=w.nextNode()){if(p<=n.length)return [n,p];p-=n.length}return [q,0]}p-=l+1}return [E,E.childNodes.length]},
   seleciona=()=>{const s=getSelection(),[a,x]=acha(sel[0]),[b,y]=acha(sel[1]);s.setBaseAndExtent(a,x,b,y)},
   /* aplica f aos trechos escolhidos; sem nada escolhido, ao parágrafo inteiro */
   faz=(f,g)=>{const B=le1();let [a,b]=sel,p=0;if(a===b){let k=0;for(const q of B){const l=q.r.reduce((s,x)=>s+x[0].length,0);if(a<=k+l){a=k;b=k+l;break}k+=l+1}}const esc=[],pars=[];
     for(const q of B){const l=q.r.reduce((s,x)=>s+x[0].length,0);if(p<=b&&p+l>=a)pars.push(q);const r=[];for(const x of q.r){const i=p,j=p+x[0].length,u=Math.max(i,a),v=Math.min(j,b);p=j;if(u>=v){r.push(x);continue}if(u>i)r.push([x[0].slice(0,u-i),...x.slice(1)]);const m=[x[0].slice(u-i,v-i),...x.slice(1)];r.push(m);esc.push(m);if(v<j)r.push([x[0].slice(v-i),...x.slice(1)])}q.r=r;p++}
     g?g(pars):f(esc);pinta(B);E.focus();seleciona();acende()},
   olha=()=>{const [n]=acha(Math.max(sel[0],Math.min(sel[1],sel[0]+1))),e=n.nodeType===3?n.parentElement:n;return {n:!!e?.dataset?.n,i:!!e?.dataset?.i,c:e?.closest?.('p')?.dataset.a==='c'}},
   b1=(r,t,f,c='')=>h('button.ed1'+c,{'aria-label':r,title:r,onpointerdown:e=>e.preventDefault(),onmousedown:e=>e.preventDefault(),onclick:f},t),
   N=b1('Negrito','N',()=>faz(L=>{const v=L.every(x=>x[1])?0:1;L.forEach(x=>x[1]=v)}),'.neg'),I1=b1('Itálico','I',()=>faz(L=>{const v=L.every(x=>x[2])?0:1;L.forEach(x=>x[2]=v)}),'.ita'),
   passo=d=>faz(L=>L.forEach(x=>{const i=TAM.reduce((m,z,k)=>Math.abs(z-x[3])<Math.abs(TAM[m]-x[3])?k:m,3);x[3]=TAM[Math.max(0,Math.min(TAM.length-1,i+d))]})),
   C=b1('Centralizar',ico('M4 6h16M7 11h10M4 16h16M8 21h8'),()=>faz(null,L=>{const v=L.every(q=>q.a==='c')?'':'c';L.forEach(q=>q.a=v)})),
   acende=()=>{const o=olha();for(const [b,v] of[[N,o.n],[I1,o.i],[C,o.c]])b.setAttribute('aria-pressed',String(v))};
  for(const ev of['keyup','pointerup','input','focus'])E.addEventListener(ev,()=>setTimeout(guarda));E.addEventListener('blur',guarda);
  E.addEventListener('paste',e=>{e.preventDefault();document.execCommand('insertText',false,e.clipboardData.getData('text/plain'))});pinta(J.bilhete());acende();
  const junta=()=>{const B=le1();while(B.length>1&&!B.at(-1).r.length)B.pop();const t=B.map(q=>q.r.map(x=>x[0]).join('')).join('\n');if(!t.trim())throw 'Escreva o bilhete.';if(/[<>]/.test(t))throw 'Não use os sinais < e >.';if(t.length>2000)throw 'O bilhete está longo demais.';return B};
  return bl('Bilhete de agradecimento',h('div.barra',{role:'toolbar','aria-label':'Formato'},N,I1,b1('Diminuir a letra','A−',()=>passo(-1)),b1('Aumentar a letra','A+',()=>passo(1),'.gra'),C),E,
    h('div.acoes',{st:'margin-top:14px'},bt('go','Salvar',async()=>{await muda({bilhete:junta()},'Mudou o bilhete de agradecimento');diz('Salvo')}),bt('soft','Ver no jogo',async()=>J.verBilhete(junta()))))};
const PAUSA='Estamos melhorando o Semo. Volte daqui a pouco.',
 livro=()=>{const L={url:'',antes:'R$ 129,90',preco:'R$ 27,90',ver:true,...J.jogo().livro},u=h('input',{value:L.url,placeholder:'https://',inputmode:'url'}),p=h('input',{value:L.preco,maxlength:20}),a=h('input',{value:L.antes,maxlength:20}),
   salva=async m=>{const x={url:u.value.trim(),preco:p.value.trim(),antes:a.value.trim(),ver:L.ver,...m};if(x.url&&!/^https:\/\/\S+$/.test(x.url))throw 'O endereço precisa começar com https://';await muda({livro:x},'Mudou o livro');Object.assign(L,x)};
   return dob('Livro',L.preco,h('div.frm',chave('Presente no jardim',L.ver,v=>salva({ver:v})),campo('Endereço de compra',u),h('div.duas',campo('Preço',p),campo('Preço antigo, riscado',a)),h('div.acoes',bt('go','Salvar',async()=>{await salva();diz('Salvo')}))))};
const CAT={incentivador:['Incentivador',200],semeador:['Semeador',500],embaixador:['Embaixador',1000]},SIT={prometeu:'Prometeu',pagou:'Pagou',entregue:'Pagou e recebeu a lembrança'},rs=n=>Number(n||0).toLocaleString('pt-BR',{style:'currency',currency:'BRL',minimumFractionDigits:n%1?2:0});
let AP=null;
const apoiadores=()=>{const L=D.apoiadores.slice().sort((a,b)=>b.valor-a.valor),x=AP&&(L.find(y=>y.id===AP)||{}),forma=()=>{const n=h('input',{maxlength:80,value:x.nome||''}),c=h('select',Object.entries(CAT).map(([k,t])=>h('option',{value:k,selected:k===x.categoria},t[0]))),v=h('input',{type:'number',min:0,step:'0.01',inputmode:'decimal',value:x.valor??200}),s=h('select',Object.entries(SIT).map(([k,t])=>h('option',{value:k,selected:k===x.situacao},t)));c.onchange=()=>v.value=CAT[c.value][1];
   const f=async g=>{await g();AP=null;await refaz()};
   return h('div.frm',{st:'padding:14px 0'},campo('Nome',n),h('div.duas',campo('Categoria',c),campo('Valor',v)),campo('Situação',s),h('div.acoes',bt('go','Salvar',async()=>{if(n.value.trim().length<2)throw 'Escreva o nome.';await f(async()=>{try{await rpc('admin_apoiador',{numero:x.id??null,nome:n.value,categoria:c.value,valor:Math.max(0,+v.value||0),situacao:s.value,nota:x.nota||''})}catch(e){throw e.msg==='vagas'?'As 5 vagas de Embaixador já estão tomadas.':e}});diz('Salvo')}),x.id?bt('soft.mal','Retirar',async()=>{if(await pede('Retirar este apoiador?',x.nome,'Retirar',()=>rpc('admin_apoiador_apagar',{numero:x.id}))){AP=null;await refaz();diz('Retirado')}}):null,h('button.soft',{onclick:()=>{AP=null;volta1()}},'Cancelar')))},
   volta1=()=>{const y=scrollY;ir();scrollTo(0,y)};
   return dob('Apoiadores',L.length?rs(L.filter(y=>y.situacao!=='prometeu').reduce((s,y)=>s+ +y.valor,0)):'',x?forma():[h('div.linhas',L.map(y=>h('button.lin1',{onclick:()=>{AP=y.id;volta1()}},h('span',y.nome),h('span.mudo',`${CAT[y.categoria][0]}, ${rs(y.valor)}, ${SIT[y.situacao].toLowerCase()}`)))),h('div.acoes',{st:'padding:8px 0'},h('button.go',{onclick:()=>{AP=-1;volta1()}},'Anotar apoiador'))])},
 copia=()=>{const s=D.sistema;return h('div.lin1.alta',h('b','Cópia de segurança'),h('span.ad',h('span.mudo',{'data-livre':true},s.copia?quando(s.copia):'nunca'),bt('soft','Copiar agora',async()=>{await rpc('admin_copiar');await refaz();diz('Cópia feita')})))},
 telaA=()=>[h('div.cols.meio',h('div',h('div.linhas',{st:'padding-top:10px'},chave('Criação de contas',D.convites.aberto,async v=>{await rpc('admin_cadastro',{aberto:v});D.convites.aberto=v}),
    chave('Jogo no ar',!J.jogo().pausa,async v=>{if(v)await muda({pausa:''},'Reabriu o jogo');else if(!await Promise.race([pede('Parar o jogo para todo mundo?','Só você vai conseguir jogar até ligar de novo.','Parar o jogo',()=>muda({pausa:PAUSA},'Parou o jogo')),new Promise(ok=>$('dlg').addEventListener('close',()=>setTimeout(ok,50),{once:true}))]))throw 'nao'}),copia()),
   livro(),apoiadores(),dob('Histórico','',h('ul.feed',D.registro.map(x=>h('li',h('span',{'data-livre':true},x.acao+(x.detalhe?`: ${x.detalhe}`:'')),h('span.mudo',quando(x.quando))))))),h('div',editor()))];

const TELAS={painel:telaP,correio:telaC,ajustes:telaA};
const estilo=new Promise((ok,no)=>{const l=document.createElement('link');l.rel='stylesheet';l.href='painel.css?v=2';l.onload=ok;l.onerror=()=>{l.remove();no({off:1})};document.head.append(l)});
async function abre(k){const u=J.eu();if(NOME[k])sec=k;try{await estilo;if(!corpo||!A.contains(corpo))monta();if(!D)corpo.replaceChildren(h('p.carrega','Abrindo…'));await carrega();if(J.eu()===u&&J.vivo())ir(sec)}
  catch(x){if(J.eu()!==u||!J.vivo())return;if(!corpo){A.textContent='Não foi possível abrir. Recarregue a página.';return}corpo.replaceChildren(h('div.carrega',h('p',{st:'margin-bottom:14px'},falha(x)),h('div.acoes',{st:'justify-content:center'},h('button.go',{onclick:()=>abre(sec)},'Tentar de novo'),h('button.soft',{onclick:()=>J.menu()},'Voltar ao jogo'))))}}

return {abre,volta:()=>false,selos}}
