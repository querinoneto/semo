/* Texto corrido vai sempre até o fim da linha: palavra longa se divide por sílaba, com hífen, em vez de descer inteira
   e deixar um vazio à direita. Vale para tudo o que aparecer na página, inclusive avisos e janelas abertas depois.
   Ficam de fora o Esperanto, os links, os endereços e o que a pessoa escreveu. */
{
  const V='aeiouáàâãéêíóôõúü',C='bcdfghjklmnpqrstvwxyzç',SO='p,label,li,dd',FORA='[lang=eo],a,b,button,textarea,input,.em,.qm,.txt,[data-livre]',
   SIL=new RegExp(`([${V}][${C}]*?)(?=(?:[bcdfgptv][lr]|[cln]h|[qg]u|[${C}])[${V}])`,'gi'),
   divide=w=>{const n=w.length;return w.replace(SIL,(m,a,i)=>{const p=i+a.length;return p<2||n-p<3?m:m+'\u00ad'})},
   texto=t=>t.replace(/[^\s]+/g,x=>/[@/\d]|\w\.\w/.test(x)?x:x.replace(/([Ee])-(?=mail)/,'$1-\u2060').replace(/[A-Za-zÀ-ÿ]{5,}/g,divide));
  const passa=e=>{const T=document.createTreeWalker(e,4),L=[];while(T.nextNode())L.push(T.currentNode);
    for(const n of L){const p=n.parentElement;if(!p||!p.closest(SO)||p.closest(FORA)||/\u00ad/.test(n.data))continue;const x=texto(n.data);if(x!==n.data)n.data=x}};
  new MutationObserver(M=>{for(const m of M)for(const n of m.addedNodes){const e=n.nodeType===1?n:n.parentElement;if(e?.isConnected){passa(e);marca(e)}}}).observe(document.documentElement,{childList:true,subtree:true});
  /* Texto justificado: testa pequenas diferenças entre as letras, quase invisíveis, e fica com a que deixa as linhas mais
     cheias antes de esticar. Assim os espaços entre as palavras não crescem demais. */
  const OP=[0,-.004,.004,-.008,.008,-.012,.012,-.016,.016,.02],fila=new Set();let pede=0;
  const folga=p=>{const W=p.clientWidth-parseFloat(getComputedStyle(p).paddingLeft)-parseFloat(getComputedStyle(p).paddingRight),R=document.createRange(),L=[];R.selectNodeContents(p);
    for(const q of R.getClientRects()){if(!q.width)continue;const y=(q.top+q.bottom)/2,l=L.find(l=>Math.abs(l.y-y)<q.height*.5);if(l){l.a=Math.min(l.a,q.left);l.b=Math.max(l.b,q.right)}else L.push({y,a:q.left,b:q.right})}
    let s=0;for(const l of L.slice(0,-1)){const f=Math.max(0,1-(l.b-l.a)/W);s+=f**3}return s+L.length*1e-4};
  const enche=E=>{E=E.filter(p=>p.isConnected&&p.clientWidth&&!p.querySelector('br'));if(!E.length)return;const M=E.map(()=>[9,0]);
    for(const p of E)p.style.textAlign='left';
    for(const o of OP){for(const p of E)p.style.letterSpacing=o?o+'em':'';E.forEach((p,i)=>{const f=folga(p);if(f<M[i][0]-1e-6)M[i]=[f,o]})}
    E.forEach((p,i)=>{p.style.letterSpacing=M[i][1]?M[i][1]+'em':'';p.style.textAlign=''})};
  const JU='.jus,.susp,.just main p:not(.c,.vt),.just main li',roda=()=>{pede=0;const E=[...fila];fila.clear();enche(E)},
   marca=e=>{const E=[...(e.matches?.(JU)?[e]:[]),...(e.querySelectorAll?.(JU)||[])];if(!E.length)return;E.forEach(p=>fila.add(p));if(!pede)pede=requestAnimationFrame(roda)};
  window.enche=p=>marca(p);let lar=innerWidth;addEventListener('resize',()=>{if(innerWidth!==lar){lar=innerWidth;marca(document.body)}});document.fonts?.ready.then(()=>document.body&&marca(document.body));
  const ja=()=>{passa(document.body);marca(document.body)};document.body?ja():addEventListener('DOMContentLoaded',ja);
}
