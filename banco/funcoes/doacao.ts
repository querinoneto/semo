// Semo: ponte entre a página /doe e o serviço de pagamento. Está no ar, mas só trabalha depois de configurada.
//   POST /doacao        {codigo}: pede a cobrança ao serviço e devolve {copia} (Pix) ou {url} (página de pagamento)
//   POST /doacao/aviso  aviso do serviço: confirma a doação, e a meta e a lista da página mudam sozinhas
// Segredos: DOACAO_SEGREDO (longo; o serviço o manda no cabeçalho x-semo-segredo) e DOACAO_PROVEDOR (nome em PROVEDORES; sem ele, vale "aviso").
// Para ligar um serviço novo: acrescentar uma entrada em PROVEDORES e gravar jogo.doar.api = true nos ajustes, para a página usar a cobrança dele.
type Aviso = { codigo?: string; valor: number; referencia: string; situacao: 'paga' | 'devolvida' };
type Provedor = {
  cobra?: (d: { codigo: string; valor: number }) => Promise<{ copia?: string; url?: string }>;
  // confere a assinatura do serviço e traduz o aviso; null = aviso sem interesse; lança erro = não é do serviço
  le: (q: Request, corpo: string) => Promise<Aviso | null>;
};
const igual = async (a: string, b: string) => {
  const h = async (t: string) => new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)));
  const [x, y] = await Promise.all([h(a), h(b)]); let r = 0; for (let i = 0; i < 32; i++) r |= x[i] ^ y[i]; return r === 0;
};
const PROVEDORES: Record<string, Provedor> = {
  // formato simples: {"codigo":"SEMO…","valor":50,"referencia":"id do pagamento","situacao":"paga"}
  aviso: {
    le: async (q, corpo) => {
      const s = Deno.env.get('DOACAO_SEGREDO')!;
      if (!(await igual(q.headers.get('x-semo-segredo') ?? '', s))) throw new Error('segredo');
      const x = JSON.parse(corpo);
      return { codigo: String(x.codigo ?? ''), valor: Number(x.valor), referencia: String(x.referencia ?? ''), situacao: x.situacao === 'devolvida' ? 'devolvida' : 'paga' };
    },
  },
};
const CORS = { 'Access-Control-Allow-Origin': 'https://semo.app.br', 'Access-Control-Allow-Headers': 'authorization, apikey, content-type', 'Access-Control-Allow-Methods': 'POST, OPTIONS', Vary: 'Origin' };
const sai = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });

Deno.serve(async (q) => {
  if (q.method === 'OPTIONS') return new Response(null, { headers: CORS });
  if (q.method !== 'POST') return sai({ message: 'metodo' }, 405);
  const nome = Deno.env.get('DOACAO_PROVEDOR')?.trim() || 'aviso', P = PROVEDORES[nome];
  if (!P || (Deno.env.get('DOACAO_SEGREDO') ?? '').length < 24) return sai({ message: 'falta configurar' }, 503);
  const corpo = await q.text(); if (corpo.length > 20000) return sai({ message: 'dados' }, 413);
  const B = Deno.env.get('SUPABASE_URL')!, S = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
  const H = { authorization: 'Bearer ' + S, apikey: S, 'Content-Type': 'application/json' };
  if (new URL(q.url).pathname.endsWith('/aviso')) {
    let a: Aviso | null;
    try { a = await P.le(q, corpo); } catch { return sai({ message: 'recusado' }, 401); }
    if (!a) return sai({ ok: true });
    if (!a.referencia || (a.situacao === 'paga' && !(a.valor > 0 && a.valor <= 50000))) return sai({ message: 'dados' }, 400);
    const r = await fetch(B + '/rest/v1/rpc/doacao_confirmar', { method: 'POST', headers: H, body: JSON.stringify({ codigo: a.codigo ?? '', valor: a.valor || null, provedor: nome, referencia: a.referencia, situacao: a.situacao }) });
    if (!r.ok) { console.error('confirmar', r.status, (await r.text()).slice(0, 200)); return sai({ message: 'tente de novo' }, 500); }
    return sai({ ok: true, situacao: await r.json() });
  }
  if (!P.cobra) return sai({ message: 'sem cobranca' }, 501);
  let codigo = ''; try { codigo = String(JSON.parse(corpo).codigo ?? ''); } catch { /* sem corpo */ }
  if (!/^SEMO[A-HJ-NP-Z2-9]{8}$/.test(codigo)) return sai({ message: 'dados' }, 400);
  // o valor cobrado é o que está no banco, e não o que a página disser
  const r = await fetch(`${B}/rest/v1/doacoes?codigo=eq.${codigo}&situacao=eq.pendente&select=codigo,valor`, { headers: H }), d = r.ok ? (await r.json())[0] : null;
  if (!d) return sai({ message: 'doacao' }, 404);
  try { return sai(await P.cobra({ codigo: d.codigo, valor: Number(d.valor) })); } catch (x) { console.error((x as Error).message); return sai({ message: 'cobranca' }, 502); }
});
