/**
 * LicPatr – proxy CORS para o GeoServer do IPHAN (Cloudflare Worker).
 *
 * O GeoServer do IPHAN não envia o cabeçalho Access-Control-Allow-Origin, então o
 * navegador bloqueia consultas feitas a partir do site no GitHub Pages. Este Worker
 * busca a resposta no GeoServer e a devolve com o cabeçalho liberado.
 *
 * Uso: https://SEU-WORKER.workers.dev/?url=<endereço do GeoServer codificado>
 *
 * Segurança:
 *  - só repassa pedidos GET para os hosts de DESTINOS;
 *  - ORIGENS limita quais sites podem usar o proxy (deixe vazio para liberar todos).
 */
const DESTINOS = ['geoserver.iphan.gov.br'];
const ORIGENS = []; // ex.: ['https://seu-usuario.github.io']

export default {
  async fetch(request) {
    const origem = request.headers.get('Origin') || '';
    const permitida = !ORIGENS.length || ORIGENS.includes(origem);
    const cors = {
      'Access-Control-Allow-Origin': permitida ? (origem || '*') : 'null',
      'Access-Control-Allow-Methods': 'GET, OPTIONS',
      'Access-Control-Allow-Headers': '*',
      'Vary': 'Origin',
    };
    if (request.method === 'OPTIONS') return new Response(null, {status: 204, headers: cors});
    if (request.method !== 'GET') return new Response('Método não permitido', {status: 405, headers: cors});
    if (!permitida) return new Response('Origem não permitida', {status: 403, headers: cors});

    const alvo = new URL(request.url).searchParams.get('url');
    if (!alvo) return new Response('Informe o parâmetro ?url=', {status: 400, headers: cors});
    let url;
    try { url = new URL(alvo); } catch { return new Response('Endereço inválido', {status: 400, headers: cors}); }
    if (url.protocol !== 'https:' || !DESTINOS.includes(url.hostname)) {
      return new Response('Destino não permitido', {status: 403, headers: cors});
    }

    const resposta = await fetch(url.toString(), {
      headers: {'User-Agent': 'LicPatr-proxy/1.0'},
      cf: {cacheTtl: 3600, cacheEverything: true}, // guarda a resposta por 1 hora
    });
    const cabecalhos = new Headers(resposta.headers);
    for (const [k, v] of Object.entries(cors)) cabecalhos.set(k, v);
    return new Response(resposta.body, {status: resposta.status, headers: cabecalhos});
  },
};
