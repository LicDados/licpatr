/* Enquadramento IPHAN-PE – Lei 14.249/2010 × IN IPHAN 06/2025 */
{
'use strict';

/* ------------------------------------------------------------------ tema */
const RAIZ = document.documentElement;
function aplicarTema(t) {
  RAIZ.dataset.theme = t;
  const b = document.getElementById('btn-tema');
  if (b) {
    const sol = '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>';
    const lua = '<path d="M20.5 14.5A8.5 8.5 0 1 1 9.5 3.5a7 7 0 0 0 11 11z"/>';
    b.innerHTML = `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true">${t === 'dark' ? sol : lua}</svg><span>${t === 'dark' ? 'Modo claro' : 'Modo escuro'}</span>`;
    b.setAttribute('aria-pressed', String(t === 'dark'));
  }
}
let temaSalvo = null;
try { temaSalvo = localStorage.getItem('tema'); } catch (e) { /* sem armazenamento */ }
aplicarTema(temaSalvo || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'));

/* ------------------------------------------------------------------ dados */
const D = window.DADOS;
const IN = D.in;
/* Itens do Anexo II da IN sem tipologia correspondente na Lei 14.249/2010:
   entram na busca como enquadramento direto pela IN (sempre enviados ao SAIP). */
const SINONIMOS_IN = {
  4: 'manutenção pista pátio aeroporto aeródromo', 5: 'replantio reflorestamento sem revolvimento',
  14: 'subestação parque eólico', 15: 'ampliação subestação parque eólico', 16: 'estrada acesso parque eólico ampliação',
  19: 'manutenção termelétrica usina térmica', 21: 'geração distribuída solar fotovoltaica telhado microgeração minigeração placas',
  24: 'manutenção subestação estação transformadora', 25: 'usina etanol biodiesel biocombustível álcool',
  35: 'aterro sanitário lixão grande porte resíduos', 36: 'reservatório amortecimento cheias piscinão bacia de retenção drenagem',
  37: 'manutenção reservatório amortecimento cheias', 38: 'posteamento poste rede elétrica baixa tensão',
  39: 'subestação urbana estação transformadora pequena', 40: 'subestação urbana estação transformadora grande',
  42: 'ampliação rede subterrânea energia dados leito existente', 43: 'rede de gás gás encanado gasoduto urbano distribuição de gás',
  44: 'ampliação rede de gás leito existente', 48: 'adutora rede de água esgoto fora de via pública rural',
  56: 'sísmica sondagem furo estudo sísmico petróleo gás', 57: 'poço exploratório furo exploração petróleo gás',
  60: 'duto gasoduto oleoduto leito existente', 66: 'açude barragem barreiro pequeno porte barramento',
  71: 'transposição integração de bacias canal', 72: 'eclusa transposição de desnível', 73: 'canteiro jazida empréstimo bota-fora recursos hídricos',
  77: 'perímetro irrigado projeto público de irrigação', 79: 'adutora rede de abastecimento faixa de domínio rodovia',
  81: 'manutenção microdrenagem bueiro galeria', 82: 'manutenção perímetro irrigado projeto público de irrigação',
  84: 'manutenção eclusa', 87: 'manutenção açude barragem dique', 88: 'manutenção transposição integração de bacias',
  91: 'recuperação bacia hidrográfica', 92: 'recuperação bacia hidrográfica grande', 94: 'duplicação rodovia fora da faixa de domínio',
  104: 'duplicação metrô trem ferrovia urbana fora da faixa', 110: 'terceira via BRT corredor de ônibus manutenção via faixa de domínio',
  111: 'terceira via BRT corredor de ônibus fora da faixa', 116: 'teleférico bondinho funicular plano inclinado elevador',
};
const ITENS_LIGADOS = new Set(D.tipologias.flatMap(t => t.linhas.flatMap(l => [l.in, ...l.outros])).filter(Boolean));
const DIRETOS = Object.keys(IN).map(Number).filter(n => !ITENS_LIGADOS.has(n)).sort((a, b) => a - b).map(n => ({
  id: 'IN-' + n, anexo: 'IN', codigo: String(n), direto: true,
  tabela: 'Item da IN sem tipologia na lei estadual',
  descricao: `${IN[n].tipo}: ${IN[n].det}${IN[n].sub ? ' (' + IN[n].sub + ')' : ''}`,
  parametro: '', unidade: null, semSolo: false, sinonimos: SINONIMOS_IN[n] || '',
  linhas: [{faixa: 'Todos', intervalos: null, in: n, outros: [], relacao: 'Direta', situacao: 'enviar',
    justRelacao: 'Este tipo de empreendimento está no Anexo II da IN IPHAN nº 06/2025, mas não tem tipologia correspondente na Lei Estadual nº 14.249/2010. O enquadramento é feito diretamente pelo item da IN, e nenhuma regra da lista retira esse tipo de empreendimento da demanda.',
    justRetirada: ''}],
}));
const TIPS = [...D.tipologias, ...DIRETOS];
const PORID = Object.fromEntries(TIPS.map(t => [t.id, t]));

const CFG = {
  raioKm: 2,
  wfs: 'https://geoserver.iphan.gov.br/geoserver/wfs',
  wms: 'https://geoserver.iphan.gov.br/geoserver/wms',
  camada: 'SICG:sitios',
  camadaPol: 'SICG:sitios_pol',
  copiaLocal: 'data/sitios_pe.geojson',
  tempoLimite: 15000,
  // Proxy CORS (Cloudflare Worker). Configure em config.js; veja o README.
  proxy: (window.LICPATR_CONFIG && window.LICPATR_CONFIG.proxy) || '',
  jsonp: !!(window.LICPATR_CONFIG && window.LICPATR_CONFIG.jsonp),
};

const NIVEIS = {
  I:   {obra: 'Baixa interferência no solo, fora de sítios arqueológicos cadastrados.', pede: 'Termo de Compromisso do Empreendedor (TCE), conforme o Anexo III da IN (art. 18, I).'},
  II:  {obra: 'Baixa e média interferência no solo, com dimensões que permitem ajustes ou medidas preventivas em campo.', pede: 'Projeto de Acompanhamento Arqueológico, com arqueólogo em campo durante as obras (arts. 20 a 22).'},
  III: {obra: 'Média e alta interferência no solo, em grandes áreas, com pouca flexibilidade para mudar localização ou traçado.', pede: 'Projeto de Avaliação de Impacto ao Patrimônio Arqueológico – PAIPA (art. 23).'},
  IV:  {obra: 'Média e alta interferência no solo, com traçado ou estruturas definidos só após a Licença Prévia.', pede: 'Avaliação de Potencial de Impacto ao Patrimônio Arqueológico – PAPIPA (arts. 24 a 27).'},
};
const SIT = {
  enviar:     {tag: 'Enviar ao SAIP', curto: 'enviar'},
  outros:     {tag: 'Enviar ao SAIP como “Outros”', curto: 'outros'},
  dispensada: {tag: 'Dispensada', curto: 'dispensada'},
};
const UN = {m2: 'm²', ha: 'ha', km: 'km', m: 'm'};

/* -------------------------------------------------------------- utilidades */
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const norm = s => String(s ?? '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
const fmt = (n, d = 0) => Number(n).toLocaleString('pt-BR', {minimumFractionDigits: d, maximumFractionDigits: d});
const hoje = () => { const d = new Date(); return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`; };
const rotTip = t => t.direto ? `Item ${t.codigo} da IN` : `${t.anexo === 'II' ? 'Anexo II – ' : ''}${t.codigo}`;
const itemTxt = n => { const i = IN[n]; return i ? `${i.tipo}: ${i.det}${i.sub ? ' (' + i.sub + ')' : ''}` : ''; };
const itemCurto = n => { const i = IN[n]; if (!i) return ''; const d = i.det.length > 70 ? i.det.slice(0, 68).replace(/\s+\S*$/, '') + '…' : i.det; return `${d}${i.sub ? ' (' + i.sub + ')' : ''}`; };
function semRelacao(txt) {
  // retira as frases que falam em correspondência direta ou parcial com a IN
  const frases = []; let nivel = 0, ini = 0;
  for (let k = 0; k < txt.length; k++) {
    const c = txt[k];
    if (c === '(') nivel++; else if (c === ')') nivel = Math.max(0, nivel - 1);
    else if (c === '.' && nivel === 0 && (k === txt.length - 1 || txt[k + 1] === ' ') && !/\d$/.test(txt.slice(ini, k)) ) { frases.push(txt.slice(ini, k + 1).trim()); ini = k + 1; }
  }
  if (ini < txt.length) frases.push(txt.slice(ini).trim());
  return frases.filter(f => f && !/correspond[êe]ncia (direta|parcial)|por inteiro|^sem correspond[êe]ncia\.?$/i.test(f)).join(' ');
}
const faixaTxt = l => ({'Todos': 'Todos os portes', 'Desconsiderar': 'Todos os portes'}[l.faixa] || l.faixa);

/* ------------------------------------------------------------------ estado */
const S = {tip: null, li: null, item: null, valor: null, geom: null, medida: null, solo: null, sitios: null, fonte: null, medirPorte: false};

/* ======================================================= busca por texto */
const PARADAS = new Set('a o e de da do das dos em no na nos nas um uma para por com sem que ou ao aos as os se sua seu suas seus como mais menos ate entre sobre tipo tipos area areas outro outros outras similares similar etc obra obras implantacao construcao empreendimento empreendimentos atividade atividades sistema sistemas servico servicos'.split(' '));
function raiz(w) {
  if (w.length <= 3) return w;
  if (/oes$|aes$/.test(w)) w = w.slice(0, -3) + 'ao';
  else if (/ais$/.test(w)) w = w.slice(0, -3) + 'al';
  else if (/eis$/.test(w)) w = w.slice(0, -3) + 'el';
  else if (/s$/.test(w) && !/ss$/.test(w)) w = w.slice(0, -1);
  return w.slice(0, 7);
}
const termos = s => norm(s).split(/[^a-z0-9]+/).filter(w => w && !PARADAS.has(w) && !/^\d+$/.test(w)).map(raiz);

const INDICE = TIPS.map(t => {
  const lin = t.linhas;
  const itens = [...new Set(lin.flatMap(l => [l.in, ...l.outros]).filter(Boolean))];
  const campos = [
    [termos(t.descricao), 3],
    [termos(t.sinonimos), 2.5],
    [termos(t.tabela), 1],
    [termos(itens.map(itemTxt).join(' ')), 0.8],
  ];
  return {t, campos, len: campos.reduce((a, [w]) => a + w.length, 0)};
});
const MEDIA = INDICE.reduce((a, d) => a + d.len, 0) / INDICE.length;
const casa = (q, w) => q === w || (q.length >= 4 && w.startsWith(q)) || (w.length >= 4 && q.startsWith(w));

function procurar(texto, limite = 6) {
  const qs = [...new Set(termos(texto))];
  if (!qs.length) return [];
  const N = INDICE.length;
  const idf = Object.fromEntries(qs.map(q => {
    const df = INDICE.filter(d => d.campos.some(([ws]) => ws.some(w => casa(q, w)))).length;
    return [q, Math.log(1 + (N - df + 0.5) / (df + 0.5))];
  }));
  const res = INDICE.map(d => {
    let s = 0; const achou = new Set();
    for (const q of qs) {
      let tf = 0;
      for (const [ws, peso] of d.campos) for (const w of ws) if (casa(q, w)) { tf += peso; achou.add(q); }
      if (tf) s += idf[q] * (tf * 2.2) / (tf + 1.2 * (0.25 + 0.75 * d.len / MEDIA));
    }
    return {t: d.t, s, achou: [...achou]};
  }).filter(r => r.s > 0).sort((a, b) => b.s - a.s);
  return res.slice(0, limite);
}

function porCodigo(txt) {
  const mi = norm(txt).match(/^\s*(?:in|item)\s*(?:n[ºo°.]?\s*)?(\d{1,3})\s*$/);
  if (mi) {
    const n = Number(mi[1]);
    if (!IN[n]) return [];
    // item sem tipologia na lei: enquadramento direto; com tipologia: as tipologias ligadas a ele
    return TIPS.filter(t => t.linhas.some(l => l.in === n || l.outros.includes(n)))
      .sort((a, b) => (b.linhas.some(l => l.in === n) ? 1 : 0) - (a.linhas.some(l => l.in === n) ? 1 : 0));
  }
  const m = norm(txt).replace(/anexo/g, ' ').match(/^\s*(ii|i)?\s*[-–]?\s*(\d+(?:\.\d+)*)\s*(ii|i)?\s*$/);
  if (!m) return [];
  const anexo = (m[1] || m[3] || '').toUpperCase();
  const cod = m[2];
  return TIPS.filter(t => !t.direto && (t.codigo === cod || t.codigo.startsWith(cod + '.')) && (!anexo || t.anexo === anexo))
             .sort((a, b) => (a.codigo === cod ? -1 : 0) - (b.codigo === cod ? -1 : 0));
}

/* medida citada no texto: "12 ha", "3.500 m²", "2,5 km" */
function medidaNoTexto(txt) {
  const re = /(\d{1,3}(?:\.\d{3})+(?:,\d+)?|\d+(?:[.,]\d+)?)\s*(m²|m2|metros?\s+quadrados?|hectares?|ha|km|quil[oô]metros?|metros?|m)(?![a-zà-ú0-9])/gi;
  const m = re.exec(txt);
  if (!m) return null;
  let v = m[1];
  v = /^\d{1,3}(\.\d{3})+(,\d+)?$/.test(v) ? Number(v.replace(/\./g, '').replace(',', '.')) : Number(v.replace(',', '.'));
  const u = norm(m[2]);
  if (/^m2|^m²|quadrad/.test(u) || m[2] === 'm²') return {tipo: 'area', m2: v};
  if (/^h/.test(u)) return {tipo: 'area', m2: v * 10000};
  if (/^k|^quil/.test(u)) return {tipo: 'comprimento', m: v * 1000};
  return {tipo: 'comprimento', m: v};
}
const converte = (med, un) => med.tipo === 'area' ? (un === 'ha' ? med.m2 / 10000 : med.m2) : (un === 'km' ? med.m / 1000 : med.m);

/* ======================================================== passo 1 */
function sugestaoHTML(t, extra = '') {
  const sits = [...new Set(t.linhas.map(l => l.situacao))].map(s => `<span class="tag ${s}">${SIT[s].tag}</span>`).join(' ');
  return `<span class="cod">${esc(rotTip(t))}</span><span>${esc(t.descricao)}</span><span class="sub">${esc(t.tabela)} · ${sits}</span>${extra}`;
}
function mostrarSugestoes() {
  const q = $('#busca').value.trim();
  const ul = $('#sugestoes');
  if (!q) { ul.innerHTML = ''; return; }
  const cods = porCodigo(q);
  const txt = cods.length ? [] : procurar(q, 8).map(r => r.t);
  const lista = [...cods, ...txt].slice(0, 8);
  ul.innerHTML = lista.length
    ? lista.map(t => `<li><button type="button" data-id="${esc(t.id)}">${sugestaoHTML(t)}</button></li>`).join('')
    : '<li class="dica">Nenhuma tipologia encontrada. Tente outra palavra, o número de um item da IN (por exemplo, “IN 116”) ou use “Quero descrever a obra”.</li>';
}

function inferir() {
  const txt = $('#descr').value.trim();
  const out = $('#inferencia');
  if (txt.length < 4) { out.innerHTML = '<p class="aviso">Escreva uma descrição com algumas palavras sobre a obra.</p>'; return; }
  const todos = procurar(txt, 40);
  const med = medidaNoTexto(txt);
  if (!todos.length) { out.innerHTML = '<p class="aviso">Não encontrei tipologia parecida. Tente usar palavras como “loteamento”, “galpão”, “estrada”, “posto de combustível” ou consulte a lista completa.</p>'; return; }
  const max = todos[0].s;
  const lei = todos.filter(r => !r.t.direto).slice(0, 5);
  const diretos = todos.filter(r => r.t.direto && r.s >= max * 0.5).slice(0, 3);
  const cand = r => `<button type="button" class="cand" data-id="${esc(r.t.id)}">${sugestaoHTML(r.t,
      `<span class="barra" title="Semelhança"><i style="width:${Math.max(8, Math.round(100 * r.s / max))}%"></i></span><span class="sub">Termos em comum: ${esc(r.achou.join(', '))}</span>`)}</button>`;
  out.innerHTML = `<p class="dica">Tipologias mais parecidas com a descrição, da mais provável para a menos provável. Escolha a que corresponde à obra.${med ? ' Medida encontrada no texto: <b>' + (med.tipo === 'area' ? fmt(med.m2) + ' m²' : fmt(med.m) + ' m') + '</b>.' : ''}</p>` +
    (lei.length ? lei.map(cand).join('') : '<p class="dica">Nenhuma tipologia da lei estadual parecida.</p>') +
    (diretos.length ? `<p class="dica sep-in"><b>Itens da IN sem tipologia na lei estadual.</b> Se a obra for um destes, o enquadramento é direto pelo item da IN.</p>` + diretos.map(cand).join('') : '');
  out.dataset.medida = med ? JSON.stringify(med) : '';
}

/* ======================================================== passo 2 */
function escolher(id, opts = {}) {
  const t = PORID[id];
  if (!t) return;
  Object.assign(S, {tip: t, li: null, item: null, valor: null, solo: t.semSolo ? 'nao' : null, medirPorte: false});
  $('#sugestoes').innerHTML = '';
  $('#p2').hidden = false;
  $('#tip-escolhida').innerHTML = `<div><p class="cod">${esc(rotTip(t))} · ${esc(t.tabela)}</p><p><b>${esc(t.descricao)}</b></p><p class="dica">${t.direto ? 'Item do Anexo II da IN IPHAN nº 06/2025 sem tipologia correspondente na Lei Estadual nº 14.249/2010.' : 'Porte medido por: ' + esc(t.parametro || '—')}</p></div><button type="button" id="btn-trocar" class="btn sec">Trocar tipologia</button>`;
  if (t.linhas.length === 1) S.li = 0;
  renderPorte();
  if (opts.medida && t.unidade && opts.medida.tipo === t.unidade.tipo) definirValor(converte(opts.medida, t.unidade.un));
  if (opts.linha != null) { S.li = opts.linha; renderPorte(); }
  atualizar();
  history.replaceState(null, '', '#t-' + t.id);
  $('#p2').scrollIntoView({behavior: 'smooth', block: 'start'});
}

function linhaDoValor(t, v) {
  return t.linhas.findIndex(l => l.intervalos && l.intervalos.some(([a, b]) => (a === 0 ? v >= 0 : v > a) && (b == null || v <= b)));
}
function definirValor(v) {
  const t = S.tip;
  S.valor = v;
  const inp = $('#valor');
  if (inp && document.activeElement !== inp) inp.value = String(Math.round(v * 100) / 100).replace('.', ',');
  const i = linhaDoValor(t, v);
  S.li = i >= 0 ? i : null;
  S.item = null;
  renderOpcoesLinhas();
  renderItens();
  const msg = $('#msg-valor');
  if (msg) msg.innerHTML = i < 0 ? '<p class="aviso">O valor informado não está em nenhuma faixa da lei para esta tipologia. Confira o valor e a unidade, ou escolha a faixa abaixo.</p>' : '';
  atualizar();
}

function renderPorte() {
  const t = S.tip, box = $('#porte');
  const numerica = t.linhas.some(l => l.intervalos);
  if (t.linhas.length === 1) {
    box.innerHTML = t.direto
      ? `<p class="ok">Enquadramento direto pelo item ${t.codigo} da IN, nível ${esc(IN[t.codigo].nivel)}. Não há faixa de porte da lei estadual para este tipo de empreendimento.</p>`
      : `<p class="ok">O porte não muda o enquadramento desta tipologia (${esc(faixaTxt(t.linhas[0]))}).</p>`;
  } else {
    const un = t.unidade ? UN[t.unidade.un] : '';
    box.innerHTML = (numerica ? `
      <div class="linha-porte">
        <div><label for="valor">Porte do empreendimento${un ? ' (' + un + ')' : ''}</label>
        <input id="valor" inputmode="decimal" placeholder="Ex.: 2.500"></div>
        ${t.unidade ? '<button type="button" id="btn-medir" class="btn sec">Não sei o porte: medir no mapa</button>' : ''}
      </div>
      <p class="dica">${esc(t.parametro)}. ${t.unidade ? 'Se não souber, envie o arquivo da área ou desenhe no mapa (passo 4) para medir.' : 'Esta unidade não pode ser medida no mapa; consulte o projeto.'}</p>
      <div id="msg-valor"></div>
      <p><b>Faixa de porte</b> ${numerica ? '(escolhida pelo valor, ou marque abaixo)' : ''}</p>` : '<p><b>Qual opção descreve o empreendimento?</b></p>') + '<div class="opcoes" id="op-linhas"></div>';
    renderOpcoesLinhas();
  }
  renderItens();
}
function renderOpcoesLinhas() {
  const box = $('#op-linhas');
  if (!box) return;
  const t = S.tip;
  box.innerHTML = t.linhas.map((l, i) => {
    const rot = l.faixa === 'Todos' ? itemTxt(l.in) : faixaTxt(l);
    const sub = l.faixa === 'Todos' ? `Item ${l.in} da IN` : (l.in ? `Item ${l.in} da IN – ${itemTxt(l.in)}` : 'Sem item correspondente na IN');
    return `<label class="opcao"><input type="radio" name="linha" value="${i}" ${S.li === i ? 'checked' : ''}><span>${esc(rot)}${t.unidade && l.intervalos ? ' ' + UN[t.unidade.un] : ''} <span class="tag ${l.situacao}">${SIT[l.situacao].tag}</span><small>${esc(sub)}</small></span></label>`;
  }).join('');
}
function renderItens() {
  const box = $('#itens-in');
  const l = S.li != null ? S.tip.linhas[S.li] : null;
  if (!l || !l.outros.length || !l.in) { box.innerHTML = ''; return; }
  const ops = [l.in, ...l.outros];
  box.innerHTML = `<p><b>Esta tipologia abrange mais de um tipo de obra na IN. Qual descreve melhor o seu caso?</b></p>${S.item == null ? '<p class="dica">Enquanto nenhuma opção é marcada, o resultado mostra o enquadramento principal.</p>' : ''}<div class="opcoes">` +
    ops.map(n => `<label class="opcao"><input type="radio" name="item" value="${n}" ${S.item === n ? 'checked' : ''}><span>${esc(itemTxt(n))}<small>Item ${n} · Nível ${esc(IN[n].nivel)}${n === l.in ? ' · enquadramento principal' : ''}</small></span></label>`).join('') + '</div>';
}

/* ======================================================== passo 3 */
function itemAtual() {
  const l = S.tip.linhas[S.li];
  return l.in ? (S.item ?? l.in) : null;
}
function veredito() {
  const t = S.tip, l = t.linhas[S.li], n = itemAtual();
  const i = n ? IN[n] : null;
  let h = '', p = '';
  if (l.situacao === 'enviar') {
    h = 'Deve ser enviado ao SAIP';
    p = t.direto
      ? `Enquadramento direto: item ${n} do Anexo II da IN IPHAN nº 06/2025, nível ${i.nivel}. Não há tipologia correspondente na Lei nº 14.249/2010.`
      : `Enquadramento: item ${n} do Anexo II da IN IPHAN nº 06/2025, nível ${i.nivel}.`;
  } else if (l.situacao === 'outros') {
    h = 'Deve ser enviado ao SAIP na categoria “Outros”';
    p = 'Não há item da IN que descreva esta tipologia. Informe a tipologia da lei e descreva a obra; o IPHAN define o nível com base nos critérios do Anexo I (art. 9º, § 8º, da IN).';
  } else {
    h = 'Dispensado de envio ao SAIP';
    p = 'Esta tipologia, nesta faixa de porte, não precisa ser cadastrada no SAIP, salvo se a obra alterar o solo e houver sítio arqueológico cadastrado a até 2 km. Faça a verificação no passo 4.';
  }
  return {h, p, n, i, l};
}
function renderResultado() {
  const t = S.tip;
  const {h, p, n, i, l} = veredito();
  const just = l.situacao === 'dispensada' && l.justRetirada ? l.justRetirada : semRelacao(l.justRelacao);
  $('#res').innerHTML = `
    <div class="veredito ${l.situacao}"><h3>${esc(h)}</h3><p>${esc(p)}</p></div>
    <dl class="ficha">
      <div><dt>Tipologia da lei</dt><dd>${t.direto ? 'Sem tipologia correspondente na Lei nº 14.249/2010' : esc(rotTip(t)) + ' – ' + esc(t.descricao)}</dd></div>
      <div><dt>Faixa de porte</dt><dd>${t.direto ? 'Não se aplica' : esc(faixaTxt(l))}${t.unidade && l.intervalos ? ' ' + UN[t.unidade.un] : ''}${S.valor != null ? '<br><small>Valor informado: ' + fmt(S.valor, 2) + ' ' + (t.unidade ? UN[t.unidade.un] : '') + '</small>' : ''}</dd></div>
      <div><dt>Item da IN</dt><dd>${n ? `<span class="grande">${n}</span><br>${esc(itemTxt(n))}` : (l.situacao === 'outros' ? '“Outros”' : 'Sem item correspondente')}</dd></div>
      <div><dt>Nível</dt><dd>${i && l.situacao !== 'dispensada' ? `<span class="grande">${esc(i.nivel)}</span><br>${esc(NIVEIS[i.nivel]?.pede || '')}` : (i ? `Nível ${esc(i.nivel)} se houver envio` : 'Definido pelo IPHAN')}</dd></div>
    </dl>
    ${just ? `<p class="just">${esc(just)}</p>` : ''}`;
}

/* ======================================================== passo 4 – mapa */
let mapa = null, camEmp = null, camRaio = null, camSitios = null, desenho = null, wmsPt = null, wmsPol = null, desenhando = false;
function traduzirDesenho() {
  const d = L.drawLocal;
  Object.assign(d.draw.toolbar.buttons, {polygon: 'Desenhar polígono (área)', polyline: 'Desenhar linha (traçado)', rectangle: 'Desenhar retângulo', marker: 'Marcar ponto'});
  Object.assign(d.draw.toolbar.actions, {title: 'Cancelar desenho', text: 'Cancelar'});
  Object.assign(d.draw.toolbar.finish, {title: 'Concluir desenho', text: 'Concluir'});
  Object.assign(d.draw.toolbar.undo, {title: 'Apagar último ponto', text: 'Apagar último ponto'});
  d.draw.handlers.polygon.tooltip = {start: 'Clique para começar a área.', cont: 'Clique para continuar.', end: 'Clique no primeiro ponto para fechar.'};
  d.draw.handlers.polyline.tooltip = {start: 'Clique para começar a linha.', cont: 'Clique para continuar.', end: 'Clique no último ponto para terminar.'};
  d.draw.handlers.rectangle.tooltip = {start: 'Clique e arraste para desenhar.'};
  d.draw.handlers.marker.tooltip = {start: 'Clique no mapa para marcar o ponto.'};
  Object.assign(d.edit.toolbar.buttons, {edit: 'Editar desenho', editDisabled: 'Nada para editar', remove: 'Apagar desenho', removeDisabled: 'Nada para apagar'});
  Object.assign(d.edit.toolbar.actions.save, {title: 'Salvar alterações', text: 'Salvar'});
  Object.assign(d.edit.toolbar.actions.cancel, {title: 'Cancelar', text: 'Cancelar'});
  Object.assign(d.edit.toolbar.actions.clearAll, {title: 'Apagar tudo', text: 'Apagar tudo'});
}
function iniciarMapa() {
  if (mapa) { setTimeout(() => mapa.invalidateSize(), 60); return; }
  traduzirDesenho();
  mapa = L.map('mapa', {zoomControl: true}).setView([-8.35, -37.9], 7);
  const osm = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {maxZoom: 19, className: 'osm-tiles', attribution: '&copy; colaboradores do <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'}).addTo(mapa);
  const sat = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {maxZoom: 19, attribution: 'Imagens &copy; Esri, Maxar, Earthstar Geographics'});
  wmsPt = L.tileLayer.wms(CFG.wms, {layers: CFG.camada, format: 'image/png', transparent: true, attribution: 'Sítios: IPHAN/SICG'});
  wmsPol = L.tileLayer.wms(CFG.wms, {layers: CFG.camadaPol, format: 'image/png', transparent: true, opacity: .7, attribution: 'Sítios: IPHAN/SICG'});
  L.control.layers({'OpenStreetMap': osm, 'Esri satélite': sat}, {'Sítios – pontos (SICG/IPHAN)': wmsPt, 'Sítios – polígonos (SICG/IPHAN)': wmsPol}, {collapsed: window.innerWidth < 760}).addTo(mapa);
  L.control.scale({imperial: false}).addTo(mapa);
  camEmp = L.featureGroup().addTo(mapa);
  camRaio = L.featureGroup().addTo(mapa);
  camSitios = L.featureGroup().addTo(mapa);
  desenho = new L.Control.Draw({
    draw: {polygon: {allowIntersection: false, showArea: false}, polyline: {metric: true}, rectangle: {}, marker: {}, circle: false, circlemarker: false},
    edit: {featureGroup: camEmp, remove: true},
  });
  mapa.addControl(desenho);
  mapa.on(L.Draw.Event.CREATED, e => { camEmp.addLayer(e.layer); geomDoMapa(); });
  mapa.on(L.Draw.Event.EDITED, geomDoMapa);
  mapa.on(L.Draw.Event.DELETED, geomDoMapa);
  for (const [ev, v] of [['DRAWSTART', true], ['DRAWSTOP', false], ['EDITSTART', true], ['EDITSTOP', false], ['DELETESTART', true], ['DELETESTOP', false]]) mapa.on(L.Draw.Event[ev], () => { desenhando = v; });
  mapa.on('click', consultarClique);
  mapa.on('overlayadd overlayremove', marcarConsultavel);
  wmsPt.addTo(mapa);
  marcarConsultavel();
}
/* ---------- pop-up de sítios (clique nas camadas do IPHAN) ---------- */
const ICO_SITIO = '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 21h18M5 21V10M19 21V10M9 21v-6h6v6M2 10l10-6 10 6"/></svg>';
const CAMPOS = [
  ['identificacao_bem', 'Nome'], ['co_iphan', 'Código IPHAN'], ['ds_classificacao', 'Classificação'], ['ds_tipo_bem', 'Tipo'],
  ['ds_natureza', 'Natureza'], ['no_logradouro', 'Logradouro'], ['nu_logradouro', 'Número'], ['dt_cadastro', 'Data de cadastro'],
  ['sintese_bem', 'Síntese'], ['id_bem', 'ID do bem (SICG)'],
];
const TECNICO = /^(id_natureza|id_classificacao|id_tipo_bem|sg_tipo_bem|codigo_iphan|objectid|fid|gid|id|geom|the_geom|shape.*|bbox)$/i;
function valorCampo(k, v) {
  if (v == null || v === '') return '—';
  if (k === 'dt_cadastro' && /^\d{4}-\d{2}-\d{2}/.test(v)) { const [a, m, d] = String(v).slice(0, 10).split('-'); return `${d}/${m}/${a}`; }
  return String(v);
}
function linhasSitio(p) {
  p = p || {};
  const out = [];
  for (const [k, r] of CAMPOS) if (k in p) out.push([r, valorCampo(k, p[k])]);
  for (const [k, v] of Object.entries(p)) if (!CAMPOS.some(c => c[0] === k) && !TECNICO.test(k)) out.push([k, valorCampo(k, v)]);
  return out;
}
function cartaoSitio(item) {
  const extra = item.extra || [];
  const linhas = [...extra, ...linhasSitio(item.props)];
  return `<div class="pop-cab">${ICO_SITIO}<span>${esc(item.camada)}</span></div>
    <div class="pop-nome">${esc(item.props?.identificacao_bem || nomeSitio(item.props))}</div>
    <div class="pop-rolagem"><table>${linhas.map(([k, v]) => `<tr><td>${esc(k)}</td><td>${esc(v)}</td></tr>`).join('')}</table></div>
    ${item.fonte ? `<div class="pop-fonte">Fonte: ${esc(item.fonte)}</div>` : ''}`;
}
function conteudoPopup(itens) {
  const el = document.createElement('div');
  el.className = 'pop-sitio-corpo';
  let k = 0;
  const desenhar = () => {
    const it = itens[k];
    el.innerHTML = cartaoSitio(it) + `<div class="pop-acoes">
      ${itens.length > 1 ? `<button type="button" data-p="-1" aria-label="Anterior">‹</button><span>${k + 1} de ${itens.length}</span><button type="button" data-p="1" aria-label="Próximo">›</button>` : '<span></span>'}
      <button type="button" data-copiar="1">Copiar dados</button></div>`;
  };
  el.addEventListener('click', async ev => {
    const b = ev.target.closest('button');
    if (!b) return;
    ev.stopPropagation();
    if (b.dataset.p) { k = (k + Number(b.dataset.p) + itens.length) % itens.length; desenhar(); }
    if (b.dataset.copiar) {
      const it = itens[k];
      const txt = [it.camada, ...[...(it.extra || []), ...linhasSitio(it.props)].map(([a, v]) => `${a}: ${v}`)].join('\n');
      try { await navigator.clipboard.writeText(txt); b.textContent = 'Copiado'; } catch (e) { b.textContent = 'Não foi possível copiar'; }
      setTimeout(() => { b.textContent = 'Copiar dados'; }, 1800);
    }
  });
  L.DomEvent.disableClickPropagation(el);
  desenhar();
  return el;
}
const popupSitio = (latlng, itens) => L.popup({maxWidth: 380, minWidth: 260, className: 'pop-sitio', autoPanPadding: [30, 30]}).setLatLng(latlng).setContent(conteudoPopup(itens)).openOn(mapa);

function camadasIphan() {
  return [
    {lay: wmsPt, nome: 'IPHAN – Sítios Arqueológicos (SICG)', typeName: CFG.camada, tol: 12},
    {lay: wmsPol, nome: 'IPHAN – Polígonos de Sítios Arqueológicos (SICG)', typeName: CFG.camadaPol, tol: 6},
  ].filter(d => mapa.hasLayer(d.lay));
}
async function getFeatureInfo(def, latlng) {
  const size = mapa.getSize(), b = mapa.getBounds(), p = mapa.latLngToContainerPoint(latlng);
  const sw = L.CRS.EPSG3857.project(b.getSouthWest()), ne = L.CRS.EPSG3857.project(b.getNorthEast());
  const q = new URLSearchParams({service: 'WMS', version: '1.1.1', request: 'GetFeatureInfo', layers: def.typeName, query_layers: def.typeName, styles: '',
    info_format: 'application/json', feature_count: '10', srs: 'EPSG:3857', bbox: [sw.x, sw.y, ne.x, ne.y].join(','),
    width: String(size.x), height: String(size.y), x: String(Math.round(p.x)), y: String(Math.round(p.y)), buffer: String(def.tol)});
  const fc = await obterJSON(CFG.wms + '?' + q);
  return fc.features || [];
}
function caixaClique(latlng, tol) {
  const c = mapa.latLngToContainerPoint(latlng);
  const a = mapa.containerPointToLatLng([c.x - tol, c.y + tol]), b = mapa.containerPointToLatLng([c.x + tol, c.y - tol]);
  return [a.lng, a.lat, b.lng, b.lat];
}
async function consultarClique(e) {
  if (desenhando) return;
  const defs = camadasIphan();
  if (!defs.length) return;
  const carregando = L.popup({className: 'pop-sitio', closeButton: false}).setLatLng(e.latlng).setContent('<div class="pop-carregando">Consultando o IPHAN…</div>').openOn(mapa);
  const itens = [];
  for (const def of defs) {
    let feats = null, fonte = 'consulta direta no GeoServer do IPHAN';
    try { feats = await getFeatureInfo(def, e.latlng); } catch (err) { /* tenta o WFS e a cópia local */ }
    if (!feats) {
      const bb = caixaClique(e.latlng, def.tol);
      try { feats = (await obterJSON(urlWFS(bb, {typeName: def.typeName, maxFeatures: '10'}))).features || []; }
      catch (err) {
        if (def.typeName === CFG.camada) {
          try {
            const r = await buscarSitios(bb); fonte = r.fonte;
            const caixa = turf.bboxPolygon(bb);
            feats = (r.fc.features || []).filter(f => f.geometry && turf.booleanIntersects(f, caixa));
          } catch (e2) { feats = []; }
        } else feats = [];
      }
    }
    feats.slice(0, 10).forEach(f => itens.push({camada: def.nome, props: f.properties, fonte}));
  }
  if (!mapa.hasLayer(carregando)) return; // usuário fechou ou clicou em outro lugar
  if (itens.length) popupSitio(e.latlng, itens);
  else mapa.closePopup(carregando);
}
function marcarConsultavel() {
  mapa.getContainer().classList.toggle('consultavel', !!camadasIphan().length);
}
function geomDoMapa() {
  const fc = camEmp.toGeoJSON();
  definirGeom(fc.features.length ? fc : null, false);
}
const ESTILO_EMP = {color: '#16a34a', weight: 3, fillOpacity: .25};
function definirGeom(fc, redesenhar = true) {
  S.geom = fc; S.sitios = null;
  camRaio.clearLayers(); camSitios.clearLayers();
  $('#sitios').innerHTML = ''; $('#btn-baixar').hidden = true;
  if (redesenhar) {
    camEmp.clearLayers();
    if (fc) L.geoJSON(fc, {style: ESTILO_EMP}).eachLayer(l => camEmp.addLayer(l));
  }
  if (fc && camEmp.getLayers().length) mapa.fitBounds(camEmp.getBounds(), {maxZoom: 16, padding: [20, 20]});
  medir();
  $('#btn-buffer').disabled = !fc;
  atualizar();
}
function medir() {
  const box = $('#medidas');
  if (!S.geom) { box.innerHTML = ''; S.medida = null; return; }
  let a = 0, c = 0, p = 0;
  turf.flattenEach(S.geom, f => {
    const g = f.geometry?.type;
    if (g === 'Polygon') a += turf.area(f);
    else if (g === 'LineString') c += turf.length(f, {units: 'kilometers'}) * 1000;
    else if (g === 'Point') p++;
  });
  S.medida = {area: a, comp: c, pontos: p};
  const partes = [];
  if (a) partes.push(`Área: ${fmt(a)} m² (${fmt(a / 10000, 2)} ha)`);
  if (c) partes.push(`Extensão: ${fmt(c)} m (${fmt(c / 1000, 2)} km)`);
  if (p) partes.push(`${p} ponto${p > 1 ? 's' : ''}`);
  const t = S.tip;
  let usar = '';
  if (t?.unidade && t.linhas.length > 1 && t.linhas.some(l => l.intervalos)) {
    const v = t.unidade.tipo === 'area' && a ? (t.unidade.un === 'ha' ? a / 10000 : a) : t.unidade.tipo === 'comprimento' && c ? (t.unidade.un === 'km' ? c / 1000 : c) : null;
    if (v != null) usar = `<button type="button" id="btn-usar" class="btn sec" data-v="${v}">Usar ${fmt(v, /m2|^m$/.test(t.unidade.un) ? 0 : 2)} ${UN[t.unidade.un]} como porte</button>`;
    else usar = `<span>Para medir o porte desta tipologia envie ${t.unidade.tipo === 'area' ? 'um polígono' : 'uma linha'}.</span>`;
  }
  const aviso = t && /constru|útil|util/i.test(t.parametro) && a ? '<p class="dica">A lei mede esta tipologia por área construída ou útil. A área do polígono é só uma referência: confira com o projeto.</p>' : '';
  box.innerHTML = partes.map(x => `<span>${x}</span>`).join('') + usar + aviso;
}

/* -------- leitura de arquivos geoespaciais */
const DEFS = {
  'EPSG:31983': '+proj=utm +zone=23 +south +ellps=GRS80 +units=m +no_defs',
  'EPSG:31984': '+proj=utm +zone=24 +south +ellps=GRS80 +units=m +no_defs',
  'EPSG:31985': '+proj=utm +zone=25 +south +ellps=GRS80 +units=m +no_defs',
  'EPSG:32724': '+proj=utm +zone=24 +south +datum=WGS84 +units=m +no_defs',
  'EPSG:32725': '+proj=utm +zone=25 +south +datum=WGS84 +units=m +no_defs',
};
const dentroPE = ([x, y]) => x > -42.5 && x < -32 && y > -10.5 && y < -3;
function primeiraCoord(fc) { let c = null; turf.coordEach(fc, k => { if (!c) c = k; }); return c; }
function reprojetarSePreciso(fc) {
  const c = primeiraCoord(fc);
  if (!c || (Math.abs(c[0]) <= 180 && Math.abs(c[1]) <= 90)) return fc;
  const pedido = String(fc.crs?.properties?.name || '').match(/(\d{4,5})\s*$/);
  const cands = [...new Set([pedido ? 'EPSG:' + pedido[1] : null, 'EPSG:31985', 'EPSG:31984', 'EPSG:32725', 'EPSG:32724', 'EPSG:31983'])].filter(k => k && DEFS[k]);
  const def = cands.find(k => dentroPE(proj4(DEFS[k], 'WGS84', [c[0], c[1]])));
  if (!def) throw new Error('Não reconheci o sistema de coordenadas do arquivo. Use SIRGAS 2000 geográfico (EPSG:4674) ou UTM 24S/25S.');
  turf.coordEach(fc, k => { const r = proj4(DEFS[def], 'WGS84', [k[0], k[1]]); k[0] = r[0]; k[1] = r[1]; });
  delete fc.crs;
  return fc;
}
const paraFC = x => Array.isArray(x) ? turf.featureCollection(x.flatMap(f => f.features)) : x.type === 'FeatureCollection' ? x : x.type === 'Feature' ? turf.featureCollection([x]) : turf.featureCollection([turf.feature(x)]);
const lerTexto = f => f.text();
const lerBuf = f => f.arrayBuffer();
async function lerArquivos(lista) {
  const fs = [...lista];
  const ext = f => f.name.toLowerCase().split('.').pop();
  const por = e => fs.find(f => ext(f) === e);
  let fc;
  if (por('zip')) fc = paraFC(await shp(await lerBuf(por('zip'))));
  else if (por('shp')) {
    const prj = por('prj') ? await lerTexto(por('prj')) : undefined;
    const geoms = shp.parseShp(await lerBuf(por('shp')), prj);
    const atr = por('dbf') ? shp.parseDbf(await lerBuf(por('dbf')), por('cpg') ? await lerTexto(por('cpg')) : undefined) : geoms.map(() => ({}));
    fc = shp.combine([geoms, atr]);
  } else if (por('kmz')) {
    const z = await JSZip.loadAsync(await lerBuf(por('kmz')));
    const k = Object.keys(z.files).find(n => n.toLowerCase().endsWith('.kml'));
    if (!k) throw new Error('O KMZ não tem arquivo KML dentro.');
    fc = toGeoJSON.kml(new DOMParser().parseFromString(await z.file(k).async('text'), 'text/xml'));
  } else if (por('kml')) fc = toGeoJSON.kml(new DOMParser().parseFromString(await lerTexto(por('kml')), 'text/xml'));
  else if (por('gpx')) fc = toGeoJSON.gpx(new DOMParser().parseFromString(await lerTexto(por('gpx')), 'text/xml'));
  else if (por('geojson') || por('json')) fc = paraFC(JSON.parse(await lerTexto(por('geojson') || por('json'))));
  else throw new Error('Formato não reconhecido. Envie GeoJSON, KML, KMZ, GPX ou shapefile.');
  fc = reprojetarSePreciso(paraFC(fc));
  fc.features = fc.features.filter(f => f.geometry);
  if (!fc.features.length) throw new Error('O arquivo não tem geometrias.');
  return fc;
}

/* -------- consulta de sítios */
function comTempo(p, ms) { return Promise.race([p, new Promise((_, r) => setTimeout(() => r(new Error('tempo esgotado')), ms))]); }
function urlWFS(bb, extra = {}) {
  const q = new URLSearchParams({service: 'WFS', version: '1.0.0', request: 'GetFeature', typeName: CFG.camada, srsName: 'EPSG:4326', maxFeatures: '2000', bbox: bb.join(',') + ',EPSG:4326', outputFormat: 'application/json', ...extra});
  return CFG.wfs + '?' + q;
}
async function obterJSON(url) {
  const tentativas = [];
  if (CFG.proxy) tentativas.push(CFG.proxy + encodeURIComponent(url));
  tentativas.push(url); // direto: funciona se o GeoServer passar a enviar CORS
  for (const u of tentativas) {
    try {
      const r = await comTempo(fetch(u), CFG.tempoLimite);
      if (r.ok) return await r.json();
    } catch (e) { console.info('Consulta sem resposta:', e.message); }
  }
  throw new Error('consulta direta indisponível');
}
function wfsJSONP(bb) {
  return comTempo(new Promise((ok, erro) => {
    const nome = 'cbSitios' + Date.now();
    const s = document.createElement('script');
    window[nome] = d => { ok(d); delete window[nome]; s.remove(); };
    s.onerror = () => { erro(new Error('JSONP indisponível')); delete window[nome]; s.remove(); };
    s.src = urlWFS(bb, {outputFormat: 'text/javascript', format_options: 'callback:' + nome});
    document.body.appendChild(s);
  }), CFG.tempoLimite);
}
let copia = null;
async function copiaLocal() {
  if (copia) return copia;
  const r = await fetch(CFG.copiaLocal, {cache: 'no-cache'});
  if (!r.ok) throw new Error('sem cópia local');
  copia = await r.json();
  if (!copia.features?.length) throw new Error('cópia local vazia');
  return copia;
}
async function buscarSitios(bb) {
  try { return {fc: await obterJSON(urlWFS(bb)), fonte: 'consulta direta no GeoServer do IPHAN', vivo: true}; } catch (e) { /* segue */ }
  if (CFG.jsonp) { try { return {fc: await wfsJSONP(bb), fonte: 'consulta direta no GeoServer do IPHAN', vivo: true}; } catch (e) { /* segue */ } }
  const c = await copiaLocal();
  return {fc: c, fonte: `cópia local da camada SICG:sitios${c.gerado ? ' de ' + c.gerado : ''}`};
}
function nomeSitio(p) {
  const ks = Object.keys(p || {});
  const pref = ['nome', 'nome_sitio', 'no_sitio', 'nm_sitio', 'ds_nome', 'denominacao', 'identificacao_bem', 'nome_bem', 'titulo'];
  const k = pref.find(x => ks.some(y => y.toLowerCase() === x)) || ks.find(y => /nome|denomina|identifica/i.test(y));
  const real = k ? ks.find(y => y.toLowerCase() === k.toLowerCase()) || k : null;
  return real && p[real] ? String(p[real]) : 'Sítio sem nome informado';
}
function codSitio(p) {
  const ks = Object.keys(p || {});
  const k = ['co_iphan', 'cnsa'].find(x => ks.includes(x)) || ks.find(y => /cnsa|^co_|codigo/i.test(y));
  return k && p[k] ? String(p[k]) : '';
}
const ROTULOS = {identificacao_bem: 'Nome', co_iphan: 'Código IPHAN', ds_classificacao: 'Classificação', ds_tipo_bem: 'Tipo', ds_natureza: 'Natureza', dt_cadastro: 'Data de cadastro', sintese_bem: 'Síntese'};
function atributos(p) {
  const linhas = Object.entries(ROTULOS).filter(([k]) => p && p[k] != null && p[k] !== '')
    .map(([k, r]) => { let v = String(p[k]); if (v.length > 300) v = v.slice(0, 297) + '…'; return `<tr><td>${r}</td><td>${esc(v)}</td></tr>`; });
  if (linhas.length) return linhas.join('');
  return Object.entries(p || {}).filter(([, v]) => v != null && v !== '').map(([k, v]) => `<tr><td>${esc(k)}</td><td>${esc(v)}</td></tr>`).join('');
}
function distEmp(site) {
  const pt = site.geometry.type === 'Point' ? site : turf.centroid(site);
  let d = Infinity;
  turf.flattenEach(S.geom, f => {
    if (turf.booleanIntersects(site, f)) { d = 0; return; }
    const g = f.geometry.type;
    if (g === 'Point') d = Math.min(d, turf.distance(pt, f));
    else if (g === 'LineString') d = Math.min(d, turf.pointToLineDistance(pt, f));
    else if (g === 'Polygon') turf.flattenEach(turf.polygonToLine(f), ln => { d = Math.min(d, turf.pointToLineDistance(pt, ln)); });
  });
  return d;
}
function raio() {
  const bufs = [];
  turf.flattenEach(S.geom, f => bufs.push(turf.buffer(f, CFG.raioKm, {units: 'kilometers', steps: 32})));
  if (bufs.length === 1) return bufs[0];
  try { return turf.union(turf.featureCollection(bufs)); } catch (e) { return turf.featureCollection(bufs); }
}
async function verificarSitios() {
  if (!S.geom) return;
  const btn = $('#btn-buffer'), out = $('#sitios');
  btn.disabled = true; btn.textContent = 'Consultando…';
  out.innerHTML = '<p class="dica">Consultando a camada de sítios arqueológicos do IPHAN…</p>';
  camRaio.clearLayers(); camSitios.clearLayers();
  const buf = raio();
  L.geoJSON(buf, {interactive: false, style: {color: '#c2410c', weight: 2, dashArray: '6 6', fillOpacity: .06}}).eachLayer(l => camRaio.addLayer(l));
  const bb = turf.bbox(buf);
  try {
    const {fc, fonte} = await buscarSitios(bb);
    const partes = buf.type === 'FeatureCollection' ? buf.features : [buf];
    const achados = (fc.features || []).filter(f => f.geometry && partes.some(b => turf.booleanIntersects(f, b)))
      .map(f => ({f, nome: nomeSitio(f.properties), cod: codSitio(f.properties), d: distEmp(f)}))
      .sort((a, b) => a.d - b.d);
    S.sitios = achados; S.fonte = fonte; S.dataConsulta = hoje();
    achados.forEach(a => {
      const pt = a.f.geometry.type === 'Point' ? a.f.geometry.coordinates : turf.centroid(a.f).geometry.coordinates;
      L.circleMarker([pt[1], pt[0]], {radius: 8, color: '#7c2d12', weight: 2, fillColor: '#ea580c', fillOpacity: .9, bubblingMouseEvents: false})
        .bindTooltip(a.nome, {permanent: achados.length <= 8, direction: 'top', className: 'rotulo-sitio'})
        .on('click', ev => popupSitio(ev.latlng, [{camada: 'IPHAN – Sítio no raio de 2 km', props: a.f.properties, fonte: S.fonte, extra: [['Distância ao empreendimento', a.d === 0 ? 'dentro da área' : fmt(a.d * 1000) + ' m']]}]))
        .addTo(camSitios);
    });
    mapa.fitBounds(camRaio.getBounds(), {padding: [20, 20]});
    $('#btn-baixar').hidden = false;
  } catch (e) {
    S.sitios = undefined; S.fonte = null;
    out.innerHTML = `<p class="alerta"><b>Não foi possível consultar os sítios arqueológicos agora.</b> O serviço do IPHAN não respondeu e não há cópia local disponível. Ative a camada “Sítios arqueológicos – pontos (IPHAN)” no mapa para conferir visualmente, ou consulte o <a href="https://geoserver.iphan.gov.br/geoserver/web/" rel="noopener">GeoServer do IPHAN</a>.</p>`;
  }
  btn.disabled = false; btn.textContent = 'Verificar sítios no raio de 2 km';
  atualizar();
}

/* ======================================================== passo 4 e 5 */
function precisaVerificar() {
  if (!S.tip || S.li == null) return false;
  const l = S.tip.linhas[S.li];
  return l.situacao === 'dispensada';
}
function alvoEnvio() {
  const l = S.tip.linhas[S.li], n = itemAtual();
  return l.relacao !== 'Sem correspondência' && n ? `item ${n} do Anexo II da IN (nível ${IN[n].nivel})` : 'categoria “Outros”';
}
function renderP4() {
  const dispensa = !!(S.tip && S.li != null && precisaVerificar());
  const mostra = dispensa || S.medirPorte;
  $('#p4').hidden = !mostra;
  if (!mostra) return;
  const t = S.tip;
  $('#p4-titulo').textContent = dispensa ? 'Verificação de sítios arqueológicos (raio de 2 km)' : 'Medir o porte no mapa';
  let h = '';
  if (dispensa) {
    h = `<p>Antes de confirmar a dispensa, verifique se a obra altera o solo e se há sítio arqueológico cadastrado a até 2 km.</p>
      <p><b>A obra vai escavar, aterrar, terraplenar, fazer fundações, abrir vias ou retirar vegetação com raiz (destoca)?</b></p>
      <div class="opcoes">
        <label class="opcao"><input type="radio" name="solo" value="sim" ${S.solo === 'sim' ? 'checked' : ''}><span>Sim, a obra mexe no solo<small>Localize o empreendimento no mapa para verificar o raio de 2 km.</small></span></label>
        <label class="opcao"><input type="radio" name="solo" value="nao" ${S.solo === 'nao' ? 'checked' : ''}><span>Não, a atividade não altera o solo<small>Por exemplo: transporte de cargas ou resíduos, operação em estrutura existente, manejo de fauna.</small></span></label>
      </div>${t.semSolo ? '<p class="dica">Esta tipologia, em regra, não altera o solo. Mude a resposta se o seu caso incluir obras.</p>' : ''}`;
  } else {
    h = '<p class="dica">Envie o arquivo da área, informe coordenadas ou desenhe no mapa. A área ou a extensão medida pode ser usada como porte no passo 2.</p>';
  }
  $('#p4-intro').innerHTML = h;
  const geo = S.medirPorte || (dispensa && S.solo === 'sim');
  $('#p4-geo').hidden = !geo;
  if (geo && abaAtual === 'consultar') montarMapa('#p4-geo');
  $('#btn-buffer').hidden = abaAtual === 'consultar' && !(dispensa && S.solo === 'sim');
}
function renderSitios() {
  const out = $('#sitios');
  if (S.sitios === null || S.sitios === undefined) return;
  const lista = S.sitios;
  const fonte = `<p class="dica">Fonte: ${esc(S.fonte)}, consulta em ${esc(S.dataConsulta)}. Raio de ${CFG.raioKm} km a partir do limite da área do empreendimento.</p>`;
  if (!lista.length) {
    out.innerHTML = `<p class="ok"><b>Nenhum sítio arqueológico cadastrado no raio de 2 km.</b></p>${fonte}`;
  } else {
    out.innerHTML = `<p class="alerta"><b>${lista.length === 1 ? 'Há 1 sítio arqueológico' : 'Há ' + lista.length + ' sítios arqueológicos'} no raio de 2 km.</b></p>
      <ol class="lista-sitios">${lista.map(a => `<li><b>${esc(a.nome)}</b>${a.cod ? ' (' + esc(a.cod) + ')' : ''} – ${a.d === 0 ? 'dentro da área do empreendimento' : fmt(a.d * 1000) + ' m do empreendimento'}</li>`).join('')}</ol>${fonte}`;
  }
}
function conclusao() {
  const t = S.tip, l = t.linhas[S.li];
  const {h} = veredito();
  const disp = precisaVerificar();
  let final = h, detalhe = '', cls = l.situacao;
  if (disp) {
    if (S.solo === 'nao') {
      detalhe = 'A atividade não altera as condições vigentes do solo; a verificação de sítios não se aplica. O envio ao SAIP está dispensado.';
    } else if (S.solo === 'sim') {
      if (S.sitios === null || S.sitios === undefined) {
        final = 'Falta verificar os sítios arqueológicos';
        detalhe = 'Localize o empreendimento no passo 4 e verifique o raio de 2 km para concluir.';
        cls = 'outros';
      } else if (S.sitios.length) {
        final = 'Deve ser enviado ao SAIP';
        detalhe = `A obra altera o solo e há sítio arqueológico a até 2 km (${S.sitios.map(a => a.nome).join('; ')}). Cadastre no SAIP no ${alvoEnvio()}, informando o(s) sítio(s) interceptado(s).`;
        cls = l.relacao !== 'Sem correspondência' && itemAtual() ? 'enviar' : 'outros';
      } else {
        detalhe = 'A obra altera o solo, mas não há sítio arqueológico cadastrado a até 2 km. O envio ao SAIP está dispensado.';
      }
    } else {
      final = 'Responda se a obra altera o solo';
      detalhe = 'A resposta define se é preciso verificar os sítios arqueológicos no raio de 2 km.';
      cls = 'outros';
    }
  } else if (S.sitios && S.sitios.length) {
    detalhe = `Informe na FCA o(s) sítio(s) arqueológico(s) a até 2 km: ${S.sitios.map(a => a.nome).join('; ')}. Com sítio na área diretamente afetada ou na área de influência direta, o IPHAN pode alterar o nível (nota do Anexo I).`;
  }
  return {final, detalhe, cls};
}
function renderConclusao() {
  const {final, detalhe, cls} = conclusao();
  const lembrete = '<p class="dica">Em caso de achado arqueológico durante a obra, paralise a atividade no local e comunique o IPHAN (Lei nº 3.924/1961, art. 18).</p>';
  $('#conclusao').innerHTML = `<div class="veredito ${cls}"><h3>${esc(final)}</h3>${detalhe ? `<p>${esc(detalhe)}</p>` : ''}</div>${lembrete}`;
}
function textoResumo() {
  const t = S.tip, l = t.linhas[S.li], n = itemAtual();
  const {final, detalhe} = conclusao();
  const linhas = [
    'LicPatr – consulta de enquadramento em Pernambuco (Lei 14.249/2010 × IN IPHAN 06/2025)',
    `Data: ${hoje()} · Lista de enquadramento: versão ${D.versao}`,
    t.direto ? `Tipologia: sem tipologia na Lei 14.249/2010 – enquadramento direto pelo item ${t.codigo} da IN` : `Tipologia: ${rotTip(t)} – ${t.descricao}`,
    `Faixa de porte: ${t.direto ? 'não se aplica' : faixaTxt(l)}${S.valor != null ? ` (valor informado: ${fmt(S.valor, 2)} ${t.unidade ? UN[t.unidade.un] : ''})` : ''}`,
    `Situação na lista: ${SIT[l.situacao].tag}`,
    `Item da IN: ${n ? n + ' – ' + itemTxt(n) + ' (nível ' + IN[n].nivel + ')' : (l.situacao === 'outros' ? '“Outros”' : 'sem item correspondente')}`,
  ];
  if (S.medida && (S.medida.area || S.medida.comp)) linhas.push(`Medida da área enviada: ${S.medida.area ? fmt(S.medida.area) + ' m²' : ''}${S.medida.comp ? ' ' + fmt(S.medida.comp) + ' m de extensão' : ''}`);
  if (precisaVerificar()) linhas.push(`Altera o solo: ${S.solo === 'sim' ? 'sim' : S.solo === 'nao' ? 'não' : 'não informado'}`);
  if (S.sitios) linhas.push(S.sitios.length ? `Sítios a até 2 km: ${S.sitios.map(a => `${a.nome}${a.cod ? ' (' + a.cod + ')' : ''} a ${fmt(a.d * 1000)} m`).join('; ')} – fonte: ${S.fonte}` : `Sítios a até 2 km: nenhum – fonte: ${S.fonte}`);
  linhas.push(`Conclusão: ${final}. ${detalhe}`);
  linhas.push('Ferramenta de apoio; não substitui a manifestação do IPHAN.');
  return linhas.join('\n');
}

function pendencias() {
  if (!S.tip) return ['escolher a tipologia'];
  if (S.li == null) return ['informar o porte ou escolher a faixa de porte'];
  const f = [], l = S.tip.linhas[S.li];
  if (l.in && l.outros.length && S.item == null) f.push('escolher o tipo de obra entre as opções da IN (passo 2)');
  if (precisaVerificar()) {
    if (!S.solo) f.push('responder se a obra altera o solo (passo 4)');
    else if (S.solo === 'sim') {
      if (!S.geom) f.push('localizar o empreendimento no mapa (passo 4)');
      else if (!S.sitios) f.push('verificar os sítios no raio de 2 km (passo 4)');
    }
  }
  return f;
}
function renderFalta() {
  const f = pendencias();
  $('#btn-imprimir').disabled = f.length > 0;
  $('#falta').innerHTML = f.length ? `<p class="falta">Para imprimir, falta: ${f.map(esc).join('; ')}.</p>` : '';
}
function atualizar() {
  const ok = S.tip && S.li != null;
  $('#p3').hidden = !ok; $('#p5').hidden = !ok;
  renderP4();
  $('#p5 .n').textContent = $('#p4').hidden ? '4' : '5';
  renderSitios();
  if (ok) { renderResultado(); renderConclusao(); }
  medir();
  renderFalta();
}

/* ======================================================== lista */
function renderLista() {
  const q = norm($('#f-txt').value.trim()), an = $('#f-anexo').value, si = $('#f-sit').value;
  const linhas = [];
  for (const t of TIPS) t.linhas.forEach((l, i) => {
    if (an && t.anexo !== an) return;
    if (si && l.situacao !== si) return;
    if (q) {
      const alvo = norm(`${rotTip(t)} ${t.codigo} ${t.descricao} ${t.sinonimos} ${l.in || ''} ${l.in ? itemTxt(l.in) : ''}`);
      if (!q.split(/\s+/).every(w => alvo.includes(w))) return;
    }
    linhas.push([t, l, i]);
  });
  $('#f-total').textContent = `${linhas.length} linha${linhas.length === 1 ? '' : 's'} de ${new Set(linhas.map(([t]) => t.id)).size} tipologia(s). Clique numa linha para abrir a consulta.`;
  const cab = ['Código', 'Tipologia', 'Faixa de porte', 'Item da IN', 'Nível', 'Situação'];
  $('#tabela tbody').innerHTML = linhas.map(([t, l, i]) => {
    const cel = [esc(rotTip(t)), esc(t.descricao), t.direto ? 'Não se aplica' : esc(faixaTxt(l)), l.in ? `<span title="${esc(itemTxt(l.in))}">${l.in} – ${esc(itemCurto(l.in))}</span>` : '—', l.in ? esc(IN[l.in].nivel) : '—', `<span class="tag ${l.situacao}">${SIT[l.situacao].tag}</span>`];
    return `<tr data-id="${esc(t.id)}" data-i="${i}" tabindex="0">${cel.map((c, k) => `<td data-l="${cab[k]}">${c}</td>`).join('')}</tr>`;
  }).join('');
}

/* ======================================================== navegação */
let abaAtual = 'consultar';
function montarMapa(sel) {
  const alvo = $(sel), b = $('#geo-bloco');
  if (b.parentElement !== alvo) alvo.appendChild(b);
  iniciarMapa();
}
function aba(nome) {
  abaAtual = nome;
  for (const v of ['consultar', 'mapa', 'lista', 'sobre']) $('#v-' + v).hidden = v !== nome;
  document.querySelectorAll('.abas a').forEach(a => a.classList.toggle('on', a.dataset.aba === nome));
  if (nome === 'lista') renderLista();
  if (nome === 'mapa') { montarMapa('#mapa-slot'); $('#btn-buffer').hidden = false; }
  if (nome === 'consultar') { $('#p4-geo').appendChild($('#geo-bloco')); atualizar(); if (mapa) setTimeout(() => mapa.invalidateSize(), 60); }
}
function rota() {
  const h = location.hash.slice(1);
  if (h.startsWith('t-')) { aba('consultar'); if (PORID[h.slice(2)] && S.tip?.id !== h.slice(2)) escolher(h.slice(2)); return; }
  aba(['mapa', 'lista', 'sobre'].includes(h) ? h : 'consultar');
}
function nova() {
  Object.assign(S, {tip: null, li: null, item: null, valor: null, sitios: null, solo: null, medirPorte: false});
  $('#busca').value = ''; $('#descr').value = ''; $('#inferencia').innerHTML = ''; $('#sugestoes').innerHTML = '';
  ['#p2', '#p3', '#p4', '#p5'].forEach(s => $(s).hidden = true);
  if (mapa) definirGeom(null);
  history.replaceState(null, '', '#consultar');
  window.scrollTo({top: 0, behavior: 'smooth'});
  $('#busca').focus();
}

/* ======================================================== eventos */
$('#tab-niveis').innerHTML = Object.entries(NIVEIS).map(([k, v]) => `<tr><td><b>${k}</b></td><td>${esc(v.obra)}</td><td>${esc(v.pede)}</td></tr>`).join('');
$('#v-versao').textContent = D.versao;

document.querySelectorAll('.seg button').forEach(b => b.addEventListener('click', () => {
  document.querySelectorAll('.seg button').forEach(x => x.classList.toggle('on', x === b));
  $('#modo-codigo').hidden = b.dataset.modo !== 'codigo';
  $('#modo-descricao').hidden = b.dataset.modo !== 'descricao';
  (b.dataset.modo === 'codigo' ? $('#busca') : $('#descr')).focus();
}));
$('#busca').addEventListener('input', mostrarSugestoes);
$('#busca').addEventListener('keydown', e => { if (e.key === 'Enter') { const b = $('#sugestoes button'); if (b) b.click(); } });
$('#sugestoes').addEventListener('click', e => { const b = e.target.closest('button[data-id]'); if (b) escolher(b.dataset.id); });
$('#btn-inferir').addEventListener('click', inferir);
$('#descr').addEventListener('keydown', e => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) inferir(); });
$('#inferencia').addEventListener('click', e => {
  const b = e.target.closest('button[data-id]');
  if (!b) return;
  const m = $('#inferencia').dataset.medida;
  escolher(b.dataset.id, {medida: m ? JSON.parse(m) : null});
});
$('#p2').addEventListener('click', e => {
  if (e.target.id === 'btn-trocar') { nova(); return; }
  if (e.target.id === 'btn-medir') { S.medirPorte = true; atualizar(); $('#p4').scrollIntoView({behavior: 'smooth'}); }
});
$('#p2').addEventListener('input', e => {
  if (e.target.id === 'valor') {
    const raw = e.target.value.trim();
    const v = /^\d{1,3}(\.\d{3})+(,\d+)?$/.test(raw) ? Number(raw.replace(/\./g, '').replace(',', '.')) : Number(raw.replace(',', '.'));
    if (raw && !Number.isNaN(v)) definirValor(v);
  }
});
$('#p2').addEventListener('change', e => {
  if (e.target.name === 'linha') { S.li = Number(e.target.value); S.item = null; renderItens(); atualizar(); }
  if (e.target.name === 'item') { S.item = Number(e.target.value); atualizar(); }
});
$('#p4').addEventListener('change', e => {
  if (e.target.name === 'solo') { S.solo = e.target.value; atualizar(); }
});
$('#geo-bloco').addEventListener('change', async e => {
  if (e.target.id === 'arquivo' && e.target.files.length) {
    try { definirGeom(await lerArquivos(e.target.files)); }
    catch (err) { $('#medidas').innerHTML = `<p class="alerta">${esc(err.message)}</p>`; }
    e.target.value = '';
  }
});
$('#geo-bloco').addEventListener('click', e => {
  if (e.target.id === 'btn-usar') {
    definirValor(Number(e.target.dataset.v));
    if (abaAtual !== 'consultar') location.hash = '#t-' + S.tip.id;
    setTimeout(() => $('#p2').scrollIntoView({behavior: 'smooth'}), 80);
  }
});
const ponto = (lon, lat) => {
  if (!dentroPE([lon, lat])) { $('#medidas').innerHTML = '<p class="alerta">As coordenadas não caem em Pernambuco. Confira os valores (latitude e longitude são negativas).</p>'; return; }
  definirGeom(turf.featureCollection([turf.point([lon, lat])]));
};
$('#btn-ponto').addEventListener('click', () => ponto(Number($('#lon').value.replace(',', '.')), Number($('#lat').value.replace(',', '.'))));
$('#btn-utm').addEventListener('click', () => {
  const def = DEFS[$('#fuso').value === '24' ? 'EPSG:31984' : 'EPSG:31985'];
  const [lon, lat] = proj4(def, 'WGS84', [Number($('#utm-e').value.replace(',', '.')), Number($('#utm-n').value.replace(',', '.'))]);
  ponto(lon, lat);
});
$('#btn-buffer').addEventListener('click', verificarSitios);
$('#btn-limpar').addEventListener('click', () => definirGeom(null));
$('#btn-baixar').addEventListener('click', () => {
  const fc = turf.featureCollection([
    ...S.geom.features.map(f => ({...f, properties: {...f.properties, camada: 'empreendimento'}})),
    ...camRaio.toGeoJSON().features.map(f => ({...f, properties: {camada: 'raio_2km'}})),
    ...(S.sitios || []).map(a => ({...a.f, properties: {...a.f.properties, camada: 'sitio_interceptado', distancia_m: Math.round(a.d * 1000)}})),
  ]);
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([JSON.stringify(fc)], {type: 'application/geo+json'}));
  a.download = `verificacao_sitios_${S.tip.id}.geojson`;
  document.body.appendChild(a); a.click(); a.remove();
});
$('#btn-copiar').addEventListener('click', async e => {
  const txt = textoResumo();
  try { await navigator.clipboard.writeText(txt); }
  catch { const ta = document.createElement('textarea'); ta.value = txt; document.body.appendChild(ta); ta.select(); document.execCommand('copy'); ta.remove(); }
  e.target.textContent = 'Resumo copiado'; setTimeout(() => e.target.textContent = 'Copiar resumo', 2000);
});
$('#btn-imprimir').addEventListener('click', () => { if (!pendencias().length) window.print(); });
$('#btn-tema').addEventListener('click', () => {
  const t = RAIZ.dataset.theme === 'dark' ? 'light' : 'dark';
  aplicarTema(t);
  try { localStorage.setItem('tema', t); } catch (e) { /* sem armazenamento */ }
});
aplicarTema(RAIZ.dataset.theme);
$('#btn-nova').addEventListener('click', nova);
['#f-txt', '#f-anexo', '#f-sit'].forEach(s => $(s).addEventListener('input', renderLista));
const abrirLinha = tr => { location.hash = '#t-' + tr.dataset.id; setTimeout(() => { S.li = Number(tr.dataset.i); renderPorte(); atualizar(); }, 0); };
$('#tabela').addEventListener('click', e => { const tr = e.target.closest('tr[data-id]'); if (tr) abrirLinha(tr); });
$('#tabela').addEventListener('keydown', e => { const tr = e.target.closest('tr[data-id]'); if (tr && e.key === 'Enter') abrirLinha(tr); });
window.addEventListener('hashchange', rota);
rota();

/* exposto para testes */
window.ENQ = {mapa: () => mapa, consultarClique: e => consultarClique(e), S, procurar, porCodigo, medidaNoTexto, linhaDoValor, escolher, definirGeom, conclusao, textoResumo, lerArquivos};
}
