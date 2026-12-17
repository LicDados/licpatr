"""Baixa a camada SICG:sitios do GeoServer do IPHAN para Pernambuco e entorno
e grava data/sitios_pe.geojson (cópia usada pelo sistema).

Uso: python scripts/atualizar_sitios.py
Não usa bibliotecas externas.

Por que existe uma cópia: o GeoServer do IPHAN não envia o cabeçalho CORS
(teste de 16/12/2026), então um site hospedado fora dele não consegue consultar
a camada direto pelo navegador.
"""
import json, os, sys, time, datetime, urllib.parse, urllib.request
from pathlib import Path

WFS = 'https://geoserver.iphan.gov.br/geoserver/wfs'
CAMADA = 'SICG:sitios'
# Pernambuco com margem de cerca de 5 km, mais todo sítio com código PE (Fernando de Noronha e naufrágios)
FILTRO = "BBOX(ponto,-41.42,-9.54,-34.74,-7.21) OR co_iphan LIKE 'PE%'"
CAMPOS = ['id_bem', 'identificacao_bem', 'co_iphan', 'ds_classificacao', 'ds_tipo_bem', 'ds_natureza', 'dt_cadastro']
LIMITE = 20000  # o GeoServer do IPHAN não aceita paginação (startIndex) nesta camada
SAIDA = Path(__file__).resolve().parent.parent / 'data' / 'sitios_pe.geojson'


def pedir():
    q = {'service': 'WFS', 'version': '1.0.0', 'request': 'GetFeature', 'typeName': CAMADA,
         'outputFormat': 'application/json', 'srsName': 'EPSG:4326', 'CQL_FILTER': FILTRO,
         'maxFeatures': LIMITE}
    url = WFS + '?' + urllib.parse.urlencode(q)
    proxy = os.environ.get('LICPATR_PROXY', '')  # opcional: endereço do Worker terminado em ?url=
    if proxy:
        url = proxy + urllib.parse.quote(url, safe='')
    req = urllib.request.Request(url, headers={'User-Agent': 'licpatr/1.0'})
    for tentativa in range(3):
        try:
            with urllib.request.urlopen(req, timeout=180) as r:
                return json.load(r)
        except Exception as e:  # noqa: BLE001
            print(f'Falha na tentativa {tentativa + 1}: {e}', file=sys.stderr)
            time.sleep(10)
    raise SystemExit('Não foi possível acessar o GeoServer do IPHAN. A cópia local não foi alterada.')


def main():
    feats = pedir().get('features', [])
    print(f'{len(feats)} feições recebidas')
    if len(feats) >= LIMITE:
        print('Aviso: o limite de feições foi atingido; aumente LIMITE.', file=sys.stderr)
    vistos, saida = set(), []
    for f in feats:
        if not f.get('geometry'):
            continue
        p = f.get('properties') or {}
        chave = p.get('id_bem') or f.get('id')
        if chave in vistos:
            continue
        vistos.add(chave)
        x, y = f['geometry']['coordinates'][:2]
        saida.append({'type': 'Feature', 'id': f.get('id'),
                      'geometry': {'type': 'Point', 'coordinates': [round(x, 6), round(y, 6)]},
                      'properties': {k: p.get(k) for k in CAMPOS if p.get(k) not in (None, '')}})
    if not saida:
        raise SystemExit('O GeoServer não devolveu nenhum sítio. A cópia local não foi alterada.')
    hoje = datetime.date.today().strftime('%d/%m/%Y')
    fc = {'type': 'FeatureCollection', 'fonte': f'GeoServer do IPHAN – {CAMADA}', 'gerado': hoje, 'features': saida}
    SAIDA.write_text(json.dumps(fc, ensure_ascii=False, separators=(',', ':')), encoding='utf-8')
    print(f'{len(saida)} sítios gravados em {SAIDA}')


if __name__ == '__main__':
    main()
