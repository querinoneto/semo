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
   silabas=(t,min,a,d)=>t.replace(/[^\s\u00a0]+/g,x=>/[@/\d]|[\wÀ-ÿ]\.[\wÀ-ÿ]/.test(x)?x:x.replace(new RegExp(`[A-Za-zÀ-ÿ]{${min},}`,'g'),w=>w===w.toUpperCase()?w:divide(w,a,d)));
  const limpo=t=>t.replace(/[\u00ad\u2060\u200b]/g,''),guarda=new WeakMap(),feito=new WeakMap();
  const nos=e=>{const T=document.createTreeWalker(e,4),L=[];while(T.nextNode())L.push(T.currentNode);return L};
  const bloco=n=>{let e=n.parentElement;while(e&&/^(inline|contents)/.test(getComputedStyle(e).display))e=e.parentElement;return e};
  const base=n=>{const g=guarda.get(n);return g&&g.p===n.data?g.b:limpo(n.data)},poe=(n,t,b)=>{if(n.data!==t)n.data=t;guarda.set(n,{p:t,b})};
  const comp=(p,sobra=.6)=>{
    const s=getComputedStyle(p),fs=parseFloat(s.fontSize);if(!p.clientWidth)return;
    const pre=/pre/.test(s.whiteSpace),N=nos(p).filter(n=>n.data&&bloco(n)===p&&!n.parentElement.closest('svg,button,select'));if(!N.length)return;
    p.style.letterSpacing='';p.style.textAlign='';
    const B=N.map(n=>{let b=base(n);if(!pre)b=b.replace(/[ \t\n\r]+/g,' ');return b}),
     F=N.map((n,i)=>n.parentElement.closest(EO)?B[i]:silabas(B[i],4,2,2));
    N.forEach((n,i)=>poe(n,F[i],B[i]));
    /* a largura só vale depois de devolver as quebras ao texto */
    const W=p.clientWidth-parseFloat(s.paddingLeft)-parseFloat(s.paddingRight)-sobra;
    const lh=parseFloat(s.lineHeight)||1.4*fs,R=document.createRange(),fim=()=>N.forEach((n,i)=>poe(n,n.parentElement.closest(EO)?B[i]:silabas(B[i],7,3,3),B[i]));if(!(W>40))return fim();
    R.selectNodeContents(p);const alt=[...R.getClientRects()].filter(r=>r.width);if(!alt.length)return fim();
    const topo=Math.min(...alt.map(r=>r.top)),pe=Math.max(...alt.map(r=>r.bottom));
    if(pe-topo<1.55*lh||s.textAlign==='center'||s.textAlign==='right')return fim();
    /* mede tudo numa linha só */
    const ws=p.style.whiteSpace;p.style.whiteSpace=pre?'pre':'nowrap';p.style.textAlign='left';
    const K=[];N.forEach((n,i)=>{for(let j=0;j<F[i].length;j++)K.push([i,j,F[i][j]])});
    const ret=k=>{R.setStart(N[K[k][0]],K[k][1]);R.setEnd(N[K[k][0]],K[k][1]+1);return R.getBoundingClientRect()},vis=c=>c!==' '&&c!==SHY&&c!==WJ&&c!=='\n';
    /* pontos onde a linha pode acabar: espaço, sílaba, ou hífen que a palavra já tem */
    const Q=[];let ant=-1,letras=0,esp=0,ini=null,segs=[],y0=null;
    const abre=k=>{const r=ret(k);ini=r.left;y0=r.top;Q.length=0;letras=0;esp=0};
    const fecha=()=>{if(ant<0||ini===null)return;segs.push({ini,Q:[...Q,{k:-1,d:ret(ant).right,e:0,l:letras,s:esp,t:0}]});ini=null};
    for(let k=0;k<K.length;k++){const c=K[k][2];if(!vis(c))continue;
      const r0=ini===null?null:0;if(ini===null)abre(k);
      else{ /* há quebra entre ant e k? */
        const r=ret(k);if(r.top-y0>.7*lh){fecha();abre(k)}
        else{let tipo=0,onde=-1;for(let j=ant+1;j<k;j++){if(K[j][2]===' '){tipo=1;onde=j}else if(K[j][2]===SHY&&!tipo){tipo=2;onde=j}}
          if(!tipo&&k===ant+1&&K[ant][2]==='-'&&/[\wÀ-ÿ]/.test(c)&&ant>1&&/[\wÀ-ÿ]/.test(K[ant-1][2])&&/[\wÀ-ÿ]/.test(K[ant-2][2])&&!N[K[ant][0]].parentElement.closest(EO)){tipo=3;onde=ant}
          /* endereços muito longos: depois de @, ponto ou barra, sem hífen */
          if(!tipo&&k===ant+1&&/[@./]/.test(K[ant][2])&&/[a-z]/i.test(c)&&ant>0&&/[a-z\d]/i.test(K[ant-1][2])){tipo=4;onde=ant}
          /* nada de quebra dentro do que tem de ficar junto */
          if(tipo&&N[K[onde][0]].parentElement.closest('.nb')&&N[K[k][0]]===N[K[onde][0]])tipo=0;
          if(tipo){Q.push({k:onde,d:ret(ant).right,e:r.left,l:letras,s:esp,t:tipo});if(tipo===1){esp++;letras++}}}}
      letras++;ant=k}
    fecha();
    /* largura do hífen */
    const h=document.createElement('span');h.textContent='-';p.append(h);const hw=h.getBoundingClientRect().width;h.remove();
    p.style.whiteSpace=ws;p.style.textAlign='';
    const OP=[0,-.004,.004,-.008,.008,-.012,.012,.016,.02,.024,.03,.036],fica=new Set();let me=null;
    for(const ls of OP){let tot=Math.abs(ls)*22,pior=0,qs=[];
      for(const g of segs){const q=g.Q,n=q.length,D=Array(n+1).fill(Infinity),A=Array(n+1).fill(-1);D[0]=0;
        for(let j=1;j<=n;j++){const u=q[j-1],ult=u.k<0;
          for(let i=j-1;i>=0;i--){const a=i?q[i-1]:null,x0=a?a.e:g.ini,l0=a?a.l+(a.t===1?1:0):0,s0=a?a.s+(a.t===1?1:0):0,
             w=u.d-x0+(u.l-l0)*ls*fs+(u.t===2?hw:0);if(w>W){if(j-i>1||i===0)break;continue}
            if(D[i]===Infinity)continue;const ne=u.s-s0,so=(W-w)/fs;
            let c=ult?(w<2.2*fs&&i?2.5:0):(ne>0?(so/ne/.12)**4:so<.3?0:400+so*40)+.12;
            if(u.t===4)c+=3;if(u.t===2){c+=.35;const k=u.k,ch=d=>{let j=k+d,m=0;while(K[j]&&/[A-Za-zÀ-ÿ\u00ad]/.test(K[j][2])){if(K[j][2]!==SHY)m++;j+=d}return m};if(ch(-1)<3)c+=.35;if(ch(1)<3)c+=.6;if(a&&a.t===2)c+=.4}
            if(D[i]+c<D[j]){D[j]=D[i]+c;A[j]=i}}}
        if(D[n]===Infinity){tot=Infinity;break}
        tot+=D[n];for(let j=A[n];j>0;j=A[j])qs.push(q[j-1].k)}
      if(tot<(me?me.t:Infinity)-1e-6)me={t:tot,ls,qs}}
    if(!me){p.style.textAlign='justify';return fim()}
    me.qs.forEach(k=>fica.add(k));
    const T=N.map(()=>'');K.forEach(([i,j,c],k)=>{T[i]+=c===' '?(fica.has(k)||!fica.size||K[k+1]===undefined?' ':NB):c===SHY?(fica.has(k)?c:''):c==='-'&&!fica.has(k)&&K[k+1]&&/[\wÀ-ÿ]/.test(K[k+1][2])?c+WJ:/[@./]/.test(c)&&fica.has(k)?c+'\u200b':c==='/'?c+WJ:c});
    N.forEach((n,i)=>poe(n,T[i],B[i]));p.style.letterSpacing=me.ls?me.ls+'em':'';p.style.textAlign='justify';
    /* se o navegador ainda quebrou mais do que o previsto, refaz com um pouco menos de largura */
    R.selectNodeContents(p);const nr=[...R.getClientRects()].filter(r=>r.width),nl=Math.round((Math.max(...nr.map(r=>r.bottom))-Math.min(...nr.map(r=>r.top)))/lh);
    if(nl>me.qs.length+segs.length&&sobra<16)return comp(p,sobra*2+1);
    if(p.scrollWidth>p.clientWidth+1){p.style.letterSpacing='';fim()}};
  const fila=new Set();let pede=0;
  const roda=()=>{pede=0;const E=[...fila];fila.clear();for(const p of E)if(p.isConnected){try{comp(p)}catch(x){p.style.whiteSpace='';p.style.textAlign='justify'}feito.set(p,p.clientWidth)}};
  const RO=new ResizeObserver(L=>{for(const x of L){const p=x.target;if(feito.get(p)!==p.clientWidth)fila.add(p)}if(fila.size)roda()});
  const marca=e=>{const S=new Set();for(const n of e.nodeType===3?[e]:nos(e)){if(!/[A-Za-zÀ-ÿ]{2}/.test(n.data)||!n.parentElement||n.parentElement.closest(FORA))continue;const p=bloco(n);if(p&&p!==document.body&&!p.matches('[lang=eo]'))S.add(p)}
    for(const p of S){fila.add(p);RO.observe(p)}if(fila.size&&!pede)pede=requestAnimationFrame(roda)};
  window.enche=p=>marca(p);
  new MutationObserver(M=>{const S=new Set();for(const m of M)for(const n of m.addedNodes){if(n.isConnected)S.add(n)}S.forEach(marca)}).observe(document.documentElement,{childList:true,subtree:true});
  const ja=()=>marca(document.body);document.fonts?.ready.then(()=>document.body&&ja());document.fonts?.addEventListener?.('loadingdone',()=>document.body&&ja());document.body?ja():addEventListener('DOMContentLoaded',ja);
}
