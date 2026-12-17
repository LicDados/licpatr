"""Gera data/tipologias.js e data/tipologias.json a partir da lista final.

Uso:
    python ferramentas/gera_dados.py [caminho/lista_final_lei_pe_in_iphan.xlsx]

Entradas:
    - planilha da lista final (aba "Lista final");
    - data/in_anexo2.csv (Anexo II da IN IPHAN 06/2025).
"""
import json, re, sys, datetime
from pathlib import Path
import pandas as pd

RAIZ = Path(__file__).resolve().parent.parent
XLSX = Path(sys.argv[1]) if len(sys.argv) > 1 else RAIZ / 'ferramentas' / 'lista_final_lei_pe_in_iphan.xlsx'
VERSAO = '15/12/2026'

# Palavras que as pessoas costumam usar e que não estão na descrição da lei.
SINONIMOS = {
    'I-1.1': 'fábrica indústria industrial galpão industrial manufatura produção beneficiamento agroindústria',
    'I-1.2': 'usina de asfalto usina de concreto concreteira betuminoso',
    'I-2.1': 'areal areia argila olaria cascalho saibro jazida lavra extração mineral piçarra barro',
    'I-2.2': 'algas calcárias areia marinha mineração no mar',
    'I-2.3': 'pedreira brita granito mármore calcário gipsita gesso ferro ouro mineração lavra',
    'I-2.4': 'mineração lavra jazida extração mineral',
    'I-3.1': 'reciclagem compostagem triagem lixo coleta seletiva',
    'I-3.2': 'aterro sanitário lixão lixo resíduos urbanos',
    'I-3.4': 'transbordo lixo',
    'I-3.10': 'aterro industrial resíduos industriais',
    'I-3.14': 'crematório cremação',
    'I-3.16': 'central de resíduos ecoponto',
    'I-3.18': 'ETEI efluente industrial tratamento de efluentes',
    'I-4.1': 'rede de esgoto esgotamento sanitário saneamento coletor interceptor emissário',
    'I-4.2': 'ETE estação de tratamento de esgoto',
    'I-4.4': 'limpa fossa caminhão limpa-fossa',
    'I-5.1': 'prédio edifício residencial casa apartamento condomínio vertical moradia',
    'I-5.2': 'conjunto habitacional casas populares habitação de interesse social minha casa minha vida',
    'I-5.3': 'loteamento lotes parcelamento do solo desmembramento remembramento condomínio de lotes',
    'I-5.4': 'igreja templo capela',
    'I-6.1': 'loja comércio supermercado atacadista escritório serviços galpão comercial restaurante',
    'I-6.2': 'ferro-velho sucata depósito de recicláveis',
    'I-6.3': 'posto de gasolina posto de combustível GNV',
    'I-6.5': 'clínica hospital dia veterinária laboratório odontológico posto de saúde',
    'I-6.6': 'clínica consultório veterinária',
    'I-6.10': 'shopping galeria centro comercial',
    'I-6.11.1': 'escola creche colégio',
    'I-6.11.2': 'universidade faculdade campus',
    'I-6.12.1': 'hotel pousada hostel flat',
    'I-6.12.2': 'resort complexo turístico',
    'I-6.12.3': 'camping',
    'I-7.1': 'estrada rodovia via pavimentação duplicação estrada vicinal contorno rodoviário',
    'I-7.2': 'ferrovia trilhos ramal ferroviário',
    'I-7.3': 'hidrovia navegação',
    'I-7.4': 'metrô VLT trem urbano',
    'I-7.5': 'ponte viaduto passarela',
    'I-7.6': 'acesso estrada de acesso',
    'I-8.2': 'irrigação pivô drenagem agrícola',
    'I-8.3': 'packing house embalagem de frutas',
    'I-8.4': 'assentamento reforma agrária',
    'I-8.5': 'plantio lavoura agricultura cana roça',
    'I-8.6': 'pecuária gado pasto curral fazenda',
    'I-8.7': 'granja aviário frango galinha',
    'I-8.8': 'suínos porcos pocilga granja',
    'I-9.1': 'base de distribuição tancagem combustível',
    'I-9.2': 'depósito de produtos químicos',
    'I-9.4': 'gasoduto oleoduto duto tubulação',
    'I-9.10': 'envase de gás GLP',
    'I-10.1': 'marina píer atracadouro cais',
    'I-10.2': 'retificação canalização de rio',
    'I-10.3': 'abertura de barra canal',
    'I-10.4': 'estação elevatória bombeamento recalque',
    'I-10.5': 'canteiro de obras',
    'I-10.6.1': 'quebra-mar espigão molhe',
    'I-10.6.2': 'engorda de praia aterro de praia',
    'I-10.6.3': 'muro de contenção orla enrocamento',
    'I-10.7.1': 'praça requalificação revitalização orla urbanização',
    'I-10.7.2': 'plano urbanístico projeto urbanístico',
    'I-11.1': 'água mineral poço engarrafamento',
    'I-11.2': 'barragem açude represa dique reservatório',
    'I-11.4': 'captação ETA estação de tratamento de água',
    'I-11.5': 'rede de distribuição de água abastecimento',
    'I-11.6': 'adutora',
    'I-11.7': 'drenagem pluvial galeria canal de drenagem',
    'I-11.8': 'poço artesiano poço tubular água subterrânea',
    'I-12.1': 'subestação',
    'I-12.2': 'linha de transmissão LT linha de distribuição',
    'I-12.3': 'fibra óptica telefonia cabo',
    'I-12.4': 'torre antena ERB celular',
    'I-12.5.1': 'eólica parque eólico aerogerador',
    'I-12.5.2': 'termelétrica gás natural UTE',
    'I-12.5.3': 'termelétrica biomassa bagaço',
    'I-12.5.4': 'termelétrica diesel óleo carvão',
    'I-12.5.5': 'hidrelétrica PCH CGH usina hidrelétrica',
    'I-12.5.6': 'solar fotovoltaica usina solar placas solares',
    'I-12.5.7': 'geração de energia hidrogênio baterias',
    'I-13.1': 'presídio penitenciária cadeia',
    'I-13.2': 'cemitério',
    'I-13.3': 'aeroporto',
    'I-13.4': 'porto terminal portuário',
    'I-13.5': 'hospital',
    'I-13.6': 'rodoviária terminal de ônibus terminal integrado',
    'I-13.7': 'aeródromo pista de pouso',
    'I-13.8': 'heliponto heliporto',
    'I-13.9': 'distrito industrial polo industrial condomínio industrial',
    'I-14.1': 'quadra ginásio',
    'I-14.2': 'estádio arena',
    'I-14.3': 'complexo esportivo vila olímpica',
    'I-14.5': 'trilha',
    'I-14.6': 'casa de shows',
    'I-14.9': 'clube',
    'I-14.10': 'parque aquático parque temático termas',
    'I-14.11': 'praça',
    'I-14.12': 'parque urbano parque de exposições',
    'I-15.1': 'manejo florestal',
    'I-15.2': 'carvoaria carvão',
    'I-15.3': 'viveiro de mudas',
    'I-16.8': 'zoológico',
    'II-1.1': 'transporte de produtos perigosos',
    'II-1.3': 'usina de asfalto móvel',
    'II-1.4': 'aterro hidráulico engorda de praia',
    'II-1.5': 'dragagem portuária',
    'II-1.6': 'terraplenagem desassoreamento dragagem movimentação de terra',
    'II-1.7': 'drenagem',
    'II-1.8': 'muro de contenção arrimo',
    'II-1.9': 'pavimentação calçamento asfaltamento',
    'II-1.11': 'revestimento de canal',
    'II-1.12': 'queimada',
    'II-1.14': 'desmatamento supressão de vegetação',
    'II-1.15': 'APP supressão em APP',
    'II-1.17': 'poda transplante de árvore',
    'II-1.23': 'recuperação de área degradada PRAD',
    'II-1.24': 'corte de árvore isolada',
}

