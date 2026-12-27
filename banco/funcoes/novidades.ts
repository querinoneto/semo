// Semo: envia as novidades pelo Brevo. Só atende a conta de admin: quem decide é o banco (sou_admin).
// Segredo da função: BREVO_API_KEY. Opcional: REMETENTE_EMAIL, se o remetente confirmado no Brevo for outro.
import { carta, CONTATO, SITE } from './carta.ts';
const LOTE = 90, RODADAS = 3;
const CORS = { 'Access-Control-Allow-Origin': 'https://semo.app.br', 'Access-Control-Allow-Headers': 'authorization, apikey, content-type, prefer', 'Access-Control-Allow-Methods': 'POST, OPTIONS', Vary: 'Origin' };
const sai = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });
const erro = (message: string, status = 400) => sai({ message }, status);
// erros que valem para a conta toda: não adianta seguir com o resto da fila
const PARA = ['chave', 'ip', 'ativar', 'limite', 'remetente'];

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
