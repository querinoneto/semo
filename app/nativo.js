/* ligação do jogo com o Android: botão voltar e certificado */
(()=>{const P=window.Capacitor?.Plugins;if(!P?.App)return;
P.App.addListener('backButton',e=>{if(e.canGoBack)history.back();else P.App.minimizeApp()});
const b64=b=>new Promise((ok,no)=>{const r=new FileReader;r.onload=()=>ok(r.result.split(',')[1]);r.onerror=no;r.readAsDataURL(b)});
window.claude={use:async n=>n==='downloads'?{save:async({filename,data})=>{const {uri}=await P.Filesystem.writeFile({path:filename,data:await b64(data),directory:'CACHE'});try{await P.Share.share({title:'Certificado do Semo',files:[uri]})}catch(e){if(!/cancel/i.test(e?.message||''))throw e}}}:null};
})();
