// Semo: envia as novidades pelo Brevo. Só atende a conta de admin: quem decide é o banco (sou_admin).
// Segredo da função: BREVO_API_KEY. Opcional: REMETENTE_EMAIL, se o remetente confirmado no Brevo for outro.
const SITE = 'https://semo.app.br/', CONTATO = 'suporte@semo.app.br', LOTE = 90, RODADAS = 3;
const CORS = { 'Access-Control-Allow-Origin': 'https://semo.app.br', 'Access-Control-Allow-Headers': 'authorization, apikey, content-type, prefer', 'Access-Control-Allow-Methods': 'POST, OPTIONS', Vary: 'Origin' };
const sai = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });
const erro = (message: string, status = 400) => sai({ message }, status);
const esc = (t: string) => t.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
// aparência do jogo: céu, cartão creme, jardim e terra. Os desenhos ficam em email/ no site (topo.png e chao.png).
const F = "font-family:'Baloo 2',Nunito,'Trebuchet MS',Verdana,sans-serif;";
// texto ajustado nos dois lados, com as palavras divididas por sílaba (hífen que só aparece quando a linha quebra). O Esperanto não se divide.
const SIL = /([aeiouáàâãéêíóôõúü][bcdfghjklmnpqrstvwxyzç]*?)(?=(?:[bcdfgptv][lr]|[cln]h|[qg]u|[bcdfghjklmnpqrstvwxyzç])[aeiouáàâãéêíóôõúü])/gi;
const silabas = (t: string) => t.replace(/[^\s]+/g, (x) => /[@/\dĉĝĥĵŝŭ&;<>]|\w\.\w/i.test(x) ? x : x.replace(/[A-Za-zÀ-ÿ]{5,}/g, (w) => w === w.toUpperCase() || w === 'Semo' ? w : w.replace(SIL, (m, a, k) => { const p = k + a.length; return p < 2 || w.length - p < 2 ? m : m + '\u00ad'; })));
const link = (t: string) => t.split(/(https:\/\/[^\s<]+[^\s<.,;:!?)])/).map((x, i) => i % 2 ? `<a href="${esc(x)}" style="color:#1c5a35;text-decoration:underline;word-break:break-word">${esc(x)}</a>` : esc(silabas(x)).replace(/e-mails?/gi, '<span style="white-space:nowrap">$&</span>')).join('');
// erros que valem para a conta toda: não adianta seguir com o resto da fila
const PARA = ['chave', 'ip', 'ativar', 'limite', 'remetente'];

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

type Carta = { para: string; assunto: string; html: string; texto: string; cancela?: string };

