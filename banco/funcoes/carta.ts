// Semo: o modelo dos e-mails, usado por todas as funções que enviam mensagens (novidades, convites e senha).
export const SITE = 'https://semo.app.br/', CONTATO = 'suporte@semo.app.br';
export const esc = (t: string) => t.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
// aparência do jogo: céu, cartão creme, jardim e terra. Os desenhos ficam em email/ no site (topo.png e chao.png).
const F = "font-family:'Baloo 2',Nunito,'Trebuchet MS',Verdana,sans-serif;";
// texto ajustado nos dois lados, com as palavras divididas por sílaba (hífen que só aparece quando a linha quebra). O Esperanto não se divide.
const SIL = /([aeiouáàâãéêíóôõúü][bcdfghjklmnpqrstvwxyzç]*?)(?=(?:[bcdfgptv][lr]|[cln]h|[qg]u|[bcdfghjklmnpqrstvwxyzç])[aeiouáàâãéêíóôõúü])/gi;
const silabas = (t: string) => t.replace(/[^\s]+/g, (x) => /[@/\dĉĝĥĵŝŭ&;<>]|\w\.\w/i.test(x) ? x : x.replace(/[A-Za-zÀ-ÿ]{5,}/g, (w) => w === w.toUpperCase() || w === 'Semo' ? w : w.replace(SIL, (m, a, k) => { const p = k + a.length; return p < 2 || w.length - p < 2 ? m : m + '\u00ad'; })));
const link = (t: string) => t.split(/(https:\/\/[^\s<]+[^\s<.,;:!?)])/).map((x, i) => i % 2 ? `<a href="${esc(x)}" style="color:#1c5a35;text-decoration:underline;word-break:break-word">${esc(x)}</a>` : esc(silabas(x)).replace(/e-mails?/gi, '<span style="white-space:nowrap">$&</span>')).join('');
export const carta = (titulo: string, texto: string, botao: [string, string], rodape: string) =>
  `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light only"><meta name="supported-color-schemes" content="light only"><title>${esc(titulo)}</title>
<style>:root{color-scheme:light only}@font-face{font-family:'Baloo 2';font-weight:500;src:url(${SITE}fonts/baloo-2-latin-500-normal.woff2) format('woff2')}@font-face{font-family:'Baloo 2';font-weight:700;src:url(${SITE}fonts/baloo-2-latin-700-normal.woff2) format('woff2')}@font-face{font-family:'Baloo 2';font-weight:500;src:url(${SITE}fonts/baloo-2-latin-ext-500-normal.woff2) format('woff2');unicode-range:U+100-17F}@media (min-width:640px){.fora{padding:28px 0!important}.quadro{border-radius:28px!important}.topo{border-radius:28px 28px 0 0!important}.terra{border-radius:0 0 28px 28px!important}.lado{padding:0 44px!important}.card{padding:34px 36px!important}}</style></head>
<body style="margin:0;padding:0;background:#d3f3c6"><div style="display:none;max-height:0;overflow:hidden">${esc(texto.replace(/\s+/g, ' ').slice(0, 110))}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" bgcolor="#d3f3c6"><tr><td class="fora" align="center" style="padding:0">
<table role="presentation" class="quadro" width="100%" cellpadding="0" cellspacing="0" bgcolor="#a5e2f7" style="max-width:600px;background:#a5e2f7;border-collapse:separate">
<tr><td class="topo" align="center" style="font-size:0;line-height:0"><a href="${SITE}" style="text-decoration:none;color:#17301f"><img class="topo" src="${SITE}email/topo.png" width="600" alt="Semo" style="display:block;width:100%;max-width:600px;height:auto;border:0;${F}font-size:40px;line-height:1.5;color:#17301f"></a></td></tr>
<tr><td class="lado" style="padding:0 16px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td class="card" bgcolor="#fffbe8" style="background:#fffbe8;border-radius:24px;padding:26px 22px;${F}font-weight:500;color:#17301f;font-size:15.5px;line-height:1.5">
<h1 style="${F}font-weight:700;font-size:25px;line-height:1.2;margin:0 0 16px;color:#17301f;text-align:center;text-wrap:balance">${esc(titulo)}</h1>
${texto.split(/\n{2,}/).map((p) => `<p style="margin:0 0 14px;text-align:justify">${link(p.trim()).replace(/\n/g, '<br>')}</p>`).join('')}
<table role="presentation" cellpadding="0" cellspacing="0" align="center" style="margin:22px auto 4px"><tr><td bgcolor="#1c5a35" style="background:#1c5a35;border-radius:99px"><a href="${botao[1]}" style="display:block;padding:11px 30px;${F}font-size:17px;font-weight:700;line-height:1.3;color:#fffbe8;text-decoration:none">${esc(botao[0])}</a></td></tr></table>
</td></tr></table></td></tr>
<tr><td style="font-size:0;line-height:0"><img src="${SITE}email/chao.png" width="600" alt="" style="display:block;width:100%;max-width:600px;height:auto;border:0"></td></tr>
<tr><td class="terra" align="center" bgcolor="#8a5a38" style="background:#8a5a38;padding:6px 22px 24px;${F}font-weight:500;font-size:12px;line-height:1.5;color:#f3e3cf;text-align:center">${rodape}</td></tr>
</table></td></tr></table></body></html>`;
