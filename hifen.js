/* Composição dos textos. Regras do site inteiro, também para o que for aberto ou criado depois:
   1. texto de mais de uma linha fica ajustado nos dois lados, nunca só à esquerda;
   2. o espaço entre as palavras não pode crescer: quem resolve a sobra é a divisão das palavras por sílaba, com hífen.
   Para garantir isso, a página não deixa a escolha das quebras com o navegador: mede cada pedaço e escolhe o conjunto
   de linhas com os espaços mais regulares. Ficam de fora títulos, botões, perguntas do jogo e o Esperanto, que não se divide. */
{
  const V='aeiouáàâãéêíóôõúü',C='bcdfghjklmnpqrstvwxyzç',SHY='\u00ad',NB='\u00a0',WJ='\u2060',
   SIL=new RegExp(`([${V}][${C}]*?)(?=(?:[bcdfgptv][lr]|[cln]h|[qg]u|[${C}])[${V}])`,'gi'),
   EO='[lang=eo],b:not(.just b),.em',
   FORA='h1,h2,h3,button,textarea,select,option,svg,script,style,.qm,.sent,[data-livre]';
  /* sílabas: ao menos a letras antes e d depois do hífen */
  const divide=(w,a,d)=>w.replace(SIL,(m,x,i)=>{const p=i+x.length;return p<a||w.length-p<d?m:m+SHY}),
   silabas=(t,min,a,d)=>t.replace(/[^\s\u00a0]+/g,x=>/[@/\d]|[\wÀ-ÿ]\.[\wÀ-ÿ]/.test(x)?x:x.replace(new RegExp(`[A-Za-zÀ-ÿ]{${min},}`,'g'),w=>w===w.toUpperCase()||w==='Semo'?w:divide(w,a,d)));
  const limpo=t=>t.replace(/[\u00ad\u2060\u200b]/g,''),guarda=new WeakMap(),feito=new WeakMap();
  const nos=e=>{const T=document.createTreeWalker(e,4),L=[];while(T.nextNode())L.push(T.currentNode);return L};
  const bloco=n=>{let e=n.parentElement;while(e&&/^(inline|contents)/.test(getComputedStyle(e).display))e=e.parentElement;return e};
  const base=n=>{const g=guarda.get(n);return g&&g.p===n.data?g.b:limpo(n.data)},poe=(n,t,b)=>{if(n.data!==t)n.data=t;guarda.set(n,{p:t,b})};
  /* a largura das letras é medida num canvas, à parte: nada na página muda de lugar durante a conta.
     (No iPhone, um texto mais largo que a tela, mesmo por um instante, faz a página inteira crescer.) */
  const cx=document.createElement('canvas').getContext('2d'),meu=new WeakSet(),larg=new Map(),
   mede=(t,f)=>{const k=f+'|'+t;let w=larg.get(k);if(w===undefined){cx.font=f;w=cx.measureText(t).width;larg.size>6000&&larg.clear();larg.set(k,w)}return w};
  const solta=(p,N,B)=>{if(!meu.has(p))return;p.style.letterSpacing=p.style.textAlign=p.style.overflowWrap='';N.forEach((n,i)=>poe(n,B[i],B[i]));meu.delete(p)};
  const comp=(p,sobra=.6)=>{
    if(!p.clientWidth||p.querySelector('svg,img,button,select,input'))return;
    const N=nos(p).filter(n=>n.data&&bloco(n)===p);if(!N.length)return;
    const B=N.map(base);solta(p,N,B);
    const s=getComputedStyle(p),fs=parseFloat(s.fontSize);if(!/^(start|left|justify|-webkit-auto)$/.test(s.textAlign))return;
    const lh=parseFloat(s.lineHeight)||1.4*fs,R=document.createRange(),linhas=()=>{R.selectNodeContents(p);const L=[...R.getClientRects()].filter(r=>r.width);return L.length?(Math.max(...L.map(r=>r.bottom))-Math.min(...L.map(r=>r.top)))/lh:0};
    if(linhas()<1.55)return;
    const W=p.clientWidth-parseFloat(s.paddingLeft)-parseFloat(s.paddingRight)-sobra;if(!(W>40))return;
    const pre=/pre/.test(s.whiteSpace),junto=N.map(n=>!!n.parentElement.closest('.nb')),eo=N.map(n=>!!n.parentElement.closest(EO));
    /* espaços seguidos valem um só, como na tela */
    const F=N.map((n,i)=>{const b=pre?B[i]:B[i].replace(/[ \t\n\r]+/g,' ');return eo[i]?b:silabas(b,4,2,2)}),
     fonte=N.map(n=>{const c=getComputedStyle(n.parentElement);return `${c.fontStyle} ${c.fontWeight} ${c.fontSize} ${c.fontFamily}`});
    /* K: cada letra, com a posição em que começa e acaba numa linha única */
    const K=[],corte=new Set();let x=0,fimEsp=true;
    N.forEach((n,i)=>{if(i){const a=document.createRange();a.setStartAfter(N[i-1]);a.setEndBefore(n);if(a.cloneContents().querySelector('br')){corte.add(K.length);fimEsp=true}}
      const t=F[i],re=/[ \n]|[^ \n]+/g;let m;while(m=re.exec(t)){const q=m[0];if(q===' '||q==='\n'){const w=q===' '&&!(fimEsp&&!pre)?mede(' ',fonte[i]):0;K.push([i,q,x,x+w]);x+=w;if(q==='\n')corte.add(K.length);fimEsp=true;continue}
        let ac='';for(const c of q.split('')){const a=x+mede(ac,fonte[i]);if(c!==SHY&&c!==WJ)ac+=c;K.push([i,c,a,x+mede(ac,fonte[i])])}x+=mede(ac,fonte[i]);fimEsp=false}});
    const hw=mede('-',fonte[0]),vis=c=>c!==' '&&c!==SHY&&c!==WJ&&c!=='\n',segs=[];
    let ant=-1,letras=0,esp=0,ini=null,Q=[];
    const fecha=()=>{if(ant>=0&&ini!==null)segs.push({ini,Q:[...Q,{k:-1,d:K[ant][3],e:0,l:letras,s:esp,t:0}]});ini=null};
    /* tamanho do endereço inteiro: os curtos, como suporte@semo.app.br, não se quebram */
    const inteiro=k=>{let a=k,b=k;while(K[a-1]&&/\S/.test(K[a-1][1]))a--;while(K[b+1]&&/\S/.test(K[b+1][1]))b++;return b-a+1};
    const conta=(k,d)=>{let j=k+d,m=0;while(K[j]&&/[A-Za-zÀ-ÿ\u00ad]/.test(K[j][1])){if(K[j][1]!==SHY)m++;j+=d}return m};
    /* pontos onde a linha pode acabar: espaço, sílaba, hífen que a palavra já tem, ou endereço longo */
    for(let k=0;k<K.length;k++){if(corte.has(k))fecha();const c=K[k][1];if(!vis(c))continue;
      if(ini===null){ini=K[k][2];Q=[];letras=0;esp=0}
      else{let tipo=0,onde=-1;for(let j=ant+1;j<k;j++){if(K[j][1]===' '){tipo=1;onde=j}else if(K[j][1]===SHY&&!tipo){tipo=2;onde=j}}
        const a1=K[ant],a2=K[ant-1]||[0,''],a3=K[ant-2]||[0,''],L=/[\wÀ-ÿ]/;
        if(!tipo&&k===ant+1){if(a1[1]==='-'&&L.test(c)&&L.test(a2[1])&&L.test(a3[1])&&!eo[a1[0]]){tipo=3;onde=ant}
          /* endereço longo: depois de @, de barra ou de ponto, mas sem deixar só o final (com, br) na outra linha */
          else if(/[@./]/.test(a1[1])&&/[a-z]/i.test(c)&&/[a-z\d]/i.test(a2[1])&&(a1[1]!=='.'||conta(ant,1)>3)&&inteiro(ant)>24){tipo=4;onde=ant}}
        if(tipo&&junto[K[onde][0]]&&K[k][0]===K[onde][0])tipo=0;
        if(tipo){Q.push({k:onde,d:a1[3],e:K[k][2],l:letras,s:esp,t:tipo});if(tipo===1){esp++;letras++}}}
      letras++;ant=k}
    fecha();
    /* o espaço entre as letras quase não muda: aberto demais, o texto fica ralo */
    const OP=[0,-.004,.004,-.008,.008,-.012,.012];let me=null;
    for(const g of segs)for(const u of g.Q)if(u.t===2)u.h=.35+(conta(u.k,-1)<3?.35:0)+(conta(u.k,1)<3?.6:0);
    for(const ls of OP){let tot=Math.abs(ls)*22,qs=[];
      for(const g of segs){const q=g.Q,n=q.length,D=Array(n+1).fill(Infinity),A=Array(n+1).fill(-1);D[0]=0;
        for(let j=1;j<=n;j++){const u=q[j-1],ult=u.k<0;
          for(let i=j-1;i>=0;i--){const a=i?q[i-1]:null,x0=a?a.e:g.ini,l0=a?a.l+(a.t===1?1:0):0,s0=a?a.s+(a.t===1?1:0):0,
             w=u.d-x0+(u.l-l0)*ls*fs+(u.t===2?hw:0);if(w>W){if(j-i>1||i===0)break;continue}
            if(D[i]===Infinity)continue;const ne=u.s-s0,so=(W-w)/fs;
            let c=ult?(w<2.2*fs&&i?a.t===2?8:2.5:0):(ne>0?(so/ne/.12)**4:so<.3?0:400+so*40)+.12;
            if(u.t===4)c+=3;if(u.t===2)c+=u.h+(a&&a.t===2?.4:0);
            if(D[i]+c<D[j]){D[j]=D[i]+c;A[j]=i}}}
        if(D[n]===Infinity){tot=Infinity;break}
        tot+=D[n];for(let j=A[n];j>0;j=A[j])qs.push(q[j-1].k)}
      if(tot<(me?me.t:Infinity)-1e-6)me={t:tot,ls,qs}}
    meu.add(p);p.style.textAlign='justify';
    if(!me){N.forEach((n,i)=>poe(n,eo[i]?B[i]:silabas(B[i],7,3,3),B[i]));return}
    const fica=new Set(me.qs),T=N.map(()=>'');
    K.forEach(([i,c],k)=>{T[i]+=c===' '?(fica.has(k)||!fica.size||!K[k+1]||corte.has(k+1)?' ':NB):c===SHY?(fica.has(k)?c:''):c==='-'&&!fica.has(k)&&K[k+1]&&/[\wÀ-ÿ]/.test(K[k+1][1])?c+WJ:/[@./]/.test(c)&&fica.has(k)?c+'\u200b':c==='/'?c+WJ:c});
    /* se a caixa estreitar antes da próxima conta, a linha quebra onde for preciso, sem nunca passar da borda */
    p.style.overflowWrap='anywhere';p.style.letterSpacing=me.ls?me.ls+'em':'';N.forEach((n,i)=>poe(n,T[i],B[i]));
    if(Math.round(linhas())>me.qs.length+segs.length&&sobra<16)comp(p,sobra*2+1)};
  const fila=new Set();let pede=0;
  const roda=()=>{pede=0;const E=[...fila];fila.clear();for(const p of E)if(p.isConnected){try{comp(p)}catch(x){p.style.textAlign='justify'}feito.set(p,p.clientWidth)}};
  const RO=new ResizeObserver(L=>{for(const x of L){const p=x.target;if(feito.get(p)!==p.clientWidth)fila.add(p)}if(fila.size)roda()});
  const marca=e=>{const S=new Set();for(const n of e.nodeType===3?[e]:nos(e)){if(!/[A-Za-zÀ-ÿ]{2}/.test(n.data)||!n.parentElement||n.parentElement.closest(FORA))continue;const p=bloco(n);if(p&&p!==document.body&&!p.matches('[lang=eo]'))S.add(p)}
    for(const p of S){fila.add(p);RO.observe(p)}if(fila.size&&!pede)pede=requestAnimationFrame(roda)};
  window.enche=p=>marca(p);
  new MutationObserver(M=>{const S=new Set();for(const m of M)for(const n of m.addedNodes){if(n.isConnected)S.add(n)}S.forEach(marca)}).observe(document.documentElement,{childList:true,subtree:true});
  const ja=()=>{larg.clear();marca(document.body)};/* letra que acabou de chegar tem outra medida */document.fonts?.ready.then(()=>document.body&&ja());document.fonts?.addEventListener?.('loadingdone',()=>document.body&&ja());document.body?ja():addEventListener('DOMContentLoaded',ja);
}
