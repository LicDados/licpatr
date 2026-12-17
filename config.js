/* Configuração do LicPatr.
   proxy: endereço do Cloudflare Worker que repassa as consultas ao GeoServer do IPHAN
          com o cabeçalho CORS. Termine com "?url=". Exemplo:
          'https://licpatr-proxy.SEU-USUARIO.workers.dev/?url='
          Deixe vazio para usar só a cópia local dos sítios (data/sitios_pe.geojson).
   jsonp: true só se o GeoServer do IPHAN ativar JSONP (hoje está desativado). */
window.LICPATR_CONFIG = {
  proxy: 'https://checklic-proxy.licenciamento-dados.workers.dev/?url=',
  jsonp: false,
};
