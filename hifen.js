/* Texto corrido vai sempre até o fim da linha: palavra longa se divide por sílaba, com hífen, em vez de descer inteira
   e deixar um vazio à direita. Vale para tudo o que aparecer na página, inclusive avisos e janelas abertas depois.
   Ficam de fora o Esperanto, os links, os endereços e o que a pessoa escreveu. */
{
  const V='aeiouáàâãéêíóôõúü',C='bcdfghjklmnpqrstvwxyzç',SO='p,label,li,dd',FORA='[lang=eo],a,b,button,textarea,input,.em,.qm,.txt,[data-livre]',
   SIL=new RegExp(`([${V}][${C}]*?)(?=(?:[bcdfgptv][lr]|[cln]h|[qg]u|[${C}])[${V}])`,'gi'),
   divide=w=>{const n=w.length;return w.replace(SIL,(m,a,i)=>{const p=i+a.length;return p<3||n-p<3?m:m+'\u00ad'})},
   texto=t=>t.replace(/[^\s]+/g,x=>/[@/\d]|\w\.\w/.test(x)?x:x.replace(/([Ee])-(?=mail)/,'$1-\u2060').replace(/[A-Za-zÀ-ÿ]{7,}/g,divide));
  const passa=e=>{const T=document.createTreeWalker(e,4),L=[];while(T.nextNode())L.push(T.currentNode);
    for(const n of L){const p=n.parentElement;if(!p||!p.closest(SO)||p.closest(FORA)||/\u00ad/.test(n.data))continue;const x=texto(n.data);if(x!==n.data)n.data=x}};
  new MutationObserver(M=>{for(const m of M)for(const n of m.addedNodes){const e=n.nodeType===1?n:n.parentElement;if(e?.isConnected)passa(e)}}).observe(document.documentElement,{childList:true,subtree:true});
  const ja=()=>passa(document.body);document.body?ja():addEventListener('DOMContentLoaded',ja);
}
