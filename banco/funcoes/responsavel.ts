// Semo: e-mail ao responsável por uma conta de quem tem menos de 14 anos. Antes da autorização, é o pedido; depois, o link de acompanhamento.
// Quem chama é a própria conta, com a sessão dela. Os limites ficam no banco (menor_pedir). Segredo da função: BREVO_API_KEY.
import { carta, CONTATO, posta, primeiro, SITE } from './carta.ts';
const CORS = { 'Access-Control-Allow-Origin': 'https://semo.app.br', 'Access-Control-Allow-Headers': 'authorization, apikey, content-type, prefer', 'Access-Control-Allow-Methods': 'POST, OPTIONS', Vary: 'Origin' };
const sai = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });

Deno.serve(async (q) => {
  if (q.method === 'OPTIONS') return new Response(null, { headers: CORS });
  if (q.method !== 'POST') return sai({ message: 'metodo' }, 405);
  const B = Deno.env.get('SUPABASE_URL')!, S = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, K = Deno.env.get('BREVO_API_KEY')?.trim();
  if (!K) return sai({ message: 'falta configurar' }, 503);
  try {
    const a = q.headers.get('authorization') ?? '', r = await fetch(B + '/auth/v1/user', { headers: { authorization: a, apikey: S } });
    if (!r.ok) { await r.body?.cancel(); return sai({ message: 'sessao' }, 401); }
    const { id } = await r.json();
    let endereco = '';
    try { endereco = String((await q.json()).email ?? '').slice(0, 300); } catch { /* sem corpo: vale o endereço já guardado */ }
    const p = await fetch(B + '/rest/v1/rpc/menor_pedir', { method: 'POST', headers: { authorization: 'Bearer ' + S, apikey: S, 'Content-Type': 'application/json' }, body: JSON.stringify({ pessoa: id, endereco }) });
    if (!p.ok) throw new Error('menor_pedir ' + p.status + ' ' + (await p.text()).slice(0, 200));
    const d = await p.json();
    if (d.erro) return sai({ message: d.erro }, d.erro === 'espere' || d.erro === 'limite' ? 429 : 400);
    const n = primeiro(d.nome), quem = n || 'Uma pessoa', c = SITE + 'responsavel.html?c=' + d.chave;
    const assunto = d.ok ? `Acompanhe ${n || 'a conta'} no Semo` : `${quem} quer jogar o Semo. Você autoriza?`;
    const texto = d.ok
      ? 'Este é o seu link de responsável. Por ele, você vê o progresso e o tempo de jogo, muda o limite por dia e pode apagar a conta.\n\nGuarde esta mensagem e não passe o link a outras pessoas.'
      : `${quem} criou uma conta no Semo, um jogo gratuito para aprender Esperanto, e informou que você é o responsável legal. Como tem menos de 14 anos, a conta só funciona com a sua autorização.\n\nO jogo não tem conversa entre jogadores, compras nem publicidade de terceiros, e começa com limite de 1 hora por dia. No link, você vê quais dados são guardados e decide.\n\nSe não quiser autorizar ou não conhecer essa pessoa, não precisa fazer nada: em 7 dias, a conta é apagada.`;
    const botao: [string, string] = [d.ok ? 'Abrir o acompanhamento' : 'Ver e decidir', c];
    const e = await posta(K, CONTATO, { para: d.para, assunto, html: carta(assunto, texto, botao, 'Você recebe este e-mail porque o seu endereço foi informado como o do responsável por uma conta do Semo.'), texto: `${assunto}\n\n${texto}\n\n${c}` });
    return e ? sai({ message: 'envio' }, 502) : sai({ ok: true, resp: d.resp });
  } catch (x) { console.error((x as Error).message); return sai({ message: 'erro' }, 500); }
});
