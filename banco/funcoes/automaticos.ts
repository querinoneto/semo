// Semo: e-mails que vão sozinhos (7 dias sem jogar e agradecimento pelo certificado). Quem decide para quem é o banco.
// O relógio do banco (automaticos_chama) traz uma senha que serve uma vez só; sem ela, nada acontece. Segredo da função: BREVO_API_KEY.
import { type Leitor, mensagem, PARA, posta, CONTATO } from './carta.ts';
const sai = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { 'Content-Type': 'application/json' } });
type Item = Leitor & { id: number; email: string; chave: string; assunto: string; texto: string; botao: string };

Deno.serve(async (q) => {
  if (q.method !== 'POST') return sai({ message: 'metodo' }, 405);
  let t = '';
  try { t = String((await q.json()).t ?? ''); } catch { /* sem corpo */ }
  if (!/^[\da-f]{8}(-[\da-f]{4}){3}-[\da-f]{12}$/.test(t)) return sai({ message: 'acesso negado' }, 403);
  const B = Deno.env.get('SUPABASE_URL')!, S = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, K = Deno.env.get('BREVO_API_KEY')?.trim();
  if (!K) return sai({ message: 'falta configurar' }, 503);
  const pg = async (f: string, b: unknown) => {
    const r = await fetch(`${B}/rest/v1/rpc/${f}`, { method: 'POST', headers: { authorization: 'Bearer ' + S, apikey: S, 'Content-Type': 'application/json' }, body: JSON.stringify(b) });
    if (!r.ok) { await r.body?.cancel(); throw new Error(f + ' ' + r.status); }
    const x = await r.text(); return x ? JSON.parse(x) : null;
  };
  let L: Item[];
  try { L = await pg('automaticos_lote', { t }); } catch { return sai({ message: 'acesso negado' }, 403); }
  const DE = Deno.env.get('REMETENTE_EMAIL')?.trim() || CONTATO, falhou: number[] = [];
  let foram = 0, para = false;
  for (let i = 0; i < L.length; i += 5) {
    const P = L.slice(i, i + 5);
    if (para) { falhou.push(...P.map((x) => x.id)); continue; }
    const R = await Promise.all(P.map((x) => posta(K, DE, mensagem(x.email, x.chave, x.assunto, x.texto, x.botao, x)).catch(() => 'rede')));
    R.forEach((m, j) => { if (!m) foram++; else if (m === 'rede' || PARA.includes(m)) falhou.push(P[j].id); if (PARA.includes(m)) para = true; });
  }
  // falta de limite ou de rede: volta para a fila e tenta na próxima hora. Endereço recusado só é tentado de novo na semana seguinte
  if (falhou.length) await pg('automaticos_falhou', { ids: falhou }).catch((x) => console.error((x as Error).message));
  return sai({ foram, falharam: falhou.length });
});
