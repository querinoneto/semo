/* Semo: área do admin. A página inicial mostra como o jogo está e leva a cada tela. Só mostra e pede; quem decide se a conta pode é o banco, em cada função
   (banco/10 e 15 a 19). J é o que o jogo empresta: janelas, a conexão, o bilhete e os nomes das palavras.
   Nada do que chega do servidor vira código: entra sempre como texto. */
export function painel(J){
const {$,token,box}=J,A=$('adm'),rpc=async(f,b={})=>J.api('/rest/v1/rpc/'+f,{b,at:await token()});
/* h('p.classe',{atributos},filhos…) */
const h=(t,p,...k)=>{const [g,...c]=t.split('.'),e=document.createElement(g||'div');if(c.length)e.className=c.join(' ');if(g==='button')e.type='button';
  /* legendas curtas dos quadros: quebram só entre palavras, sem hífen (hifen.js) */
  if(/^(tls|nums|fat1|bv1|capa1)$/.test(c[0]))e.setAttribute('data-livre','');
  if(p!==null&&(typeof p!=='object'||p?.nodeType||Array.isArray(p))){k.unshift(p);p=null}
  for(const a in p||{}){const v=p[a];if(v===undefined||v===null||v===false)continue;if(a.startsWith('on')||['value','checked','disabled','hidden','selected'].includes(a))e[a]=v;else if(a==='st')e.style.cssText=v;else e.setAttribute(a,v===true?'':v)}
  e.append(...k.flat(9).filter(x=>x!==null&&x!==undefined&&x!==false&&x!==''));return e};
const ico=d=>{const e=document.createElementNS('http://www.w3.org/2000/svg','svg');e.setAttribute('viewBox','0 0 24 24');e.setAttribute('aria-hidden','true');e.innerHTML=`<path d="${d}"/>`;return e},
 SETA='M9 6l6 6-6 6',VOLTA='M15 5l-7 7 7 7',LARGA=matchMedia('(min-width:900px)');

/* ---------- datas e números ---------- */
const TZ='America/Sao_Paulo',nn=n=>Number(n||0).toLocaleString('pt-BR'),pl=(n,a,b)=>`${nn(n)} ${+n===1?a:b}`,dia=x=>new Date(x).toLocaleDateString('sv-SE',{timeZone:TZ}),entre=(a,b)=>Math.round((new Date(b)-new Date(a))/864e5),
 haD=x=>{const n=entre(x,dia(Date.now()));return n<1?'hoje':n===1?'ontem':n<30?`há ${n} dias`:x.split('-').reverse().join('/')},pri=t=>(t||'').split(/\s+/)[0];
let D=null,P=[],sec='',arg,menu1,tela1,relogio;

/* ---------- peças ---------- */
const diz=(t,ruim)=>{A.querySelector('.aviso1')?.remove();clearTimeout(relogio);const e=h('p.aviso1',{role:ruim?'alert':'status','data-livre':true},t);A.append(e);relogio=setTimeout(()=>e.remove(),ruim?5200:2600)},
 falha=x=>typeof x==='string'?x:x?.off?'Sem internet. Tente de novo.':x?.st===403||x?.c==='42501'?'Esta conta não tem acesso.':'Não deu certo. Tente de novo.',
 /* botão que trabalha: trava enquanto espera e avisa se falhar */
 bt=(c,t,f)=>h('button.'+c,{onclick:async e=>{const b=e.currentTarget;b.disabled=true;try{await f(b)}catch(x){diz(falha(x),1)}b.disabled=false}},t),
 campo=(t,e)=>h('label.cp',h('span',t),e),
 /* pergunta antes do que não tem volta. Devolve se a pessoa confirmou e deu certo */
 pede=(t,d,b,f,mal=1)=>new Promise(ok=>{box('<h2></h2><p></p><p id="mE" role="alert"></p><div class="par"><button class="go'+(mal?' dgb':'')+'" id="sim"></button><button class="soft" data-x>Cancelar</button></div>');const B=$('dlgB');B.children[0].textContent=t;B.children[1].textContent=d;$('sim').textContent=b;
   const fim=()=>{if($('dlg').open)return;$('dlg').removeEventListener('close',fim);ok(0)};$('dlg').addEventListener('close',fim);
   $('sim').onclick=async()=>{$('sim').disabled=true;try{await f();ok(1);$('dlg').close()}catch(x){if($('mE')){$('sim').disabled=false;$('mE').textContent=falha(x)}}}}),
 /* janela com o e-mail de alguém e o que dá para fazer com ele */
 sobre=(t,d,L)=>{box('<h2></h2><p></p><div class="par"></div>');const B=$('dlgB');B.children[0].textContent=t;B.children[1].textContent=d;B.children[1].style.overflowWrap='anywhere';
   B.querySelector('.par').append(...L.map(([c,r,f])=>h('button.'+c,{onclick:()=>{$('dlg').close();f()}},r)),h('button.soft',{'data-x':true},'Fechar'))},
 chave=(t,v,f,cor,d)=>{const b=h('button.ln',{role:'switch','aria-checked':String(!!v),'aria-label':d?null:t,onclick:async()=>{const n=b.getAttribute('aria-checked')!=='true';b.disabled=true;b.setAttribute('aria-checked',String(n));try{if(await f(n)===0)b.setAttribute('aria-checked',String(!n));else diz('Salvo')}catch(e){b.setAttribute('aria-checked',String(!n));diz(falha(e),1)}b.disabled=false}},d&&h('span',{st:'background:'+cor},ico(d)),d&&t,h('i.sw'));return b};

/* ---------- dados ---------- */
/* admin_base traz a atividade de cada conta: vem depois da tela, e a mesma cópia serve à página inicial, à ficha e aos dados */
let BS=null,BSP=null;
const base=()=>BS?Promise.resolve(BS):BSP||=rpc('admin_base').then(x=>{if(!Array.isArray(x?.contas))throw 0;x.por=new Map(x.contas.map(c=>[c.id,c]));return BS=x}).finally(()=>BSP=null);
async function carrega(){BS=null;const x=await rpc('admin_tudo');if(!x||!Array.isArray(x.pessoas))throw 0;D=x;DA?.velho();const hj=dia(Date.now());
  P=x.pessoas.map(c=>({...c,email:c.email?c.email.replace(/^jogador\+(.+)@semo\.app\.br$/,'usuário $1 (menor de 14 anos)'):`E-mail protegido (${c.jv==='c'?'menor de 14 anos':'14 a 17 anos'})`,nome:c.nome||'Sem nome',eu:(c.email||'').toLowerCase()===J.eu().toLowerCase(),fora:entre(c.ult||dia(c.criada),hj)})).sort((a,b)=>b.ult.localeCompare(a.ult)||b.criada.localeCompare(a.criada))}
const refaz=async()=>{const y=scrollY;await carrega();ir(sec,arg);scrollTo(0,y)};

/* ---------- moldura: o menu e a tela escolhida. No celular aparece um de cada vez; no computador, lado a lado ---------- */
const ITENS=[['inicio','Início','#ffe794','M4 11.500 12 5l8 6.500M6.500 10v9h11v-9M10.500 19v-5h3v5'],['pessoas','Pessoas','#cbe8fd','M12 4a4 4 0 1 1 0 8 4 4 0 0 1 0-8M4.500 20q1-6 7.500-6t7.500 6'],['dados','Dados','#c9ebe6','M5 20v-8M12 20V4M19 20v-5'],['relatos','Relatos','#e3d8ff','M5 5h14v11h-8l-4 4v-4H5Z'],['emails','E-mails','#ffd3e0','M4 6h16v12H4ZM4 7l8 6 8-6'],
 ['recado','Recado no jogo','#ffe794','M6 16v-5a6 6 0 0 1 12 0v5l1.500 2h-15ZM10 21h4'],['bilhete','Bilhete','#d8f0cf','M6 4h12v16H6ZM9 9h6M9 13h6'],['livro','Livro','#ffe0c4','M12 6.500Q9 4.500 4 5v13q5-.5 8 1.500 3-2 8-1.500V5q-5-.5-8 1.500ZM12 6.500v13'],['doar','Doações','#ffd3e0','M12 20C5 14.500 3 11.500 3 8.200a4.700 4.700 0 0 1 9-2 4.700 4.700 0 0 1 9 2c0 3.300-2 6.300-9 11.800Z']],
 selos=()=>{const v=J.avi();for(const [k,n,a,b] of[['pessoas',v.contas,'conta nova','contas novas'],['relatos',v.relatos,'relato','relatos']]){const e=menu1?.querySelector(`[data-k=${k}] b`);if(e){e.hidden=!n;e.textContent=n;e.setAttribute('aria-label',pl(n,a,b))}}},
 topo=(t,v,a,n)=>h('header',h('button.ib',{'aria-label':v[0],onclick:v[1]},ico(VOLTA)),h('h1',{tabindex:-1},t,n!==undefined&&h('small',nn(n))),a);
const muda=async(m,acao)=>{const x=await rpc('admin_jogo',{mudanca:m,acao});J.trocar(x);J.put('semoJ',x)},PAUSA='Estamos melhorando o Semo. Volte daqui a pouco.';
const faixa=()=>{const s=D.sistema,L=[];if(s.falhas.length||s.copia&&Date.now()-new Date(s.copia)>36*36e5)L.push('A cópia de segurança está atrasada.');if(s.hora>=20)L.push(`${nn(s.hora)} contas foram criadas numa hora só.`);return L.map(t=>h('p.alerta',t))},
 fazMenu=()=>{menu1.replaceChildren(...[topo('Admin',['Voltar ao jogo',J.menu]),...faixa(),
   !LARGA.matches&&h('div.vis1',capa(),numeros(),pendente()),
   h('nav',{'aria-label':'Admin'},ITENS.map(([k,t,c,d])=>h('button.ln',{'data-k':k,'aria-current':(PAG[sec]?.v||sec)===k?'page':null,onclick:()=>ir(k)},h('span',{st:'background:'+c},ico(d)),h('span.tx1',t,h('small',resumo(k))),h('b',{hidden:true}),ico(SETA)))),
   h('div.gp1',chave('Jogo no ar',!J.jogo().pausa,async v=>v?muda({pausa:''},'Reabriu o jogo'):pede('Parar o jogo para todos?','Só você vai conseguir jogar até ligar de novo.','Parar o jogo',()=>muda({pausa:PAUSA},'Parou o jogo')),'#d8f0cf','M8 5l11 7-11 7Z'),
    chave('Criação de contas',D.convites.aberto,async v=>{await rpc('admin_cadastro',{aberto:v});D.convites.aberto=v},'#cbe8fd','M10 4a4 4 0 1 1 0 8 4 4 0 0 1 0-8M3 20q.7-6 7-6 2 0 3.500.7M18 14v6M15 17h6')),!LARGA.matches&&h('div.vis1',graficos())].filter(Boolean));selos()};
const ir=(k='',x)=>{if(!k&&LARGA.matches)k='inicio';if(k==='inicio'&&!LARGA.matches)k='';sec=k;arg=x;A.dataset.tela=k;fazMenu();
  if(k){const p=PAG[k],mesma=tela1.dataset.k===k;tela1.dataset.k=k;const y=scrollY;const [c,acao,n]=p.f(x),v=p.v||'';tela1.replaceChildren(topo(p.t,['Voltar',()=>ir(v)],acao,n),h('div.corpo',c));tela1.dataset.v=v;if(k==='pessoas'&&J.avi().contas){const u=P.reduce((a,x)=>x.criada>a?x.criada:a,'');if(u)J.visto('contas',u);selos()}
   if(mesma)return scrollTo(0,y)}else delete tela1.dataset.k;
  scrollTo(0,0);(k?tela1:menu1).querySelector('h1').focus({preventScroll:true})};
LARGA.addEventListener('change',()=>{if(D&&J.vivo())ir(sec,arg)});

/* ---------- página inicial: como o jogo está hoje ---------- */
const ESTRELA='M12 3l2.700 5.800 6.300.8-4.600 4.400 1.200 6.300L12 17.200 6.400 20.300l1.200-6.300L3 9.600l6.300-.8Z',
 CORES=['#ffd9a8','#cbe8fd','#d8f0cf','#ffd3e0','#e3d8ff','#c9ebe6','#ffe794'],
 antes=(x,n)=>{const d=new Date(x+'T12:00:00Z');d.setUTCDate(d.getUTCDate()-n);return d.toISOString().slice(0,10)},pct=(a,b)=>b?Math.round(a/b*100)+'%':'0%',
 /* círculo com a inicial: a cor é sempre a mesma para a mesma pessoa */
 rosto=(x,g='')=>h('i.av1'+g,{st:`background:${CORES[[...x.id].reduce((a,c)=>a+c.charCodeAt(0),0)%7]}`,'aria-hidden':'true'},(x.nome.trim()[0]||'?').toUpperCase()),
 cartao=(t,...k)=>h('section.cx1',t&&h('h2',t),k),
 nada=(t,d,ic,c)=>h('div.nada1',h('span',{st:'background:'+c},ico(ic)),h('b',t),h('p',d)),
 /* colunas com o número em cima. L = [rótulo, valor, nome por extenso, destaque] */
 colunasV=L=>{const mx=Math.max(1,...L.map(x=>x[1]));return h('div.bv1',{role:'img','aria-label':L.map(x=>`${x[2]}: ${x[1]}`).join('; ')},L.map(([r,v,t,on])=>h(on?'div.on':'div',{title:`${t}: ${nn(v)}`},h('b',v?nn(v):''),h('i',{st:`height:${v?Math.max(4,v/mx*100):0}%`}),h('small',r))))},
 capa=()=>{const e=h('section.capa1'),eu=P.find(x=>x.eu);e.innerHTML='<svg viewBox="0 0 400 130" preserveAspectRatio="xMaxYMax slice" aria-hidden="true"><circle cx="368" cy="47" r="18" fill="#ffd23f"/><path d="M318 68q5-14 19-10 8-12 21-3 14-2 14 13Z" fill="#fff"/><path d="M0 92Q110 60 230 88T400 72V130H0Z" fill="#b6e59a"/><path d="M0 110Q190 88 400 106V130H0Z" fill="#8fd685"/><g transform="translate(14 0)"><g stroke="#2c7a37" stroke-width="3" stroke-linecap="round"><path d="M300 112V94M330 114V100M362 112V92"/></g><g fill="#ff5c8d"><circle cx="300" cy="83" r="4.500"/><circle cx="292.500" cy="88.500" r="4.500"/><circle cx="307.500" cy="88.500" r="4.500"/><circle cx="295.500" cy="97" r="4.500"/><circle cx="304.500" cy="97" r="4.500"/></g><circle cx="300" cy="91" r="4" fill="#ffd23f"/><g fill="#fff"><circle cx="330" cy="91" r="3.800"/><circle cx="323.500" cy="95.500" r="3.800"/><circle cx="336.500" cy="95.500" r="3.800"/><circle cx="326" cy="103" r="3.800"/><circle cx="334" cy="103" r="3.800"/></g><circle cx="330" cy="97.500" r="3.500" fill="#ff9130"/><g fill="#7b5be0"><circle cx="362" cy="81" r="4.500"/><circle cx="354.500" cy="86.500" r="4.500"/><circle cx="369.500" cy="86.500" r="4.500"/><circle cx="357.500" cy="95" r="4.500"/><circle cx="366.500" cy="95" r="4.500"/></g><circle cx="362" cy="89" r="4" fill="#ffd23f"/></g></svg>';
   e.append(h('div',h('p',new Date().toLocaleDateString('pt-BR',{weekday:'long',day:'numeric',month:'long',timeZone:TZ})),h('h2',`Olá, ${pri(eu?.nome)||'admin'}!`),h('p',h('b',pl(P.length,'pessoa','pessoas')),' no Semo')));return e},
 numeros=()=>{const hj=dia(Date.now()),t=P.length,sem=P.filter(x=>x.ult>=antes(hj,6)).length,nova=(a,b)=>P.filter(x=>{const c=dia(x.criada);return c>=a&&c<=b}).length,a=nova(antes(hj,6),hj),b=nova(antes(hj,13),antes(hj,7)),fim=P.filter(x=>x.n>=40).length,hoje=P.filter(x=>x.ult===hj).length,
   tl=(n,x,d,c,i,f)=>h('button.tl1',{st:'background:'+c,onclick:()=>{filtro=f;ir('pessoas')}},h('span',ico(i)),h('b',nn(n)),h('span.t1',x),h('small',d));
   return h('div.tls',tl(hoje,hoje===1?'jogou hoje':'jogaram hoje',`${pct(hoje,t)} das contas`,'#fff0b8','M12 7.500a4.500 4.500 0 1 1 0 9 4.500 4.500 0 0 1 0-9M12 2.500v2M12 19.500v2M2.500 12h2M19.500 12h2M5.300 5.300l1.400 1.400M17.300 17.300l1.400 1.400M18.700 5.300l-1.400 1.400M6.700 17.300l-1.400 1.400','hoje'),tl(sem,'em 7 dias',`${pct(sem,t)} das contas`,'#d9f0cf','M4 17l5-6 4 3 7-8M15 6h5v5','ativas'),
    tl(a,a===1?'conta nova':'contas novas',`7 dias antes: ${nn(b)}`,'#d6ecfb','M10 4a4 4 0 1 1 0 8 4 4 0 0 1 0-8M3 20q.7-6 7-6 2 0 3.500.7M18 14v6M15 17h6','novas'),tl(fim,fim===1?'concluiu o curso':'concluíram o curso',`${pct(fim,t)} das contas`,'#e9e0fd','M5 4h14v10H5ZM8 8h8M9 14v6l3-2 3 2v-6','fim'))},
 /* o que espera uma ação do admin; sem nada pendente, o quadro nem aparece */
 pendente=()=>{const L=[],c=D.convites.lista.filter(x=>!x.conta&&!x.enviado).length,f=D.envio?.faltam||0;if(D.relatos.length)L.push([pl(D.relatos.length,'relato para ler','relatos para ler'),'relatos','#e3d8ff','M5 5h14v11h-8l-4 4v-4H5Z']);if(c)L.push([pl(c,'convite sem enviar','convites sem enviar'),'pessoas','#cbe8fd','M4 6h16v12H4ZM4 7l8 6 8-6']);if(f)L.push([f===1?'Falta 1 e-mail do último envio':`Faltam ${nn(f)} e-mails do último envio`,'emails','#ffd3e0','M4 6h16v12H4ZM4 7l8 6 8-6']);
   return L.length?cartao('Precisa de você',h('div.lista.solta',L.map(([t,k,c,i])=>h('button.li.pss',{onclick:()=>ir(k)},h('i.av1',{st:'background:'+c},ico(i)),h('span.tx1',h('b',t)),ico(SETA))))):null},
 graficos=()=>{const hj=dia(Date.now()),q=h('div',h('p.vazio','Abrindo…')),et=[...Array(12)].map((_,i)=>P.filter(x=>i===11?x.n>=40:i===0?!x.n:x.n<40&&x.n>0&&Math.floor(x.n/4)+1===i).length);
   base().then(b=>{const L=[...Array(14)].map((_,i)=>{const d=antes(hj,13-i),s=new Date(d+'T12:00:00Z');return [+d.slice(8),b.contas.filter(c=>c.d?.includes(d)).length,s.toLocaleDateString('pt-BR',{weekday:'long',day:'numeric',month:'long',timeZone:'UTC'}),i===13]});q.replaceChildren(colunasV(L))}).catch(()=>q.replaceChildren(h('p.vazio','Não foi possível abrir agora.')));
   return h('div.duo1',cartao('Pessoas que jogaram por dia',q),cartao('Em que canteiro estão',colunasV(et.map((v,i)=>[i===0?'–':i===11?'fim':i,v,i===0?'Não começou':i===11?'Concluiu o curso':`Canteiro ${i}`,i===11]))),
    cartao('Jogaram por último',h('div.lista.solta',P.filter(x=>x.ult).slice(0,5).map(gente)),h('button.lk',{onclick:()=>{filtro='';ir('pessoas')}},'Ver todas as pessoas')))},
 /* uma linha sobre cada tela, no menu */
 resumo=k=>({inicio:'Como o jogo está',pessoas:pl(P.length,'conta','contas'),dados:'Gráficos e planilhas',relatos:D.relatos.length?pl(D.relatos.length,'para ler','para ler'):'Nenhum para ler',emails:pl(D.inscritos,'inscrito','inscritos'),recado:D.recados.length?pl(D.recados.length,'no ar','no ar'):'Nenhum no ar',bilhete:'Para os apoiadores',livro:J.jogo().livro?.url?'À venda':'Sem endereço',doar:J.jogo().doar?.pix||J.jogo().doar?.cartao?'Recebendo':'Falta a chave Pix'})[k];

/* ---------- pessoas ---------- */
const posta=async b=>J.api('/functions/v1/novidades',{b,at:await token()}),falhaE=x=>x.off?'Sem internet. Tente de novo daqui a pouco.':({'falta configurar':'O serviço de e-mail ainda não foi ligado.',limite:'O limite de envios de hoje acabou. Continue amanhã.',chave:'O Brevo não aceitou a chave de acesso.',remetente:'Falta confirmar o remetente no Brevo.',ativar:'O Brevo ainda não liberou o envio desta conta.',ip:'O Brevo bloqueou o acesso. Desligue lá o bloqueio de IP para chaves de API.',texto:'Escreva o assunto e a mensagem.'})[x.msg]||'Não deu certo agora. Tente de novo.',
 chama=async v=>{let e='';try{await posta({acao:'chamar',enderecos:v})}catch(x){e='Convite salvo, mas o e-mail não saiu. '+falhaE(x)}D.convites=await rpc('admin_convites');ir('pessoas');diz(e||(v.length===1?'Convite enviado':'Convites enviados'),!!e)},
 convidar=()=>{box('<h2>Convidar por e-mail</h2><form id="cF" class="kf"><textarea class="campo2" id="cT" rows="4" placeholder="Um em cada linha" aria-label="E-mails" autocapitalize="none" spellcheck="false"></textarea><p id="mE" role="alert"></p><div class="par"><button class="go">Convidar</button><button type="button" class="soft" data-x>Cancelar</button></div></form>');$('cT').focus();
   $('cF').onsubmit=async e=>{e.preventDefault();const m=t=>{$('mE').textContent=t},b=$('cF').querySelector('.go'),v=[...new Set($('cT').value.toLowerCase().split(/[\s,;]+/).filter(Boolean))],ruim=v.find(x=>!/^[^@\s<>"()]+@[^@\s<>"()]+\.[^@\s.<>"()]{2,}$/.test(x));
     if(!v.length)return m('Escreva pelo menos um e-mail.');if(ruim)return m('Confira este e-mail: '+ruim);if(v.length>50)return m('Convide até 50 pessoas por vez.');b.disabled=true;
     try{const y=await rpc('admin_convidar',{enderecos:v});if(!y.length){b.disabled=false;return m(v.length===1?'Esta pessoa já tem conta.':'Essas pessoas já têm conta.')}$('dlg').close();await chama(y)}catch(x){b.disabled=false;m(falha(x))}}},
 ponto=x=>x.n>=40?'Concluiu o curso':x.n?`Canteiro ${Math.min(10,Math.floor(x.n/4)+1)}`:'Não começou',
 apaga=async x=>{if(await pede(`Apagar a conta de ${x.nome}?`,'A conta e o progresso somem na hora. Não dá para desfazer.','Apagar',()=>rpc('admin_apagar_conta',{alvo:x.id}))){await carrega();ir('pessoas');diz('Conta apagada')}},
 gente=x=>h('button.li.pss',{onclick:()=>ir('pessoa',x.id)},rosto(x),h('span.tx1',h('b',x.nome,x.col&&'\u00a0',x.col&&h('i.est1',{title:'Colaborador'},ico(ESTRELA)),x.jv&&' ',x.jv==='c'&&h('i.tag1','menor de 14'),x.jv==='a'&&h('i.tag1','14 a 17')),h('small',ponto(x)+(x.ult?' · '+haD(x.ult):'')),h('i.prg',h('i',{st:`width:${Math.min(100,x.n/40*100)}%`}))),h('small.qt1',`${Math.min(40,x.n)}/40`),ico(SETA)),
 convite=c=>h('button.li',{onclick:()=>sobre('Convite',c.email,[['go',c.enviado?'Enviar de novo':'Enviar',()=>chama([c.email]).catch(e=>diz(falha(e),1))],['soft','Cancelar convite',async()=>{try{await rpc('admin_convite_remover',{endereco:c.email});await refaz();diz('Convite cancelado')}catch(e){diz(falha(e),1)}}]])},h('span',c.email),h('small',c.enviado?'':'Não enviado'));
let busca='',filtro='',ordem='ult';
/* [nome, quem entra] */
const FIL={'':['Todas',()=>true],hoje:['Hoje',x=>x.ult&&x.fora<1],ativas:['Jogando',x=>x.ult&&x.fora<7],paradas:['Paradas',x=>x.fora>14&&x.n<40],novas:['Novas',x=>entre(dia(x.criada),dia(Date.now()))<7],fim:['Concluíram',x=>x.n>=40],col:['Colaboradores',x=>x.col],menor:['Menores de idade',x=>x.jv]},
 ORDENS={ult:['Quem jogou por último',(a,b)=>b.ult.localeCompare(a.ult)||b.criada.localeCompare(a.criada)],nome:['Nome',(a,b)=>a.nome.localeCompare(b.nome,'pt-BR')],n:['Mais adiantadas',(a,b)=>b.n-a.n],criada:['Contas mais novas',(a,b)=>b.criada.localeCompare(a.criada)]};
const pessoas=()=>{const L=h('div.lista'),Z=h('div.fch',{role:'group','aria-label':'Mostrar'}),v=D.convites.lista.filter(c=>!c.conta),
  mostra=(n=30)=>{const t=busca.trim().toLowerCase(),q=P.filter(x=>FIL[filtro][1](x)&&(x.nome+' '+x.email).toLowerCase().includes(t)).sort(ORDENS[ordem][1]);
   L.replaceChildren(...q.length?q.slice(0,n).map(gente):[h('p.vazio','Ninguém aqui.')],q.length>n?h('button.lk',{onclick:()=>mostra(n+60)},'Mostrar mais'):'');
   Z.replaceChildren(...Object.entries(FIL).map(([k,[r,f]])=>[k,r,P.filter(f).length]).filter(([k,,m])=>m||!k||k===filtro).map(([k,r,m])=>h('button.fi1',{'aria-pressed':String(k===filtro),onclick:()=>{filtro=k;mostra()}},r,h('small',nn(m)))))};mostra();
  return [[h('input',{type:'search',placeholder:'Buscar por nome ou e-mail','aria-label':'Buscar por nome ou e-mail',value:busca,oninput:e=>{busca=e.target.value;mostra()}}),Z,
   h('label.ord1','Ordenar por',h('select',{onchange:e=>{ordem=e.target.value;mostra()}},Object.entries(ORDENS).map(([k,[r]])=>h('option',{value:k,selected:k===ordem},r)))),L,
   v.length>0&&[h('h2','Convites'),h('div.lista',v.map(convite))]],h('button.lk',{onclick:convidar},'Convidar'),P.length]};

/* ---------- ficha de uma pessoa ---------- */
const JG={cult:'Cultivar',pair:'Pares',build:'Montar',mem:'Memória',phr:'Frases',chuva:'Chuva',flor:'Revisão'};
const pessoa=id=>{const x=P.find(y=>y.id===id);if(!x)return [nada('Conta não encontrada','Ela pode ter sido apagada.','M12 4a4 4 0 1 1 0 8 4 4 0 0 1 0-8M4.500 20q1-6 7.500-6t7.500 6','#cbe8fd')];
  const hj=dia(Date.now()),data=d=>d?dia(d).split('-').reverse().join('/'):'–',nm=h('div.tls.tl3'),at=h('div',h('p.vazio','Abrindo…')),fat=h('dl.fat1'),
   n1=(n,t,c)=>h('div.tl1',{st:'background:'+c},h('b',n),h('span.t1',t)),fato=(t,v)=>v&&h('div',h('dt',t),h('dd',v)),
   poe=c=>{const d=c?.d||[],j=c?.j||{},tj=Object.values(j).reduce((a,b)=>a+b,0);
    nm.replaceChildren(n1(`${Math.min(40,x.n)}/40`,'plantas','#d9f0cf'),n1(c?nn(c.w):'…','palavras','#d6ecfb'),n1(c?nn(d.length):'…',d.length===1?'dia de jogo':'dias de jogo','#fff0b8'));
    fat.replaceChildren(...[fato('Onde está',ponto(x)),fato('Entrou em',data(x.criada)),fato('Última vez',x.ult?haD(x.ult):'Ainda não jogou'),fato('Mora em',c?.ci&&`${c.ci}${c.uf&&c.uf!=='EX'?', '+c.uf:''}`),fato('Entra com',c&&(c.g?'Conta Google':'E-mail e senha')),fato('Idade',{c:'Menos de 14 anos',a:'14 a 17 anos'}[x.jv]||'18 anos ou mais'),fato('E-mails',x.novidades?'Recebe':'Não recebe'),fato('Sementes',c&&nn(c.s)),fato('Certificado',c?.ce&&'Emitido em '+c.ce.split('-').reverse().join('/'))].filter(Boolean));
    if(!c)return;const S=new Set(d),R=Object.fromEntries((c.m||[]).map(m=>[m[0],+m[2]||0])),mx=Math.max(1,...Object.values(R)),a=antes(hj,34),TOM=['#e9f0e2','#c4e3bd','#8cc98c','#4c9a5f','#1c5a35'];
    at.replaceChildren(h('div.dias1',[...Array(35)].map((_,i)=>{const q=antes(a,-i),v=R[q]||0,k=v?Math.min(4,1+Math.ceil(v/mx*3)):S.has(q)?1:0;return h('i',{st:'background:'+TOM[k],title:`${q.split('-').reverse().join('/')}: ${v?pl(v,'resposta','respostas'):S.has(q)?'jogou':'não jogou'}`})})),h('p.nota','As últimas cinco semanas. Quanto mais escuro, mais respostas no dia.'),
     tj>0&&h('div.brs',Object.keys(JG).filter(k=>j[k]).sort((p,q)=>j[q]-j[p]).map(k=>h('div',h('span',JG[k]),h('span',pl(j[k],'partida','partidas')),h('i',h('i',{st:`width:${j[k]/Math.max(...Object.values(j))*100}%`}))))))};
  poe(null);base().then(b=>poe(b.por.get(id)||{})).catch(()=>at.replaceChildren(h('p.vazio','Não foi possível abrir agora.')));PAG.pessoa.t=x.nome;
  /* o Pavão aparece no jardim da pessoa na próxima vez que ela entrar */
  const col=chave('Colaborador do Semo',x.col,async v=>{await rpc('admin_enfeite',{alvo:x.id,enfeite:'pavao',dar:v});x.col=v},'#d8f0cf',ESTRELA);
  return [[h('section.cx1.ficha1',rosto(x,'.gr1'),h('div',h('b',x.nome),h('p',x.email),h('i.prg',h('i',{st:`width:${Math.min(100,x.n/40*100)}%`})))),nm,
   h('div.duo1',cartao('Atividade',at),cartao('Conta',fat)),
   h('section.cx1',col,h('p.nota','Quem colabora ganha o Pavão, o enfeite mais bonito do jogo, que ninguém consegue de outro jeito. Ele aparece no jardim da pessoa na próxima vez que ela entrar.')),
   h('div.acoes.fim1',/^[^\s@]+@[^\s@]+$/.test(x.email)&&!x.eu&&h('a.lk',{href:`mailto:${encodeURIComponent(x.email)}`},'Escrever e-mail'),!x.eu&&h('button.lk.mal',{onclick:()=>apaga(x)},'Apagar conta'))]]};

/* ---------- relatos ---------- */
const relatos=()=>[D.relatos.length?D.relatos.map(x=>{const cx=(x.tela||'').split('\n').map(l=>{const i=l.indexOf(': ');return i>0?[l.slice(0,i),l.slice(i+2)]:['Onde',l]}).filter(l=>l[1]);
  return h('article',h('p.li',rosto({id:x.nome||'?',nome:x.nome||'?'}),h('b.nm9',x.nome||'Sem nome'),h('small',haD(dia(x.criado)))),h('blockquote',{'data-livre':true},x.texto),cx.length?h('dl',cx.map(([a,b])=>h('div',h('dt',a),h('dd',b)))):null,
   h('div.acoes',x.email&&!/@semo\.app\.br$/.test(x.email)&&h('a.lk',{href:`mailto:${encodeURIComponent(x.email)}?subject=${encodeURIComponent('Sobre o seu relato no Semo')}&body=${encodeURIComponent(`Olá, ${pri(x.nome)}!\n\n\n\nVocê escreveu:\n${x.texto}`)}`},'Responder'),bt('lk','Resolver',async()=>{await rpc('admin_resolver',{relato:x.id});J.avi().relatos=Math.max(0,J.avi().relatos-1);await refaz();diz('Relato resolvido e apagado')})))}):nada('Nenhum relato para ler','Quando alguém reportar um problema no jogo, ele aparece aqui, com a tarefa em que a pessoa estava.','M5 5h14v11h-8l-4 4v-4H5Z','#e3d8ff')];

/* ---------- e-mails ---------- */
/* os mesmos grupos da função admin_envio_criar, no banco. {nome} vira o primeiro nome de quem recebe */
const GR={'':['Todos os inscritos',null,'Novidade no Semo','Olá, {nome}!\n\nTem novidade no Semo. Entre no jogo e veja o que mudou no seu jardim.'],
 zero:['Quem não começou',x=>!x.n,'{nome}, a sua primeira flor está esperando','Olá, {nome}! Você criou a conta no Semo, mas ainda não plantou nada.\n\nA primeira planta leva menos de cinco minutos e já ensina a primeira palavra: suno, que quer dizer sol.\n\nVamos começar?'],
 paradas:['Quem parou de jogar',x=>x.n<40&&x.fora>14,'{nome}, o jardim sente a sua falta','Olá, {nome}! Faz tempo que você não aparece no Semo, mas o seu progresso continua guardado.\n\nVocê pode recomeçar de onde parou. As primeiras lições de volta são rápidas e ajudam a lembrar o que você já aprendeu.\n\nSe alguma coisa fez você parar, responda e conte para a gente.'],
 fim:['Quem concluiu o curso',x=>x.n>=40,'{nome}, conte como foi','Olá, {nome}! Você completou os dez canteiros do Semo, e isso merece aplauso.\n\nO que você achou do curso? O que mudaria? Responda a este e-mail: a sua opinião ajuda quem está começando.\n\nE não deixe o buquê murchar: revise de vez em quando.']},
 AUTO={pouco:'Parou no começo do curso',muito:'Parou perto do fim',certificado:'Ganhou o certificado'},
 le=(a,t)=>{const x={assunto:a.value.trim(),texto:t.value.trim()};if(x.assunto.length<3||x.texto.length<3)throw 'Escreva o assunto e a mensagem.';return x},
 testar=f=>bt('lk','Enviar teste para mim',async()=>{const x=f();try{await posta({acao:'teste',...x});diz('Teste enviado')}catch(e){throw falhaE(e)}}),
 foram=r=>`${pl(r.enviados,'e-mail enviado','e-mails enviados')}.${r.faltam>0?` ${r.faltam===1?'Falta 1':'Faltam '+r.faltam}: continue amanhã.`:''}`,
 salvaA=async(a,m)=>{const x={tipo:a.tipo,ativo:a.ativo,assunto:a.assunto,texto:a.texto,botao:a.botao,...m};await rpc('admin_automatico',x);Object.assign(a,x)};
/* quem recebe as novidades: a lista vem do servidor só quando esta tela abre */
let IN=null,inQ='',inF='';
const OR={'':['Todos',()=>true],inicial:['Tela inicial',x=>x.origem==='inicial'],conta:['Pela conta',x=>x.origem!=='inicial']},
 inscritos=()=>{const L=h('div.lista',{st:'margin-top:12px'}),Z=h('div.fch',{role:'group','aria-label':'Mostrar'}),dt=x=>dia(x.aceito).split('-').reverse().join('/'),de=x=>x.origem==='inicial'?'Tela inicial':'Pela conta',
   linha=x=>h('button.li',{onclick:()=>sobre('Inscrição',`${x.email}${x.nome?`, de ${x.nome}`:''}. Entrou em ${dt(x)}, ${x.origem==='inicial'?'pela tela inicial':'pela conta no jogo'}.`,[['soft','Tirar da lista',async()=>{if(await pede('Tirar da lista?',`${x.email} deixa de receber as novidades, e o e-mail some daqui.`,'Tirar',()=>rpc('admin_remover_email',{endereco:x.email}))){await refaz();diz('E-mail retirado')}}]])},h('span',h('b',x.email),h('small',x.nome?`${x.nome} · ${de(x)}`:de(x))),h('small',dt(x))),
   mostra=(n=50)=>{const q=IN.filter(x=>OR[inF][1](x)&&(x.email+' '+x.nome).toLowerCase().includes(inQ.trim().toLowerCase()));
    L.replaceChildren(...q.length?q.slice(0,n).map(linha):[h('p.vazio','Ninguém aqui.')],q.length>n?h('button.lk',{onclick:()=>mostra(n+100)},'Mostrar mais'):'');
    Z.replaceChildren(...Object.entries(OR).map(([k,[r,f]])=>h('button.fi1',{'aria-pressed':String(k===inF),onclick:()=>{inF=k;mostra()}},r,h('small',nn(IN.filter(f).length)))))},
   /* aspas em volta e apóstrofo antes de = + - @: a planilha nunca lê um texto como fórmula */
   baixa=()=>{const c=v=>'"'+String(v??'').replace(/^[=+\-@\t\r]/,"'$&").replace(/"/g,'""')+'"',u=URL.createObjectURL(new Blob(['\ufeff'+[['E-mail','Nome','Origem','Inscrição'],...IN.filter(OR[inF][1]).map(x=>[x.email,x.nome,de(x),dt(x)])].map(l=>l.map(c).join(';')).join('\r\n')],{type:'text/csv;charset=utf-8'})),a=h('a',{href:u,download:`semo-inscritos-${dia(Date.now())}.csv`});document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),2e4)};
  L.append(h('p.vazio','Abrindo…'));rpc('admin_novidades').then(x=>{IN=x.filter(y=>!y.cancelado&&y.confirmado);if(L.isConnected)mostra()}).catch(x=>{if(L.isConnected)L.replaceChildren(h('p.vazio',falha(x)))});
  return [[h('input',{type:'search',placeholder:'Buscar por e-mail ou nome','aria-label':'Buscar por e-mail ou nome',value:inQ,oninput:e=>{inQ=e.target.value;if(IN)mostra()}}),Z,L],h('button.lk',{onclick:()=>IN?.length?baixa():diz('Ninguém na lista ainda.',1)},'Baixar'),D.inscritos]};
const emails=()=>{const E=D.envio||{};return [[h('div.lista',h('button.li.pss',{onclick:()=>ir('inscritos')},h('span.tx1',h('b','Inscritos'),h('small','Quem recebe as novidades')),h('small.qt1',nn(D.inscritos)),ico(SETA))),E.faltam?h('div.lista',{st:'margin-top:12px'},h('div.li',h('span',h('b','Último envio'),h('small',E.faltam===1?'Falta 1 e-mail':`Faltam ${nn(E.faltam)} e-mails`)),bt('lk','Continuar',async()=>{let y;try{y=await posta({acao:'enviar',envio:E.id})}catch(x){throw falhaE(x)}await refaz();diz(foram(y))}))):null,
   h('h2','Automáticos'),h('div.lista',D.automaticos.map(a=>{const c=chave('',a.ativo,v=>salvaA(a,{ativo:v}));c.setAttribute('aria-label',AUTO[a.tipo]);return h('div.li',h('button.nm',{onclick:()=>ir('auto',a)},AUTO[a.tipo]),c)}))],h('button.lk',{onclick:()=>ir('escrever')},'Escrever')]};
let G='';const RASC={};
const escrever=()=>{const s=h('input',{maxlength:120}),t=h('textarea',{rows:10,maxlength:8000}),n=k=>k?P.filter(x=>x.novidades&&GR[k][1](x)).length:D.inscritos,
   g=h('select',Object.keys(GR).map(k=>h('option',{value:k,selected:k===G},`${GR[k][0]} (${nn(n(k))})`))),mostra=()=>{[s.value,t.value]=RASC[G]||GR[G].slice(2)};s.oninput=t.oninput=()=>{RASC[G]=[s.value,t.value]};g.onchange=()=>{G=g.value;mostra()};mostra();
   return [h('div.frm',campo('Para',g),campo('Assunto',s),campo('Mensagem',t),h('div.acoes',bt('go','Enviar',async()=>{const x=le(s,t),q=n(G);if(!q)throw 'Ninguém deste grupo recebe e-mails.';let y;
      if(await pede(`Enviar para ${pl(q,'pessoa','pessoas')}?`,x.assunto,'Enviar',async()=>{try{y=await posta({acao:'enviar',...x,grupo:G})}catch(e){throw falhaE(e)}},0)){delete RASC[G];await carrega();ir('emails');diz(foram(y))}}),testar(()=>le(s,t))))]},
 auto=a=>{const s=h('input',{maxlength:120,value:a.assunto}),t=h('textarea',{rows:12,maxlength:4000,value:a.texto});PAG.auto.t=AUTO[a.tipo];
   return [h('div.frm',campo('Assunto',s),campo('Mensagem',t),h('div.acoes',bt('go','Salvar',async()=>{await salvaA(a,le(s,t));diz('Salvo')}),testar(()=>({...le(s,t),botao:a.botao}))))]};

/* ---------- recado: um cartão que cada pessoa vê uma vez, no jardim ---------- */
let RC=['',''];
const recado=()=>{const a=h('input',{maxlength:60,value:RC[0]}),t=h('textarea',{rows:6,maxlength:600,value:RC[1]});a.oninput=t.oninput=()=>{RC=[a.value,t.value]};
  return [[h('div.frm',campo('Título',a),campo('Texto',t),h('div.acoes',bt('go','Publicar',async()=>{const x={titulo:a.value.trim(),texto:t.value.trim(),desenho:'leter'};if(x.titulo.length<2||x.texto.length<2)throw 'Escreva o título e o texto.';
     if(await pede('Publicar para todos?',x.titulo,'Publicar',()=>rpc('admin_recado_criar',x),0)){RC=['',''];await refaz();diz('Recado publicado')}}))),
    D.recados.length?[h('h2','No ar'),h('div.lista',D.recados.map(r=>h('div.li',h('span',r.titulo),bt('lk.mal','Tirar',async()=>{await rpc('admin_recado_encerrar',{recado:r.id});await refaz();diz('O recado saiu do jogo')}))))]:null]]};

/* ---------- bilhete: o texto vira uma lista de parágrafos com trechos [texto, negrito, itálico, tamanho] ---------- */
const TAM=[.7,.8,.9,1,1.15,1.3,1.5,1.75,2.1];
const bilhete=()=>{const E=h('div.papel',{contenteditable:'true',role:'textbox','aria-multiline':'true','aria-label':'Texto do bilhete','data-livre':true,spellcheck:'true'});let sel=[0,0];
  const pinta=B=>E.replaceChildren(...B.map(({a,r})=>h('p',{'data-a':a==='c'?'c':null},r.some(x=>x[0])?r.filter(x=>x[0]).map(([t,n,i,z])=>h('span',{'data-n':n?1:null,'data-i':i?1:null,'data-z':z!==1?z:null,st:`font-weight:${n?700:500};font-style:${i?'italic':'normal'};${z!==1?`font-size:${z}em;line-height:1.35`:''}`},t)):h('br')))),
   le1=()=>{const o=[];let c=null;const novo=a=>{c={a,r:[]};o.push(c)},anda=(n,s)=>{if(n.nodeType===3){const t=n.data.replace(/[\n\u200b]/g,'').replace(/\u00a0/g,' ');if(!t)return;if(!c)novo('');const u=c.r.at(-1);u&&u[1]===s[0]&&u[2]===s[1]&&u[3]===s[2]?u[0]+=t:c.r.push([t,...s]);return}if(n.nodeType!==1)return;
      if(n.tagName==='BR'){if(n.nextSibling&&c)novo(c.a);return}const y=n.style,k=[...s];if(/^(B|STRONG)$/.test(n.tagName)||y.fontWeight)k[0]=/^(B|STRONG)$/.test(n.tagName)&&!y.fontWeight||y.fontWeight==='bold'||+y.fontWeight>=600?1:0;if(/^(I|EM)$/.test(n.tagName)||y.fontStyle)k[1]=y.fontStyle?y.fontStyle==='italic'?1:0:1;if(n.dataset.z)k[2]=+n.dataset.z;
      if(/^(P|DIV)$/.test(n.tagName))novo(n.dataset.a==='c'||y.textAlign==='center'?'c':'');for(const x of n.childNodes)anda(x,k)};for(const x of E.childNodes)anda(x,[0,0,1]);return o.length?o:[{a:'',r:[]}]},
   conta=(n,o)=>{const r=document.createRange();r.setStart(E,0);r.setEnd(n,o);const f=r.cloneContents();return f.textContent.length+Math.max(0,f.querySelectorAll('p,div').length-1)},
   guarda=()=>{const s=getSelection();if(s.rangeCount&&E.contains(s.anchorNode)&&E.contains(s.focusNode)){const a=conta(s.anchorNode,s.anchorOffset),b=conta(s.focusNode,s.focusOffset);sel=[Math.min(a,b),Math.max(a,b)];acende()}},
   acha=p=>{for(const q of E.children){const l=q.textContent.length;if(p<=l){const w=document.createTreeWalker(q,4);let n;while(n=w.nextNode()){if(p<=n.length)return [n,p];p-=n.length}return [q,0]}p-=l+1}return [E,E.childNodes.length]},
   seleciona=()=>{const s=getSelection(),[a,x]=acha(sel[0]),[b,y]=acha(sel[1]);s.setBaseAndExtent(a,x,b,y)},
   /* aplica f aos trechos escolhidos; sem nada escolhido, ao parágrafo inteiro */
   faz=f=>{const B=le1();let [a,b]=sel,p=0;if(a===b){let k=0;for(const q of B){const l=q.r.reduce((s,x)=>s+x[0].length,0);if(a<=k+l){a=k;b=k+l;break}k+=l+1}}const esc=[];
     for(const q of B){const r=[];for(const x of q.r){const i=p,j=p+x[0].length,u=Math.max(i,a),v=Math.min(j,b);p=j;if(u>=v){r.push(x);continue}if(u>i)r.push([x[0].slice(0,u-i),...x.slice(1)]);const m=[x[0].slice(u-i,v-i),...x.slice(1)];r.push(m);esc.push(m);if(v<j)r.push([x[0].slice(v-i),...x.slice(1)])}q.r=r;p++}
     f(esc);pinta(B);E.focus();seleciona();acende()},
   olha=()=>{const [n]=acha(Math.max(sel[0],Math.min(sel[1],sel[0]+1))),e=n.nodeType===3?n.parentElement:n;return !!e?.dataset?.n},
   b1=(r,t,f,c='')=>h('button.ed1'+c,{'aria-label':r,title:r,onpointerdown:e=>e.preventDefault(),onmousedown:e=>e.preventDefault(),onclick:f},t),
   N=b1('Negrito','N',()=>faz(L=>{const v=L.every(x=>x[1])?0:1;L.forEach(x=>x[1]=v)}),'.neg'),
   passo=d=>faz(L=>L.forEach(x=>{const i=TAM.reduce((m,z,k)=>Math.abs(z-x[3])<Math.abs(TAM[m]-x[3])?k:m,3);x[3]=TAM[Math.max(0,Math.min(TAM.length-1,i+d))]})),
   acende=()=>N.setAttribute('aria-pressed',String(olha()));
  for(const ev of['keyup','pointerup','input','focus'])E.addEventListener(ev,()=>setTimeout(guarda));E.addEventListener('blur',guarda);
  E.addEventListener('paste',e=>{e.preventDefault();document.execCommand('insertText',false,e.clipboardData.getData('text/plain'))});pinta(J.bilhete());acende();
  const junta=()=>{const B=le1();while(B.length>1&&!B.at(-1).r.length)B.pop();const t=B.map(q=>q.r.map(x=>x[0]).join('')).join('\n');if(!t.trim())throw 'Escreva o bilhete.';if(/[<>]/.test(t))throw 'Não use os sinais < e >.';if(t.length>2000)throw 'O bilhete está longo demais.';return B};
  return [[h('div.barra',{role:'toolbar','aria-label':'Formato'},N,b1('Diminuir a letra','A−',()=>passo(-1)),b1('Aumentar a letra','A+',()=>passo(1),'.gra')),E,
    h('div.acoes',bt('go','Salvar',async()=>{await muda({bilhete:junta()},'Mudou o bilhete de agradecimento');diz('Salvo')}))]]};
/* ---------- livro: sem endereço de compra, o presente só aparece para o admin ---------- */
const livro=()=>{const L={url:'',antes:'R$ 129,90',preco:'R$ 27,90',...J.jogo().livro},u=h('input',{value:L.url,placeholder:'https://',inputmode:'url'}),p=h('input',{value:L.preco,maxlength:20}),a=h('input',{value:L.antes,maxlength:20});
  return [h('div.frm',campo('Endereço de compra',u),h('div.duas',campo('Preço',p),campo('Preço antigo',a)),h('div.acoes',bt('go','Salvar',async()=>{const x={url:u.value.trim(),preco:p.value.trim(),antes:a.value.trim(),ver:true};if(x.url&&!/^https:\/\/\S+$/.test(x.url))throw 'O endereço precisa começar com https://';await muda({livro:x},'Mudou o livro');diz('Salvo')}),pagina('livro')))]};
/* ---------- doações: a chave Pix que a página /doe transforma em código para copiar e em QR Code ---------- */
/* a chave vai como o Banco Central pede: celular com +55, CPF e CNPJ só com números, e-mail em minúsculas */
const cpfOk=n=>{if(!/^\d{11}$/.test(n)||/^(\d)\1+$/.test(n))return false;const d=k=>{let s=0;for(let i=0;i<k;i++)s+=n[i]*(k+1-i);return s*10%11%10};return d(9)===+n[9]&&d(10)===+n[10]},
 chavePix=t=>{const v=t.trim(),n=v.replace(/\D/g,'');if(!v)return '';if(/@/.test(v)){if(/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)&&v.length<78)return v.toLowerCase();throw 'Confira o e-mail da chave Pix.'}
  if(/^[0-9a-f]{8}(-?[0-9a-f]{4}){3}-?[0-9a-f]{12}$/i.test(v)){const h=v.toLowerCase().replace(/-/g,'');return [h.slice(0,8),h.slice(8,12),h.slice(12,16),h.slice(16,20),h.slice(20)].join('-')}
  if(/^[\d\s().\/+-]+$/.test(v)){if(/^\+55\d{10,11}$/.test('+'+n)&&v.startsWith('+'))return '+'+n;if(n.length===14)return n;if(n.length===11&&!/[()]/.test(v)&&cpfOk(n))return n;if(/^[1-9]\d(9\d{8}|[2-5]\d{7})$/.test(n)&&!/\d{3}\.\d{3}\.\d{3}/.test(v))return '+55'+n}
  throw 'Essa chave Pix não parece certa. Confira e tente de novo.'},
 pagina=k=>h('a.lk',{href:`/${k}/`,target:'_blank',rel:'noopener'},'Ver a página');
/* valor escrito à mão: 35, 35,50 ou 1.000,00 */
const reais=v=>(+v||0).toLocaleString('pt-BR',{style:'currency',currency:'BRL',minimumFractionDigits:+v%1?2:0}).replace(/\u00a0/g,' '),
 leR=t=>{t=t.trim().replace(/^R\$\s*/,'');const n=/^\d{1,3}(\.\d{3})*(,\d{1,2})?$/.test(t)||/^\d+(,\d{1,2})?$/.test(t)?+t.replace(/\./g,'').replace(',','.'):/^\d+\.\d{1,2}$/.test(t)?+t:0;if(!(n>0))throw 'Escreva o valor em reais, como 50 ou 50,90.';return n};
/* as recebidas contam na meta; só aparece na página o nome de quem autorizou */
const doar=()=>{const L={pix:'',nome:'',cidade:'',cartao:'',...J.jogo().doar},i=(v,o)=>h('input',{value:v,...o}),p=i(L.pix,{maxlength:80,autocapitalize:'none',autocomplete:'off',spellcheck:'false'}),n=i(L.nome,{maxlength:60,autocomplete:'off'}),c=i(L.cidade,{maxlength:30,autocomplete:'off'}),u=i(L.cartao,{placeholder:'https://',inputmode:'url'}),
   m=i((+L.meta||16000).toLocaleString('pt-BR',{minimumFractionDigits:2}),{inputmode:'decimal',maxlength:12}),caixa=h('div',h('p.vazio','Abrindo…')),vn=i('',{maxlength:60,autocomplete:'off'}),vv=i('',{inputmode:'decimal',maxlength:12,placeholder:'50,00'});let vm=false;
  const faz=async(x,f,y={})=>{await rpc('admin_doacao',{numero:x?.id??0,feito:f,...y});await lista()},
   linha=x=>{const t=x.nome||'Sem nome',d=x.situacao,s=d==='pendente'?`Começou ${haD(dia(x.criada))}, sem confirmação`:d==='devolvida'?'Devolvida':`Recebida ${haD(dia(x.paga))}`,a=!x.mostrar?'Não autorizou mostrar o nome':x.oculta?'Você escondeu o nome':d==='paga'?'Aparece na página':'Autorizou mostrar o nome';
     return h('article',h('p.li',h('b.nm9',t),h('b.qt1',reais(x.valor))),h('p',h('small',`${s}. ${a}.`)),h('p',h('small','Código no Pix: '+x.codigo)),h('div.acoes',
      d==='pendente'&&h('button.lk',{onclick:()=>pede('Confirmar a doação?',`${reais(x.valor)} de ${t}. Confira antes se o dinheiro entrou na sua conta.`,'Confirmar',()=>faz(x,'recebida'),0)},'Recebi'),
      d==='paga'&&x.mostrar&&bt('lk',x.oculta?'Mostrar o nome':'Esconder o nome',()=>faz(x,x.oculta?'mostrar':'esconder')),
      d==='paga'&&!x.provedor&&h('button.lk',{onclick:()=>pede('Desfazer a confirmação?',`${reais(x.valor)} de ${t} deixa de contar na meta.`,'Desfazer',()=>faz(x,'pendente'))},'Desfazer'),
      d!=='paga'&&h('button.lk.mal',{onclick:()=>pede('Apagar esta doação?','Ela sai da lista para sempre.','Apagar',()=>faz(x,'apagar'))},'Apagar')))},
   lista=async()=>{const x=await rpc('admin_doacoes'),M=+J.jogo().doar?.meta||16000,q=x.total/M*100,pend=x.lista.filter(y=>y.situacao==='pendente'),out=x.lista.filter(y=>y.situacao!=='pendente');
     caixa.replaceChildren(cartao('',h('div.brs',h('div',h('span',h('b',reais(x.total)),' de '+reais(M)),h('span',pl(x.pessoas,'doação','doações')),h('i',h('i',{st:`width:${Math.min(100,q)}%`}))))),
      ...(pend.length?[h('h2','A conferir'),...pend.map(linha)]:[]),...(out.length?[h('h2','Recebidas'),...out.map(linha)]:[]))};
  setTimeout(()=>lista().catch(x=>caixa.replaceChildren(h('p.vazio',falha(x)),h('button.lk',{onclick:()=>ir('doar')},'Tentar de novo'))));
  return [[caixa,h('h2','Registrar uma doação recebida por fora'),h('div.frm',h('div.duas',campo('Nome',vn),campo('Valor',vv)),h('label',{st:'display:flex;align-items:center;gap:10px;font-size:16px;line-height:1.3','data-livre':true},h('input',{type:'checkbox',st:'appearance:auto;-webkit-appearance:auto;width:22px;height:22px;min-height:0;flex:none;padding:0;accent-color:#1c5a35',onchange:e=>{vm=e.target.checked}}),'A pessoa autorizou mostrar o nome'),h('div.acoes',bt('go','Registrar',async()=>{const w=leR(vv.value),t=vn.value.trim();if(vm&&!t)throw 'Escreva o nome que deve aparecer.';await faz(null,'nova',{nome:t,valor:w,mostrar:vm});vn.value=vv.value='';diz('Doação registrada')}))),
   h('h2','Meta e recebimento'),h('div.frm',campo('Meta, em reais',m),campo('Chave Pix (fica visível para quem doa)',p),h('div.duas',campo('Nome de quem recebe',n),campo('Cidade',c)),campo('Endereço para doar com cartão, se houver',u),h('div.acoes',bt('go','Salvar',async()=>{const x={...J.jogo().doar,meta:leR(m.value),pix:chavePix(p.value),nome:n.value.trim(),cidade:c.value.trim(),cartao:u.value.trim()};
    if(x.pix&&(!x.nome||!x.cidade))throw 'Escreva o nome e a cidade de quem recebe o Pix.';if(x.cartao&&!/^https:\/\/\S+$/.test(x.cartao))throw 'O endereço precisa começar com https://';await muda({doar:x},'Mudou as doações');p.value=x.pix;lista().catch(()=>0);diz('Salvo')}),pagina('doe')))]]};

/* ---------- dados: filtros, análises, cruzamentos e planilhas ficam em outro arquivo, baixado só quando esta tela abre ---------- */
let DA=null;
const dados=()=>{const e=h('div',DA?DA.box:h('p.vazio','Abrindo…'));setTimeout(async()=>{try{if(!DA){const m=await import('./dados.js?v=4');DA||=m.dados({J,h,ico,rpc,diz,falha,AUTO,pessoas:()=>P,base})}
   if(e.isConnected&&sec==='dados'){if(!DA.box.isConnected)e.replaceChildren(DA.box);DA.mostra()}}catch{if(e.isConnected)e.replaceChildren(h('p.vazio','Não foi possível abrir. Confira a internet.'),h('button.lk',{onclick:()=>ir('dados')},'Tentar de novo'))}});return [e]};

const PAG={inicio:{t:'Início',f:()=>[[capa(),numeros(),pendente(),graficos()]]},pessoas:{t:'Pessoas',f:pessoas},pessoa:{t:'Pessoa',f:pessoa,v:'pessoas'},dados:{t:'Dados',f:dados},relatos:{t:'Relatos',f:relatos},emails:{t:'E-mails',f:emails},inscritos:{t:'Inscritos',f:inscritos,v:'emails'},escrever:{t:'Escrever e-mail',f:escrever,v:'emails'},auto:{t:'',f:auto,v:'emails'},recado:{t:'Recado no jogo',f:recado},bilhete:{t:'Bilhete',f:bilhete},livro:{t:'Livro',f:livro},doar:{t:'Doações',f:doar}};
const estilo=new Promise((ok,no)=>{const l=document.createElement('link');l.rel='stylesheet';l.href='painel.css?v=7';l.onload=ok;l.onerror=()=>{l.remove();no({off:1})};document.head.append(l)});
async function abre(){const u=J.eu();try{await estilo;if(!D||!tela1||!A.contains(tela1))A.replaceChildren(h('p.carrega','Abrindo…'));await carrega();if(J.eu()!==u||!J.vivo())return;if(!tela1||!A.contains(tela1))A.replaceChildren(menu1=h('div.menu1'),tela1=h('section.tela1'));ir()}
  catch(x){if(J.eu()!==u||!J.vivo())return;A.replaceChildren(h('div.carrega',h('p',falha(x)),h('div.acoes',h('button.go',{onclick:abre},'Tentar de novo'),h('button.lk',{onclick:()=>J.menu()},'Voltar ao jogo'))))}}

/* o botão de voltar do aparelho sobe um nível; devolve falso quando já está no alto, e o jogo assume */
return {abre,selos,volta:()=>{const v=PAG[sec]?.v;if(!v&&(!sec||LARGA.matches))return false;ir(v||'');return true}}}
