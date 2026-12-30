// Semo: "Esqueci minha senha". Envia, pelo Brevo, um link que vale por uma hora e serve uma vez só.
// A resposta é sempre a mesma, exista ou não a conta: ninguém descobre por aqui quem tem cadastro.
// Os limites de pedidos ficam no banco (senha_pedir). Segredo da função: BREVO_API_KEY.
import { carta, CONTATO, SITE } from './carta.ts';
const CORS = { 'Access-Control-Allow-Origin': 'https://semo.app.br', 'Access-Control-Allow-Headers': 'authorization, apikey, content-type, prefer', 'Access-Control-Allow-Methods': 'POST, OPTIONS', Vary: 'Origin' };
const sai = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });

Deno.serve(async (q) => {
  if (q.method === 'OPTIONS') return new Response(null, { headers: CORS });
  if (q.method !== 'POST') return sai({ message: 'metodo' }, 405);
  let email = '';
  try { email = String((await q.json()).email ?? '').trim().toLowerCase(); } catch { /* sem corpo */ }
  if (email.length > 254 || !/^\S+@\S+\.\S+$/.test(email)) return sai({ message: 'email' }, 400);
  const B = Deno.env.get('SUPABASE_URL')!, S = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, K = Deno.env.get('BREVO_API_KEY')?.trim();
  if (!K) return sai({ message: 'falta configurar' }, 503);
  const ip = q.headers.get('cf-connecting-ip') ?? q.headers.get('x-forwarded-for')?.split(',')[0].trim() ?? '';
  const pede = async (u: string, b: unknown) => {
    const r = await fetch(B + u, { method: 'POST', headers: { authorization: 'Bearer ' + S, apikey: S, 'Content-Type': 'application/json' }, body: JSON.stringify(b) });
    if (!r.ok) throw new Error(u + ' ' + r.status + ' ' + (await r.text()).slice(0, 200));
    return await r.json();
  };
  const faz = async () => {
    try {
      if ((await pede('/rest/v1/rpc/senha_pedir', { endereco: email, origem: ip })) !== true) return;
      // menor de 13 anos entra com nome de usuário: o link vai para o responsável
      const jog = /^jogador\+(.+)@semo\.app\.br$/.exec(email)?.[1], para = jog ? await pede('/rest/v1/rpc/senha_destino', { endereco: email }) : email;
      if (!para) return;
      const { hashed_token: h } = await pede('/auth/v1/admin/generate_link', { type: 'recovery', email });
      if (!h) throw new Error('sem link');
      const c = SITE + '#senha=' + encodeURIComponent(h), a = jog ? 'Nova senha para a conta no Semo' : 'Sua nova senha no Semo';
      const t = (jog ? `Recebemos um pedido para trocar a senha da conta “${jog}”, da qual você é responsável.` : 'Recebemos um pedido para trocar a senha da sua conta.') + ' Toque no botão e escolha uma nova.\n\nO link vale por uma hora e só pode ser usado uma vez.\n\nSe não foi você, ignore esta mensagem: a sua senha continua a mesma.';
      const r = await fetch('https://api.brevo.com/v3/smtp/email', { method: 'POST', headers: { 'api-key': K, 'Content-Type': 'application/json', accept: 'application/json' },
        body: JSON.stringify({ sender: { name: 'Semo', email: CONTATO }, to: [{ email: para }], replyTo: { email: CONTATO }, subject: a, htmlContent: carta(a, t, ['Criar nova senha', c], 'O Semo nunca pede a sua senha por e-mail.'), textContent: `${a}\n\n${t}\n\n${c}` }) });
      if (!r.ok) throw new Error('brevo ' + r.status + ' ' + (await r.text()).slice(0, 200));
      await r.body?.cancel();
    } catch (x) { console.error((x as Error).message); }
  };
  // o trabalho segue depois da resposta: o tempo de espera também não revela se a conta existe
  // deno-lint-ignore no-explicit-any
  const R = (globalThis as any).EdgeRuntime; if (R?.waitUntil) R.waitUntil(faz()); else await faz();
  return sai({ ok: true });
});
