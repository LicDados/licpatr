# LicPatr – Licenciamento e Patrimônio Cultural

Consulta pública de enquadramento das tipologias de licenciamento ambiental de Pernambuco (Lei Estadual nº 14.249/2010) nos itens do Anexo II da Instrução Normativa IPHAN nº 06/2025, para saber se o empreendimento deve ser cadastrado no SAIP (Sistema de Avaliação de Impacto ao Patrimônio, do IPHAN). A primeira versão cobre Pernambuco; a estrutura permite incluir outros estados.

## O que o sistema faz

1. **Encontra a tipologia** pelo código (“5.3”, “II 1.6”), pelo nome ou por uma descrição livre da obra. Na descrição, a busca compara as palavras com as tipologias da lei, os itens da IN e uma lista de sinônimos (“posto de gasolina”, “poço artesiano”, “galpão”) e mostra as opções mais prováveis. Se o texto citar uma medida (“12 ha”, “2.500 m²”), ela já preenche o porte.
2. **Define a faixa de porte** pelo valor informado. Quando o usuário não sabe o porte, ele envia o arquivo da área (GeoJSON, KML, KMZ, GPX ou shapefile), desenha no mapa ou informa coordenadas, e o sistema mede a área ou a extensão.
3. **Mostra os outros itens da IN contemplados**, quando a tipologia abrange mais de um tipo de obra (por exemplo, rodovias: implantação, duplicação, pavimentação, manutenção), para o usuário escolher o item correto.
4. **Dá o resultado**: enviar ao SAIP (com item e nível), enviar ao SAIP como “Outros” ou dispensada. Para cada nível, informa o que o IPHAN exige.
5. **Verifica sítios arqueológicos no raio de 2 km** para as tipologias dispensadas, quando a obra altera o solo. Consulta a camada `SICG:sitios` do GeoServer do IPHAN e mostra no mapa a área, o raio e os sítios interceptados, com nome e distância. Mapas de fundo: OpenStreetMap (padrão) e Esri satélite.
6. **Aba Mapa:** permite medir áreas e verificar o raio de 2 km sem passar pela consulta. A camada de sítios do IPHAN já vem ligada. Ao clicar num sítio, abre um pop-up com:
   - todos os atributos da camada (nome, código, classificação, natureza, data de cadastro, síntese);
   - navegação entre sítios próximos e botão para copiar os dados.

   O pop-up também funciona na camada de polígonos e nos sítios encontrados no raio de 2 km, que mostram ainda a distância até o empreendimento.
7. Extras:
   - resumo para copiar (útil na FCA);
   - impressão ou PDF, liberada só quando todas as perguntas da consulta foram respondidas;
   - modo claro e escuro;
   - download da área, do raio e dos sítios em GeoJSON;
   - lista completa com filtros;
   - link direto para cada tipologia (`#t-I-5.3`);
   - página “Como funciona”.

## Estrutura

```
index.html                   página
config.js                    configuração (endereço do proxy)
proxy-cloudflare/worker.js   proxy CORS para o Cloudflare
assets/app.js                lógica (busca, porte, resultado, mapa, sítios)
assets/style.css             aparência
assets/vendor/               bibliotecas (Leaflet, Leaflet.draw, Turf, proj4, togeojson, JSZip, shpjs)
data/tipologias.js           lista de enquadramento (gerada)
data/in_anexo2.csv           Anexo II da IN IPHAN 06/2025
data/sitios_pe.geojson       cópia local da camada SICG:sitios (gerada pela rotina)
ferramentas/gera_dados.py    gera os dados a partir da planilha
scripts/atualizar_sitios.py  baixa os sítios do GeoServer
.github/workflows/           rotina semanal de atualização dos sítios
```

## Limites

- **Não substitui o IPHAN:** é uma ferramenta de apoio e não substitui a manifestação do IPHAN nem a FCA.
- **Área do polígono não é área construída:** a área medida no mapa é a do polígono enviado. Quando a lei mede o porte por área construída ou útil, use o valor do projeto.
- **Sítio não cadastrado:** a ausência de sítio cadastrado não significa ausência de potencial arqueológico. Achados durante a obra devem ser comunicados ao IPHAN (Lei nº 3.924/1961, art. 18).
- **Regras em proposta:** as regras refletem a proposta de enquadramento do IPHAN em Pernambuco, com aplicação prevista a partir de janeiro de 2027.

## Licenças das bibliotecas

| Biblioteca | Versão | Licença |
|---|---|---|
| Leaflet | 1.9.4 | BSD-2 |
| Leaflet.draw | 1.0.4 | MIT |
| Turf | 7.1.0 | MIT |
| proj4js | 2.12.1 | MIT |
| @tmcw/togeojson | 5.8.1 | BSD-2 |
| JSZip | 3.10.1 | MIT/GPLv3 |
| shpjs | 4.0.4 | MIT |