# Tipologias que, em regra, não alteram o solo (operação de veículos, fauna, pesquisa).
SEM_SOLO = {'I-3.15.1', 'I-3.15.2', 'I-3.17', 'I-4.4', 'I-6.4', 'I-9.5', 'I-9.6', 'I-16.9',
            'II-1.1', 'II-1.10', 'II-1.25', 'II-1.26', 'II-1.27'}

def limpa(x):
    if x is None or (isinstance(x, float) and pd.isna(x)): return ''
    return re.sub(r'\s+', ' ', str(x)).strip()

def num(s): return float(s.replace('.', '').replace(',', '.'))

def intervalos(faixa):
    """'Até 500, Acima de 500 a 2.000 e Acima de 2.000' -> [[0,500],[500,2000],[2000,None]]."""
    f = faixa.split('–')[-1] if '–' in faixa else faixa
    if not re.search(r'At[ée]|Acima', f): return None
    out = []
    for m in re.finditer(r'(At[ée])\s*([\d.,]+)|Acima de\s*([\d.,]+)(?:\s*a\s*([\d.,]+))?', f):
        if m.group(1): out.append([0, num(m.group(2))])
        else: out.append([num(m.group(3)), num(m.group(4)) if m.group(4) else None])
    return out or None

def unidade(param):
    p = param.lower()
    if 'm³' in p or 'm3' in p and 'área' not in p: return None
    if re.search(r'\bha\b|hectare', p) and ('área' in p or 'hectare' in p): return {'tipo': 'area', 'un': 'ha'}
    if 'área' in p and ('m²' in p or 'm2' in p or 'metros quadrados' in p): return {'tipo': 'area', 'un': 'm2'}
    if ('extensão' in p or 'comprimento' in p) and '(km)' in p: return {'tipo': 'comprimento', 'un': 'km'}
    if ('extensão' in p or 'comprimento' in p) and '(m)' in p: return {'tipo': 'comprimento', 'un': 'm'}
    return None

