/* o que as páginas /livro e /doe têm em comum: os dados que o admin escolheu, o aviso por e-mail e o código Pix */
const $=i=>document.getElementById(i);
const API='https://pxnztbxmgfixhxekggvt.supabase.co',CHAVE='sb_publishable_85XkoLwxSBRJAVE40w45tg_xE4L_YkY';
const rpc=async(f,b={})=>{let r;try{r=await fetch(API+'/rest/v1/rpc/'+f,{method:'POST',headers:{apikey:CHAVE,'Content-Type':'application/json'},body:JSON.stringify(b)})}catch{throw{off:1}}
  const t=await r.text(),x=t?JSON.parse(t):null;if(!r.ok)throw{msg:x?.message};return x};
/* inscrição de quem quer ser avisado: a mesma lista de novidades da página inicial do jogo */
const avise=(e,frase,cor)=>{e.className='avise';e.innerHTML='<label for="aE"></label><div class="l"><input class="cx" id="aE" type="email" autocomplete="email" autocapitalize="none" maxlength="254" placeholder="Seu e-mail"><button class="go" id="aB">Avise-me</button></div><p class="er" id="aM" role="alert"></p><small>Você também recebe novidades do Semo. Cancele quando quiser.</small>';e.firstChild.textContent=frase;
  const i=$('aE'),b=$('aB'),diz=t=>$('aM').textContent=t,vai=async()=>{const v=i.value.trim().toLowerCase();if(b.disabled)return;if(!/^\S+@\S+\.\S{2,}$/.test(v)){diz(v?'Confira o e-mail: falta algo nele.':'Escreva o seu e-mail.');return i.focus()}b.disabled=true;diz('');
    try{await rpc('assinar_novidades',{endereco:v,versao:'5.0'});e.className='feito';e.setAttribute('role','status');e.textContent='Inscrição feita! Vamos avisar você por e-mail.'}
    catch(x){b.disabled=false;diz(x.off?'Sem internet. Tente de novo daqui a pouco.':x.msg==='email invalido'?'Confira o e-mail: ele não foi aceito.':'Não foi possível assinar agora. Tente de novo mais tarde.')}};
  b.onclick=vai;i.onkeydown=k=>{if(k.key==='Enter')vai()}};
/* Pix copia e cola, no padrão do Banco Central (BR Code). O código da doação vai no identificador e aparece no extrato de quem recebe */
const pix=({chave,nome,cidade,valor,codigo})=>{const s=(t,n)=>t.normalize('NFD').replace(/[^A-Za-z0-9 ]/g,'').replace(/ +/g,' ').trim().slice(0,n).trim().toUpperCase(),c=(i,v)=>i+String(v.length).padStart(2,'0')+v;
  let t=c('00','01')+c('26',c('00','br.gov.bcb.pix')+c('01',chave))+c('52','0000')+c('53','986')+c('54',valor.toFixed(2))+c('58','BR')+c('59',s(nome,25)||'SEMO')+c('60',s(cidade,15)||'BRASIL')+c('62',c('05',codigo||'***'))+'6304';
  let r=0xffff;for(let i=0;i<t.length;i++){r^=t.charCodeAt(i)<<8;for(let k=0;k<8;k++)r=r&0x8000?(r<<1^0x1021)&0xffff:r<<1&0xffff}return t+r.toString(16).toUpperCase().padStart(4,'0')};
