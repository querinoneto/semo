// Semo: envia as novidades pelo Resend. Só atende a conta de admin: quem decide é o banco (sou_admin).
// Segredos da função: RESEND_API_KEY e REMETENTE (ex.: Semo <novidades@dominio>).
const SITE = 'https://querinoneto.github.io/semo/', CONTATO = 'contato@querinoneto.com.br', LOTE = 90;
const CORS = { 'Access-Control-Allow-Origin': 'https://querinoneto.github.io', 'Access-Control-Allow-Headers': 'authorization, apikey, content-type, prefer', 'Access-Control-Allow-Methods': 'POST, OPTIONS', Vary: 'Origin' };
const sai = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });
const erro = (message: string, status = 400) => sai({ message }, status);
const esc = (t: string) => t.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const F = "font-family:'Baloo 2',Nunito,Verdana,sans-serif;";
const link = (t: string) => esc(t).replace(/https:\/\/[^\s<]+[^\s<.,;:!?)]/g, (u) => `<a href="${u}" style="color:#1c5a35;font-weight:bold">${u}</a>`);

export const carta = (titulo: string, texto: string, botao: [string, string], rodape: string) =>
  `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${esc(titulo)}</title></head><body style="margin:0;background:#a6e2f7">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" bgcolor="#a6e2f7"><tr><td align="center" style="padding:28px 16px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px">
<tr><td align="center" style="padding-bottom:18px"><img src="${SITE}icon-192.png" width="72" height="72" alt="Semo" style="display:block;border-radius:18px"></td></tr>
<tr><td bgcolor="#fffbe8" style="background:#fffbe8;border-radius:24px;padding:28px 24px;${F}color:#17301f;font-size:17px;line-height:1.5">
<h1 style="${F}font-size:26px;line-height:1.2;margin:0 0 14px;color:#17301f">${esc(titulo)}</h1>
${texto.split(/\n{2,}/).map((p) => `<p style="margin:0 0 14px">${link(p.trim()).replace(/\n/g, '<br>')}</p>`).join('')}
<table role="presentation" cellpadding="0" cellspacing="0" align="center" style="margin:22px auto 0"><tr><td bgcolor="#1c5a35" style="background:#1c5a35;border-radius:99px"><a href="${botao[1]}" style="display:block;padding:12px 28px;${F}font-size:18px;font-weight:bold;color:#fffbe8;text-decoration:none">${esc(botao[0])}</a></td></tr></table>
</td></tr>
<tr><td align="center" style="padding:18px 12px 0;${F}font-size:13px;line-height:1.5;color:#17301f">${rodape}</td></tr>
</table></td></tr></table></body></html>`;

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
    const K = Deno.env.get('RESEND_API_KEY'), DE = Deno.env.get('REMETENTE');
    if (!K || !DE) return erro('falta configurar', 503);
    const posta = async (L: Record<string, unknown>[], chave: string) => {
      const r = await fetch('https://api.resend.com/emails/batch', { method: 'POST', headers: { authorization: `Bearer ${K}`, 'Content-Type': 'application/json', 'Idempotency-Key': chave }, body: JSON.stringify(L) });
      if (!r.ok) { console.error('resend', r.status, await r.text()); throw new Error(r.status === 429 ? 'limite' : 'resend'); }
    };
    const msg = (para: string, chave: string, a: string, t: string) => {
      const c = `${SITE}emails.html?c=${chave}`;
      return { from: DE, to: [para], reply_to: CONTATO, subject: a, headers: { 'List-Unsubscribe': `<${c}>` },
        html: carta(a, t, ['Abrir o Semo', SITE], `Você recebe este e-mail porque pediu as novidades do Semo.<br><a href="${c}" style="color:#17301f">Cancelar inscrição</a>`),
        text: `${a}\n\n${t}\n\n${SITE}\n\nVocê recebe este e-mail porque pediu as novidades do Semo.\nCancelar inscrição: ${c}` };
    };
    const ok = (a: string, t: string) => a.trim().length >= 3 && a.length <= 120 && !/[\r\n]/.test(a) && t.trim().length >= 3 && t.length <= 8000;

    if (acao === 'teste') { // vai só para o próprio admin
      if (!ok(assunto, texto)) return erro('texto');
      const eu = await (await fetch(`${B}/auth/v1/user`, { headers: { authorization: au, apikey: ak } })).json();
      await posta([msg(eu.email, '', '[Teste] ' + assunto.trim(), texto.trim())], crypto.randomUUID());
      return sai({ enviados: 1 });
    }
    if (acao === 'chamar') { // convite para criar conta: só a quem o admin já liberou e ainda não tem conta
      const V = Array.isArray(enderecos) ? enderecos : [];
      const L = (await pg('admin_convites')).lista.filter((x: { email: string; conta: boolean }) => !x.conta && V.includes(x.email)).slice(0, 50).map((x: { email: string }) => x.email);
      if (!L.length) return erro('envio');
      const a = 'Seu convite para o Semo', c = SITE + '?criar', t = 'Você foi convidado para criar uma conta no Semo, o jogo para aprender Esperanto brincando.\n\nUse este mesmo e-mail na hora de criar a conta. Se não quiser participar, é só ignorar esta mensagem.';
      await posta(L.map((para: string) => ({ from: DE, to: [para], reply_to: CONTATO, subject: a, html: carta(a, t, ['Criar conta', c], 'Semo, aprenda Esperanto brincando.'), text: `${a}\n\n${t}\n\n${c}` })), crypto.randomUUID());
      await pg('admin_convite_enviado', { enderecos: L });
      return sai({ enviados: L.length });
    }
    if (acao === 'convidar') { // pede a confirmação do endereço, uma única vez
      const L = await pg('admin_envio_lote', { envio: null, maximo: LOTE });
      if (!L.length) return sai({ enviados: 0, faltam: 0 });
      const a = 'Confirme o seu e-mail', t = 'Este endereço foi inscrito para receber as novidades do Semo, o jogo para aprender Esperanto brincando.\n\nSe foi você, confirme no botão abaixo. Se não foi, ignore esta mensagem e não escreveremos de novo.';
      await posta(L.map((x: { email: string; chave: string }) => { const c = `${SITE}emails.html?c=${x.chave}`;
        return { from: DE, to: [x.email], reply_to: CONTATO, subject: a, html: carta(a, t, ['Confirmar', c], 'Semo, aprenda Esperanto brincando.'), text: `${a}\n\n${t}\n\n${c}` }; }), `convite-${L[0].chave}-${L.length}`);
      await pg('admin_envio_marcar', { envio: null, enderecos: L.map((x: { email: string }) => x.email) });
      return sai({ enviados: L.length, faltam: L[0].faltam - L.length });
    }
    if (acao === 'enviar') { // envio novo, ou a continuação de um que passou do limite do dia
      if (!envio && !ok(assunto, texto)) return erro('texto');
      const id = envio ?? await pg('admin_envio_criar', { assunto, texto }), [e] = await pg('admin_envio_texto', { envio: id });
      if (!e) return erro('envio');
      const L = await pg('admin_envio_lote', { envio: id, maximo: LOTE });
      if (!L.length) return sai({ envio: id, enviados: 0, faltam: 0 });
      await posta(L.map((x: { email: string; chave: string }) => msg(x.email, x.chave, e.assunto, e.texto)), `envio-${id}-${L[0].chave}-${L.length}`);
      await pg('admin_envio_marcar', { envio: id, enderecos: L.map((x: { email: string }) => x.email) });
      return sai({ envio: id, enviados: L.length, faltam: L[0].faltam - L.length });
    }
    return erro('acao');
  } catch (x) {
    const m = (x as Error).message; console.error(m);
    return erro(['limite', 'resend'].includes(m) ? m : 'falhou', m === 'limite' ? 429 : 502);
  }
});