df = pd.read_excel(XLSX, 'Lista final', dtype=object)
IN = pd.read_csv(RAIZ / 'data' / 'in_anexo2.csv', dtype=str).fillna('')
in_itens = {int(r.n): {'tipo': r.tipo, 'det': r.detalhamento, 'sub': '' if r.subdetalhamento in ('-', '') else r.subdetalhamento,
                       'nivel': r.nivel} for r in IN.itertuples()}

tips, ordem = {}, []
for r in df.to_dict('records'):
    anexo = 'II' if 'II' in limpa(r['Anexo da lei']) else 'I'
    cod = limpa(r['Código'])
    if not cod: continue
    tid = f'{anexo}-{cod}'
    if tid not in tips:
        tips[tid] = {'id': tid, 'anexo': anexo, 'codigo': cod, 'tabela': limpa(r['Tabela / Autorização']),
                     'descricao': limpa(r['Tipologia / Empreendimento']), 'parametro': limpa(r['Parâmetro / unidade de medida']),
                     'unidade': unidade(limpa(r['Parâmetro / unidade de medida'])), 'semSolo': tid in SEM_SOLO,
                     'sinonimos': SINONIMOS.get(tid, ''), 'linhas': []}
        ordem.append(tid)
    faixa = limpa(r['Faixas de porte a considerar'])
    if faixa == 'CPRH/PE': faixa = 'Todos'
    retirar = limpa(r['Retirar da lista da demanda IPHAN?'])
    rel = limpa(r['Relação com a IN'])
    n = limpa(r['Nº do Anexo II da IN IPHAN'])
    n = int(float(n)) if re.fullmatch(r'\d+(\.0)?', n) else None
    outros = [int(x) for x in re.findall(r'(?:^|;\s*)(\d{1,3}) – ', limpa(r['Outros itens da IN contemplados']))]
    if retirar in ('Sim', 'CPRH/PE'): sit = 'dispensada'
    elif rel == 'Sem correspondência': sit = 'outros'
    else: sit = 'enviar'
    tips[tid]['linhas'].append({
        'faixa': faixa, 'intervalos': intervalos(faixa), 'in': n, 'outros': outros, 'relacao': rel, 'situacao': sit,
        'justRelacao': re.sub(r'\s*Tipologia da lista da CPRH[^.]*\.', '', limpa(r['Justificativa da relação com a IN'])),
        'justRetirada': limpa(r['Justificativa da retirada da lista']).replace(', da lista da CPRH.', ' (Anexo II da lei).'),
    })

dados = {'versao': VERSAO, 'gerado': datetime.date.today().strftime('%d/%m/%Y'),
         'tipologias': [tips[t] for t in ordem], 'in': in_itens}
txt = json.dumps(dados, ensure_ascii=False, separators=(',', ':'))
(RAIZ / 'data' / 'tipologias.json').write_text(txt, encoding='utf-8')
(RAIZ / 'data' / 'tipologias.js').write_text('window.DADOS=' + txt + ';\n', encoding='utf-8')
print(len(ordem), 'tipologias;', sum(len(t['linhas']) for t in tips.values()), 'linhas')
