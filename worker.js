const PREFIXOS_API_E_APP = [
  '/trpc',
  '/eventos',
  '/assets/',
  '/cobranca/aviso/',
  '/pedir/',
  '/api/pedir/',
  '/webhooks/',
  '/pedido',
  '/pedidos',
  '/cozinha',
  '/mesas',
  '/comandas',
  '/caixa',
  '/expedicao',
  '/acerto',
  '/agendados',
  '/ajuda',
  '/cardapio',
  '/clientes',
  '/funcionarios',
  '/relatorios',
  '/configuracoes',
  '/restaurante',
  '/entregador',
];

function vaiParaServidorPdv(pathname) {
  return PREFIXOS_API_E_APP.some((p) => {
    if (p.endsWith('/')) return pathname.startsWith(p);
    return pathname === p || pathname.startsWith(`${p}/`);
  });
}

function comHeadersDeSeguranca(resposta) {
  const headers = new Headers(resposta.headers);
  if (!headers.has('X-Content-Type-Options')) headers.set('X-Content-Type-Options', 'nosniff');
  if (!headers.has('X-Frame-Options')) headers.set('X-Frame-Options', 'DENY');
  if (!headers.has('Referrer-Policy')) headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  if (!headers.has('Strict-Transport-Security')) headers.set('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  return new Response(resposta.body, {
    status: resposta.status,
    statusText: resposta.statusText,
    headers,
  });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (vaiParaServidorPdv(url.pathname)) {
      const apiBase = env?.API_URL || 'https://api.luneli.com.br';
      const destino = new URL(url.pathname + url.search, apiBase);
      const headers = new Headers(request.headers);
      headers.set('host', destino.host);
      const init = {
        method: request.method,
        headers,
        redirect: 'manual',
      };
      if (request.method !== 'GET' && request.method !== 'HEAD') {
        init.body = request.body;
      }
      try {
        return await fetch(destino.toString(), init);
      } catch {
        return new Response(JSON.stringify({ error: 'API indisponível' }), {
          status: 502,
          headers: {
            'Content-Type': 'application/json; charset=utf-8',
            'Cache-Control': 'no-store',
          },
        });
      }
    }
    const resposta = await env.ASSETS.fetch(request);
    return comHeadersDeSeguranca(resposta);
  },
};