if (import.meta.main) Deno.serve(async (q) => {
  if (q.method === 'OPTIONS') return new Response(null, { headers: CORS });
  if (q.method !== 'POST') return erro('metodo', 405);
  const au = q.headers.get('authorization') ?? '', ak = q.headers.get('apikey') ?? '', B = Deno.env.get('SUPABASE_URL')!;
  const pg = async (f: string, b: unknown = {}) => {
    const r = await fetch(`${B}/rest/v1/rpc/${f}`, { method: 'POST', headers: { authorization: au, apikey: ak, 'Content-Type': 'application/json' }, body: JSON.stringify(b) });
    if (!r.ok) throw new Error('banco ' + r.status);
    const t = await r.text(); return t ? JSON.parse(t) : null;
  };
  try {
    if (!au || (await pg('sou_admin')) !== true) return erro('acesso negado', 403);
    const { acao, assunto = '', texto = '', envio, enderecos } = await q.json();
    const K = Deno.env.get('BREVO_API_KEY')?.trim(), DE = Deno.env.get('REMETENTE_EMAIL')?.trim() || CONTATO;
    if (!K) return erro('falta configurar', 503);
    // uma mensagem por pessoa: ninguém vê o endereço de ninguém, e cada uma leva o próprio link de cancelamento
    const uma = async (x: Carta): Promise<string> => {
      const r = await fetch('https://api.brevo.com/v3/smtp/email', { method: 'POST', headers: { 'api-key': K, 'Content-Type': 'application/json', accept: 'application/json' },
        body: JSON.stringify({ sender: { name: 'Semo', email: DE }, to: [{ email: x.para }], replyTo: { email: CONTATO }, subject: x.assunto, htmlContent: x.html, textContent: x.texto, ...(x.cancela ? { headers: { 'List-Unsubscribe': `<${x.cancela}>` } } : {}) }) });
      if (r.ok) { await r.body?.cancel(); return ''; }
      const t = await r.text(); console.error('brevo', r.status, t.slice(0, 300));
      if (/\bIP\b/.test(t) && r.status === 401) return 'ip';
      if (/activated|activation|disabled|suspended/i.test(t)) return 'ativar';
      return r.status === 401 || r.status === 403 ? 'chave' : r.status === 429 || r.status === 402 || /credit|limit/i.test(t) ? 'limite' : /sender/i.test(t) ? 'remetente' : 'brevo';
    };
    // envia de 10 em 10 e anota quem recebeu, mesmo que o resto falhe; um endereço recusado não para a fila
    const posta = async (L: Carta[], anota?: (e: string[]) => Promise<unknown>) => {
      let foram = 0, mal = '';
      for (let i = 0; i < L.length && !PARA.includes(mal); i += 10) {
        const P = L.slice(i, i + 10), R = await Promise.all(P.map((x) => uma(x).catch(() => 'brevo'))), S = P.filter((_, j) => !R[j]).map((x) => x.para);
        if (S.length) { foram += S.length; await anota?.(S); }
        mal = R.find((x) => PARA.includes(x)) ?? R.find(Boolean) ?? mal;
      }
      if (!foram) throw new Error(mal || 'brevo');
      return { foram, mal };
    };
    const msg = (para: string, chave: string, a: string, t: string): Carta => {
      const c = `${SITE}emails.html?c=${chave}`;
      return { para, assunto: a, cancela: c, html: carta(a, t, ['Abrir o Semo', SITE], `Você recebe este e-mail porque pediu as novidades do Semo.<br><a href="${c}" style="color:#f3e3cf;text-decoration:underline">Cancelar inscrição</a>`),
        texto: `${a}\n\n${t}\n\n${SITE}\n\nVocê recebe este e-mail porque pediu as novidades do Semo.\nCancelar inscrição: ${c}` };
    };
    const ok = (a: string, t: string) => a.trim().length >= 3 && a.length <= 120 && !/[\r\n]/.test(a) && t.trim().length >= 3 && t.length <= 8000;

    if (acao === 'teste') { // vai só para o próprio admin
      if (!ok(assunto, texto)) return erro('texto');
      const eu = await (await fetch(`${B}/auth/v1/user`, { headers: { authorization: au, apikey: ak } })).json();
      await posta([msg(eu.email, '', '[Teste] ' + assunto.trim(), texto.trim())]);
      return sai({ enviados: 1 });
    }
    if (acao === 'chamar') { // convite para criar conta: só a quem o admin já liberou e ainda não tem conta
      const V = Array.isArray(enderecos) ? enderecos : [];
      const L = (await pg('admin_convites')).lista.filter((x: { email: string; conta: boolean }) => !x.conta && V.includes(x.email)).slice(0, 50).map((x: { email: string }) => x.email);
      if (!L.length) return erro('envio');
      const a = 'Seu convite para o Semo', c = SITE + '?criar', t = 'Você foi convidado para criar uma conta no Semo, o jogo para aprender Esperanto brincando.\n\nUse este mesmo e-mail na hora de criar a conta. Se não quiser participar, é só ignorar esta mensagem.';
      const { foram } = await posta(L.map((para: string) => ({ para, assunto: a, html: carta(a, t, ['Criar conta', c], 'Aprenda Esperanto brincando'), texto: `${a}\n\n${t}\n\n${c}` })), (e) => pg('admin_convite_enviado', { enderecos: e }));
      return sai({ enviados: foram });
    }
    if (acao === 'enviar') { // envio novo, ou a continuação de um que passou do limite do dia
      if (!envio && !ok(assunto, texto)) return erro('texto');
      const id = envio ?? await pg('admin_envio_criar', { assunto, texto }), [e] = await pg('admin_envio_texto', { envio: id });
      if (!e) return erro('envio');
      let enviados = 0, faltam = 0;
      for (let k = 0; k < RODADAS; k++) {
        const L = await pg('admin_envio_lote', { envio: id, maximo: LOTE });
        faltam = L[0]?.faltam ?? 0;
        if (!L.length) break;
        try {
          const { foram, mal } = await posta(L.map((x: { email: string; chave: string }) => msg(x.email, x.chave, e.assunto, e.texto)), (S) => pg('admin_envio_marcar', { envio: id, enderecos: S }));
          enviados += foram; faltam -= foram;
          if (mal) break;
        } catch (x) { if (!enviados) throw x; break; }
      }
      return sai({ envio: id, enviados, faltam });
    }
    return erro('acao');
  } catch (x) {
    const m = (x as Error).message; console.error(m);
    return erro([...PARA, 'brevo'].includes(m) ? m : 'falhou', m === 'limite' ? 429 : 502);
  }
});
