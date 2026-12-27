/* Semo: área do admin. Um menu curto e uma coisa por tela. Só mostra e pede; quem decide se a conta pode é o banco, em cada função
   (banco/10 e 15 a 18). J é o que o jogo empresta: janelas, a conexão, o bilhete e os nomes das palavras.
   Nada do que chega do servidor vira código: entra sempre como texto. */
export function painel(J){
const {$,token,box}=J,A=$('adm'),rpc=async(f,b={})=>J.api('/rest/v1/rpc/'+f,{b,at:await token()});
/* h('p.classe',{atributos},filhos…) */
const h=(t,p,...k)=>{const [g,...c]=t.split('.'),e=document.createElement(g||'div');if(c.length)e.className=c.join(' ');if(g==='button')e.type='button';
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
   B.children[2].append(...L.map(([c,r,f])=>h('button.'+c,{onclick:()=>{$('dlg').close();f()}},r)),h('button.soft',{'data-x':true},'Fechar'))},
 chave=(t,v,f,cor,d)=>{const b=h('button.ln',{role:'switch','aria-checked':String(!!v),'aria-label':d?null:t,onclick:async()=>{const n=b.getAttribute('aria-checked')!=='true';b.disabled=true;b.setAttribute('aria-checked',String(n));try{if(await f(n)===0)b.setAttribute('aria-checked',String(!n));else diz('Salvo')}catch(e){b.setAttribute('aria-checked',String(!n));diz(falha(e),1)}b.disabled=false}},d&&h('span',{st:'background:'+cor},ico(d)),d&&t,h('i.sw'));return b};

/* ---------- dados ---------- */
async function carrega(){const x=await rpc('admin_tudo');if(!x||!Array.isArray(x.pessoas))throw 0;D=x;DD=null;const hj=dia(Date.now());
  P=x.pessoas.map(c=>({...c,nome:c.nome||'Sem nome',eu:(c.email||'').toLowerCase()===J.eu().toLowerCase(),fora:entre(c.ult||dia(c.criada),hj)})).sort((a,b)=>b.ult.localeCompare(a.ult)||b.criada.localeCompare(a.criada))}
const refaz=async()=>{const y=scrollY;await carrega();ir(sec,arg);scrollTo(0,y)};

/* ---------- moldura: o menu e a tela escolhida. No celular aparece um de cada vez; no computador, lado a lado ---------- */
const ITENS=[['pessoas','Pessoas','#cbe8fd','M12 4a4 4 0 1 1 0 8 4 4 0 0 1 0-8M4.500 20q1-6 7.500-6t7.500 6'],['dados','Dados','#c9ebe6','M5 20v-8M12 20V4M19 20v-5'],['relatos','Relatos','#e3d8ff','M5 5h14v11h-8l-4 4v-4H5Z'],['emails','E-mails','#ffd3e0','M4 6h16v12H4ZM4 7l8 6 8-6'],
 ['recado','Recado no jogo','#ffe794','M6 16v-5a6 6 0 0 1 12 0v5l1.500 2h-15ZM10 21h4'],['bilhete','Bilhete','#d8f0cf','M6 4h12v16H6ZM9 9h6M9 13h6'],['livro','Livro','#ffe0c4','M12 6.500Q9 4.500 4 5v13q5-.5 8 1.500 3-2 8-1.500V5q-5-.5-8 1.500ZM12 6.500v13']],
 selos=()=>{const v=J.avi();for(const [k,n,a,b] of[['pessoas',v.contas,'conta nova','contas novas'],['relatos',v.relatos,'relato','relatos']]){const e=menu1?.querySelector(`[data-k=${k}] b`);if(e){e.hidden=!n;e.textContent=n;e.setAttribute('aria-label',pl(n,a,b))}}},
 topo=(t,v,a,n)=>h('header',h('button.ib',{'aria-label':v[0],onclick:v[1]},ico(VOLTA)),h('h1',{tabindex:-1},t,n!==undefined&&h('small',nn(n))),a);
const muda=async(m,acao)=>{const x=await rpc('admin_jogo',{mudanca:m,acao});J.trocar(x);J.put('semoJ',x)},PAUSA='Estamos melhorando o Semo. Volte daqui a pouco.';
const faixa=()=>{const s=D.sistema,L=[];if(s.falhas.length||s.copia&&Date.now()-new Date(s.copia)>36*36e5)L.push('A cópia de segurança está atrasada.');if(s.hora>=20)L.push(`${nn(s.hora)} contas foram criadas numa hora só.`);return L.map(t=>h('p.alerta',t))},
 fazMenu=()=>{menu1.replaceChildren(topo('Admin',['Voltar ao jogo',J.menu]),...faixa(),
   h('nav',{'aria-label':'Admin'},ITENS.map(([k,t,c,d])=>h('button.ln',{'data-k':k,'aria-current':(PAG[sec]?.v||sec)===k?'page':null,onclick:()=>ir(k)},h('span',{st:'background:'+c},ico(d)),t,h('b',{hidden:true}),ico(SETA)))),
   h('div.gp1',chave('Jogo no ar',!J.jogo().pausa,async v=>v?muda({pausa:''},'Reabriu o jogo'):pede('Parar o jogo para todos?','Só você vai conseguir jogar até ligar de novo.','Parar o jogo',()=>muda({pausa:PAUSA},'Parou o jogo')),'#d8f0cf','M8 5l11 7-11 7Z'),
    chave('Criação de contas',D.convites.aberto,async v=>{await rpc('admin_cadastro',{aberto:v});D.convites.aberto=v},'#cbe8fd','M10 4a4 4 0 1 1 0 8 4 4 0 0 1 0-8M3 20q.7-6 7-6 2 0 3.500.7M18 14v6M15 17h6')));selos()};
const ir=(k='',x)=>{if(!k&&LARGA.matches)k='pessoas';sec=k;arg=x;A.dataset.tela=k;fazMenu();
  if(k){const p=PAG[k],mesma=tela1.dataset.k===k;tela1.dataset.k=k;const y=scrollY;const [c,acao,n]=p.f(x),v=p.v||'';tela1.replaceChildren(topo(p.t,['Voltar',()=>ir(v)],acao,n),h('div.corpo',c));tela1.dataset.v=v;if(k==='pessoas'&&J.avi().contas){const u=P.reduce((a,x)=>x.criada>a?x.criada:a,'');if(u)J.visto('contas',u);selos()}
   if(mesma)return scrollTo(0,y)}else delete tela1.dataset.k;
  scrollTo(0,0);(k?tela1:menu1).querySelector('h1').focus({preventScroll:true})};
LARGA.addEventListener('change',()=>{if(D&&J.vivo())ir(sec,arg)});

/* ---------- pessoas ---------- */
const posta=async b=>J.api('/functions/v1/novidades',{b,at:await token()}),falhaE=x=>x.off?'Sem internet. Tente de novo daqui a pouco.':({'falta configurar':'O serviço de e-mail ainda não foi ligado.',limite:'O limite de envios de hoje acabou. Continue amanhã.',chave:'O Brevo não aceitou a chave de acesso.',remetente:'Falta confirmar o remetente no Brevo.',ativar:'O Brevo ainda não liberou o envio desta conta.',ip:'O Brevo bloqueou o acesso. Desligue lá o bloqueio de IP para chaves de API.',texto:'Escreva o assunto e a mensagem.'})[x.msg]||'Não deu certo agora. Tente de novo.',
 chama=async v=>{let e='';try{await posta({acao:'chamar',enderecos:v})}catch(x){e='Convite salvo, mas o e-mail não saiu. '+falhaE(x)}D.convites=await rpc('admin_convites');ir('pessoas');diz(e||(v.length===1?'Convite enviado':'Convites enviados'),!!e)},
 convidar=()=>{box('<h2>Convidar por e-mail</h2><form id="cF" class="kf"><textarea class="campo2" id="cT" rows="4" placeholder="Um em cada linha" aria-label="E-mails" autocapitalize="none" spellcheck="false"></textarea><p id="mE" role="alert"></p><div class="par"><button class="go">Convidar</button><button type="button" class="soft" data-x>Cancelar</button></div></form>');$('cT').focus();
   $('cF').onsubmit=async e=>{e.preventDefault();const m=t=>{$('mE').textContent=t},b=$('cF').querySelector('.go'),v=[...new Set($('cT').value.toLowerCase().split(/[\s,;]+/).filter(Boolean))],ruim=v.find(x=>!/^[^@\s<>"()]+@[^@\s<>"()]+\.[^@\s.<>"()]{2,}$/.test(x));
     if(!v.length)return m('Escreva pelo menos um e-mail.');if(ruim)return m('Confira este e-mail: '+ruim);if(v.length>50)return m('Convide até 50 pessoas por vez.');b.disabled=true;
     try{const y=await rpc('admin_convidar',{enderecos:v});if(!y.length){b.disabled=false;return m(v.length===1?'Esta pessoa já tem conta.':'Essas pessoas já têm conta.')}$('dlg').close();await chama(y)}catch(x){b.disabled=false;m(falha(x))}}},
 ponto=x=>x.n>=40?'Concluiu o curso':x.n?`Canteiro ${Math.min(10,Math.floor(x.n/4)+1)}`:'Não começou',
 apaga=async x=>{if(await pede(`Apagar a conta de ${x.nome}?`,'A conta e o progresso somem na hora. Não dá para desfazer.','Apagar',()=>rpc('admin_apagar_conta',{alvo:x.id}))){await refaz();diz('Conta apagada')}},
 gente=x=>h('button.li',{onclick:()=>sobre(x.nome,x.email,x.eu?[]:[['go.dgb','Apagar conta',()=>apaga(x)]])},h('span',h('b',x.nome),h('small',ponto(x))),h('small',x.ult?haD(x.ult):'')),
 convite=c=>h('button.li',{onclick:()=>sobre('Convite',c.email,[['go',c.enviado?'Enviar de novo':'Enviar',()=>chama([c.email]).catch(e=>diz(falha(e),1))],['soft','Cancelar convite',async()=>{try{await rpc('admin_convite_remover',{endereco:c.email});await refaz();diz('Convite cancelado')}catch(e){diz(falha(e),1)}}]])},h('span',c.email),h('small',c.enviado?'':'Não enviado'));
let busca='';
const pessoas=()=>{const L=h('div.lista'),v=D.convites.lista.filter(c=>!c.conta),mostra=(n=30)=>{const t=busca.trim().toLowerCase(),q=P.filter(x=>(x.nome+' '+x.email).toLowerCase().includes(t));L.replaceChildren(...q.slice(0,n).map(gente),q.length>n?h('button.lk',{onclick:()=>mostra(n+60)},'Mostrar mais'):'')};mostra();
  return [[P.length>30&&h('input',{type:'search',placeholder:'Nome ou e-mail','aria-label':'Nome ou e-mail',value:busca,oninput:e=>{busca=e.target.value;mostra()}}),L,v.length>0&&[h('h2','Convites'),h('div.lista',v.map(convite))]],h('button.lk',{onclick:convidar},'Convidar'),P.length]};

/* ---------- relatos ---------- */
const relatos=()=>[D.relatos.length?D.relatos.map(x=>{const cx=(x.tela||'').split('\n').map(l=>{const i=l.indexOf(': ');return i>0?[l.slice(0,i),l.slice(i+2)]:['Onde',l]}).filter(l=>l[1]);
  return h('article',h('p.li',h('b',x.nome||'Sem nome'),h('small',haD(dia(x.criado)))),h('blockquote',{'data-livre':true},x.texto),cx.length?h('dl',cx.map(([a,b])=>h('div',h('dt',a),h('dd',b)))):null,
   h('div.acoes',h('a.lk',{href:`mailto:${encodeURIComponent(x.email)}?subject=${encodeURIComponent('Sobre o seu relato no Semo')}&body=${encodeURIComponent(`Olá, ${pri(x.nome)}!\n\n\n\nVocê escreveu:\n${x.texto}`)}`},'Responder'),bt('lk','Resolver',async()=>{await rpc('admin_resolver',{relato:x.id});J.avi().relatos=Math.max(0,J.avi().relatos-1);await refaz();diz('Relato resolvido e apagado')})))}):h('p.vazio','Nenhum relato.')];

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
const emails=()=>{const E=D.envio||{};return [[E.faltam?h('div.lista',h('div.li',h('span',h('b','Último envio'),h('small',E.faltam===1?'Falta 1 e-mail':`Faltam ${nn(E.faltam)} e-mails`)),bt('lk','Continuar',async()=>{let y;try{y=await posta({acao:'enviar',envio:E.id})}catch(x){throw falhaE(x)}await refaz();diz(foram(y))}))):null,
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
  return [h('div.frm',campo('Endereço de compra',u),h('div.duas',campo('Preço',p),campo('Preço antigo',a)),h('div.acoes',bt('go','Salvar',async()=>{const x={url:u.value.trim(),preco:p.value.trim(),antes:a.value.trim(),ver:true};if(x.url&&!/^https:\/\/\S+$/.test(x.url))throw 'O endereço precisa começar com https://';await muda({livro:x},'Mudou o livro');diz('Salvo')})))]};

/* ---------- dados: só totais, nunca uma pessoa ---------- */
let DD=null,aba='uso',per='dia';
const pc=(a,b)=>b?`${Math.round(a/b*100)}%`:'0%',MES=['jan','fev','mar','abr','mai','jun','jul','ago','set','out','nov','dez'],br=x=>x.slice(8)+'/'+x.slice(5,7),antes=x=>{const e=new Date(x+'T12:00:00Z');e.setUTCDate(e.getUTCDate()-1);return e.toISOString().slice(0,10)},
 abas=(L,v,f,r,c='')=>h('div.abas'+c,{role:'group','aria-label':r},L.map(([k,t])=>h('button',{'aria-pressed':String(k===v),onclick:()=>f(k)},t))),
 quadro=(t,...k)=>h('section.qd1',h('h2',t),k),
 /* colunas: a leitura no alto mostra a coluna escolhida, por toque, mouse ou teclado. L = [rótulo do eixo, nome por extenso, número] */
 colunas=(t,L,um,uns,ini=L.length-1)=>{const mx=Math.max(1,...L.map(x=>x[2])),lei=h('p.lei',{role:'status'}),B=h('div.cols1',L.map((x,i)=>h('button',{'aria-label':`${x[1]}: ${pl(x[2],um,uns)}`,onclick:()=>le2(i),onpointerenter:()=>le2(i),onfocus:()=>le2(i)},h('span',h('i',{st:`height:${x[2]?Math.max(3,x[2]/mx*100):0}%`})),h('small',x[0])))),
   le2=i=>{[...B.children].forEach((b,k)=>b.classList.toggle('on',k===i));lei.replaceChildren(h('b',nn(L[i][2])),` ${L[i][2]===1?um:uns}`,h('small',L[i][1]))};le2(ini);return quadro(t,lei,B)},
 /* barras deitadas. L = [nome, tamanho, texto à direita] */
 barras=(t,L,mx=Math.max(1,...L.map(x=>x[1])))=>quadro(t,h('div.brs',L.map(([a,n,x])=>h('div',h('span',{'data-livre':true},a),h('span',x),h('i',h('i',{st:`width:${Math.min(100,n/mx*100)}%`})))))),
 numero=(n,t)=>h('div',h('b',n),h('small',t));
const JOGOS={cult:'Cultivar',pair:'Pares',mem:'Memória',build:'Montar',phr:'Frases',flor:'Revisão'},
 nomeK=k=>{if(k[0]==='-')return [J.nomeP(k.slice(1)),J.AF[k.slice(1)]?.[0]];if(k[0]==='§')return [J.REG[+k.slice(1)]?.[0]];if(k[0]==='#'){const m=/^#(\D+)(\d)$/.exec(k),f=m&&J.FR[m[1]]?.[m[2]]&&J.frase(m[1],+m[2]);return f?[f.eo,f.pt]:[]}return [J.flat(k),J.mean(k)]},
 limpo=x=>{const e=new DOMParser().parseFromString(String(x||''),'text/html');return e.body.textContent.trim()};
const VER={
 uso:()=>{const S=DD.series.filter(x=>x.k===per),nome=(x,i)=>per==='mes'?[MES[+x.a.slice(5,7)-1],`${MES[+x.a.slice(5,7)-1]} de ${x.a.slice(0,4)}`]:per==='dia'?[i===S.length-1?'hoje':(S.length-1-i)%7===0||S.length<9?br(x.a):'',br(x.a)]:[S.length<7||(S.length-1-i)%2===0?br(x.a):'',`${br(x.a)} a ${br(antes(x.b))}`],
   col=k=>S.map((x,i)=>[...nome(x,i),+x[k]]),tem=DD.series.some(x=>+x.partidas),G=Object.entries(DD.jogos).sort((a,b)=>b[1]-a[1]),tot=G.reduce((s,x)=>s+x[1],0),W=['seg','ter','qua','qui','sex','sáb','dom'],WL=['segunda-feira','terça-feira','quarta-feira','quinta-feira','sexta-feira','sábado','domingo'];
   return [h('div.nums',numero(nn(DD.contas),'contas'),numero(nn(DD.ativas),`jogaram em 7 dias. Nos 7 anteriores, ${nn(DD.antes)}`),numero(nn(DD.ativas28),'jogaram em 28 dias'),numero(pc(DD.novidades,DD.contas),'recebem os e-mails')),
    abas([['dia','Dia'],['semana','Semana'],['mes','Mês']],per,k=>{per=k;ir('dados')},'Período','.peq'),
    h('div.grade',colunas('Pessoas que jogaram',col('jogaram'),'pessoa','pessoas'),colunas('Contas novas',col('novas'),'conta','contas'),tem&&colunas('Partidas concluídas',col('partidas'),'partida','partidas'),
     colunas('Dias da semana mais jogados',DD.semana.map((n,i)=>[W[i],WL[i],n]),'dia de jogo','dias de jogo',DD.semana.indexOf(Math.max(...DD.semana))),tot>0&&barras('Partidas por tipo',G.map(([k,n])=>[JOGOS[k],n,`${nn(n)} (${pc(n,tot)})`])))]},
 volta:()=>{const F=[['1 dia',1,1],['2 a 3 dias',2,3],['4 a 7 dias',4,7],['8 a 14 dias',8,14],['15 a 30 dias',15,30],['Mais de 30',31,1e9]].map(([t,a,b])=>[t,DD.vezes.filter(n=>n>=a&&n<=b).length]),V=DD.volta.filter(x=>x.de),q=DD.vezes.filter(Boolean),md=q.length?q.reduce((s,n)=>s+n,0)/q.length:0;
   return [h('div.nums',numero(md.toLocaleString('pt-BR',{maximumFractionDigits:1}),'dias de jogo por pessoa, em média'),numero(pc(q.filter(n=>n>1).length,q.length),'jogaram em mais de um dia')),
    h('div.grade',V.length>0&&barras('Voltaram a jogar',V.map(x=>[x.d===1?'1 dia depois ou mais':`${x.d} dias depois ou mais`,x.n/x.de,`${x.n} de ${x.de} (${pc(x.n,x.de)})`]),1),barras('Dias de jogo por pessoa',F.map(([t,n])=>[t,n,pl(n,'pessoa','pessoas')])),
     DD.emails.length>0&&barras('Voltaram até 7 dias depois do e-mail automático',DD.emails.map(x=>[AUTO[x.tipo],x.v/x.n,`${x.v} de ${x.n} (${pc(x.v,x.n)})`]),1))]},
 curso:()=>{const N=DD.plantas,t=DD.contas,f=(a,n)=>[a,n,`${nn(n)} (${pc(n,t)})`],em=i=>N.filter(n=>n>0&&n<40&&Math.floor(n/4)===i).length;
   return [h('div.nums',numero(pc(DD.comecaram,t),'começaram o curso'),numero(pc(N.filter(n=>n>=40).length,t),'concluíram'),numero(nn(DD.certificados),+DD.certificados===1?'certificado':'certificados')),
    h('div.grade',barras('Até onde chegaram',[f('Criaram a conta',t),f('Começaram',DD.comecaram),...[...Array(10)].map((_,i)=>f(`Completaram o canteiro ${i+1}`,N.filter(n=>n>=4*i+4).length))],t),
     barras('Onde estão agora',[['Não começaram',N.filter(n=>!n).length],...[...Array(10)].map((_,i)=>[`Canteiro ${i+1}`,em(i)]),['Concluíram',N.filter(n=>n>=40).length]].map(([a,n])=>[a,n,nn(n)])))]},
 erros:()=>{const T=DD.erros.filter(x=>+x.dif>0).map(x=>({...x,nm:nomeK(x.item).map(limpo)})).filter(x=>x.nm[0]),L=[['Palavras',k=>!/^[-§#]/.test(k)],['Afixos',k=>k[0]==='-'],['Frases',k=>k[0]==='#'],['Regras',k=>k[0]==='§']].map(([t,g])=>[t,T.filter(x=>g(x.item)).slice(0,8)]).filter(x=>x[1].length);
   return L.length?[h('p.nota','Índice de dificuldade: 0 é sem erros, 100 é errar sempre.'),h('div.grade',L.map(([t,v])=>barras(t,v.map(x=>[[h('b',x.nm[0]),x.nm[1]&&h('small',' '+x.nm[1])],+x.dif,`${x.dif} (${pl(x.pessoas,'pessoa','pessoas')})`]),100)))]:[h('p.vazio','Ainda não há respostas registradas.')]}};
const dados=()=>[DD?[abas([['uso','Uso'],['volta','Retorno'],['curso','Curso'],['erros','Dificuldades']],aba,k=>{aba=k;ir('dados')},'Análise'),VER[aba]()]:[h('p.vazio','Abrindo…'),(rpc('admin_dados').then(x=>{DD=x;if(sec==='dados'&&J.vivo())ir('dados')}).catch(x=>{if(sec==='dados')diz(falha(x),1)}),null)]];

const PAG={pessoas:{t:'Pessoas',f:pessoas},dados:{t:'Dados',f:dados},relatos:{t:'Relatos',f:relatos},emails:{t:'E-mails',f:emails},escrever:{t:'Escrever e-mail',f:escrever,v:'emails'},auto:{t:'',f:auto,v:'emails'},recado:{t:'Recado no jogo',f:recado},bilhete:{t:'Bilhete',f:bilhete},livro:{t:'Livro',f:livro}};
const estilo=new Promise((ok,no)=>{const l=document.createElement('link');l.rel='stylesheet';l.href='painel.css?v=5';l.onload=ok;l.onerror=()=>{l.remove();no({off:1})};document.head.append(l)});
async function abre(){const u=J.eu();try{await estilo;if(!D||!tela1||!A.contains(tela1))A.replaceChildren(h('p.carrega','Abrindo…'));await carrega();if(J.eu()!==u||!J.vivo())return;if(!tela1||!A.contains(tela1))A.replaceChildren(menu1=h('div.menu1'),tela1=h('section.tela1'));ir()}
  catch(x){if(J.eu()!==u||!J.vivo())return;A.replaceChildren(h('div.carrega',h('p',falha(x)),h('div.acoes',h('button.go',{onclick:abre},'Tentar de novo'),h('button.lk',{onclick:()=>J.menu()},'Voltar ao jogo'))))}}

/* o botão de voltar do aparelho sobe um nível; devolve falso quando já está no alto, e o jogo assume */
return {abre,selos,volta:()=>{const v=PAG[sec]?.v;if(!v&&(!sec||LARGA.matches))return false;ir(v||'');return true}}}
