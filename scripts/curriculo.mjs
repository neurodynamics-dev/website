#!/usr/bin/env node
/* Gera o currículo de um membro em cv/dados/<slug>.json, a partir do Lattes
   (API pública da busca textual do CNPq) e do ORCID (API pública v3.0).

   node scripts/curriculo.mjs                 todos de cv/dados/pessoas.json
   node scripts/curriculo.mjs henrique-martins  só esse

   Sem dependência: Node 18+ (fetch). Grava também pessoas/<slug>.jpg (a foto
   do Lattes), cv/dados/indice.json (o que cv/ lista) e cv/<slug>/index.html,
   a página com endereço próprio: neurodynamics.dev/cv/<slug>/ */
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { createHash } from 'node:crypto';

const RAIZ = new URL('../cv/dados/', import.meta.url);
const API = 'https://busca-cv-lattes-api.cnpq.br/busca-textual-api/v1/';
const ORCID = 'https://pub.orcid.org/v3.0/';

/* ---------------- rede ---------------- */
async function pega(url, tipo = 'json', corpo = null, tentativas = 3){
  for (let i = 1; ; i++){
    try{
      const r = await fetch(url, corpo ? { method:'POST', body:JSON.stringify(corpo), headers:{ Accept:'application/json', 'Content-Type':'application/json' } }
                                       : { headers:{ Accept: tipo === 'json' ? 'application/json' : '*/*' } });
      if (r.status === 404) return null;
      if (!r.ok) throw new Error(r.status + ' ' + url);
      return tipo === 'json' ? r.json() : tipo === 'bin' ? Buffer.from(await r.arrayBuffer()) : r.text();
    }catch(e){
      if (i >= tentativas) throw e;
      await new Promise(ok => setTimeout(ok, 800 * i));
    }
  }
}

/* ---------------- XML do Lattes (só atributos) ---------------- */
const ent = s => String(s ?? '').replace(/&#(\d+);/g, (_, n) => String.fromCharCode(+n))
  .replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
function attrs(tag){
  const o = {};
  for (const m of tag.matchAll(/([A-Z0-9_-]+)="([^"]*)"/g)) o[m[1]] = ent(m[2]).trim();
  return o;
}
const tags = (xml, nome) => [...(xml || '').matchAll(new RegExp(`<${nome}\\s[^>]*?/?>`, 'g'))].map(m => attrs(m[0]));
const blocos = (xml, nome) => [...(xml || '').matchAll(new RegExp(`<${nome}\\s[^>]*?>[\\s\\S]*?</${nome}>`, 'g'))]
  .map(m => ({ a: attrs(m[0].match(new RegExp(`<${nome}\\s[^>]*?>`))[0]), xml: m[0] }));

/* ---------------- limpeza ---------------- */
const limpa = s => ent(s).replace(/[\u0000-\u001f\u007f-\u009f\ufffd]/g, ' ').replace(/\s+/g, ' ').replace(/\s+([,.;:])/g, '$1').trim();
/* "(20262030)" do Lattes: o traço se perdeu na colagem */
const periodos = s => s.replace(/\b((?:19|20)\d\d)((?:19|20)\d\d)\b/g, '$1–$2');
/* frases coladas no Lattes ("laboratórios.Minha carreira") ganham parágrafo */
const paragrafos = s => periodos(limpa(s)).replace(/\s*\(Texto informado pelo autor\)|\s*\(Text provided by the author\)/i, '')
  .replace(/([A-Za-zà-ú0-9)]{2})\.([A-ZÀ-Ú][a-zà-ú])/g, '$1.\n\n$2');
/* bioPrimeiro (pessoas.json): o parágrafo da biografia que casa com essa
   expressão vai para o começo (uma expressão vale para os dois idiomas) */
function primeiro(texto, padrao){
  const ps = texto.split('\n\n'), i = padrao ? ps.findIndex(p => new RegExp(padrao).test(p)) : -1;
  return i > 0 ? [ps[i], ...ps.filter((_, j) => j !== i)].join('\n\n') : texto;
}
/* TÍTULO EM CAIXA ALTA → caixa de frase, preservando siglas curtas */
function caixa(s){
  s = limpa(s);
  const letras = s.replace(/[^A-Za-zÀ-ú]/g, '');
  if (!letras || letras.replace(/[^A-ZÀ-Ý]/g, '').length / letras.length < .8) return s;
  return s.toLowerCase().replace(/(^|[.:?!]\s+)(\p{L})/gu, (_, a, b) => a + b.toUpperCase())
    .replace(/\b(fes|bci|eeg|emg|uti|icu|ufmg|cnpq|sus|lamp|iot|ia|ai|tede|covid-19|sars-cov-2|dsp|cybathlon)\b/gi, x => x.toUpperCase());
}
/* nome de periódico em caixa alta → Título Próprio ("SENSORS" → "Sensors") */
function titulo(s){
  s = limpa(s);
  if (!s || s !== s.toUpperCase()) return s;
  return s.toLowerCase().split(/(\s+|[-(])/).map((w, i) =>
    i && /^(of|on|and|the|in|for|de|da|do|das|dos|e|em|la|le|et|des)$/.test(w) ? w : w.charAt(0).toUpperCase() + w.slice(1)).join('')
    .replace(/\b(Ieee|Ufmg|Usp)\b/g, x => x.toUpperCase());
}
const ano = x => (x && /^\d{4}$/.test(String(x)) ? +x : null);
function doiDe(...xs){
  for (const x of xs){
    const m = String(x || '').match(/10\.\d{4,9}\/[^\s"<>]+/);
    if (m) return m[0].replace(/[.,;]$/, '');
  }
  return null;
}
const chave = s => limpa(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '');
/* nomes em citação: "MARTINS, HENRIQUE RESENDE" → "Martins, H. R." */
function autor(n){
  n = limpa(n).replace(/,+/g, ',');
  if (!n) return '';
  const [sob, ...resto] = n.split(',');
  const nome = resto.join(' ').trim();
  const cap = w => w.split(/([\s-])/).map(p => /^(de|da|do|dos|das|e|van|von|der)$/i.test(p) ? p.toLowerCase()
    : p.charAt(0).toUpperCase() + p.slice(1).toLowerCase()).join('');
  const ini = nome.split(/[\s.]+/).filter(Boolean).map(p => /^(de|da|do|dos|das|e)$/i.test(p) ? '' : p.charAt(0).toUpperCase() + '.').filter(Boolean).join(' ');
  return ini ? `${cap(sob.trim())}, ${ini}` : cap(sob.trim());
}

/* ---------------- Lattes ---------------- */
async function lattes(id){
  const cv = `busca-curriculo/cv/${id}/`;
  const L = {};
  const pedidos = {
    estrutura: [cv + 'estrutura'], citacoes: [cv + 'citacoes'], indicadores: [`indicadores/preview?idLattes=${id}`],
    formacao: [cv + 'secao.xml?secao=formacao', 'txt'], atuacoes: [cv + 'secao.xml?secao=atuacoes', 'txt'],
    areas: [cv + 'secao.xml?secao=areas-atuacao', 'txt'], premios: [cv + 'secao.xml?secao=premios-titulos', 'txt'],
    idiomas: [cv + 'secao.xml?secao=idiomas', 'txt'], enderecos: [cv + 'secao.xml?secao=enderecos', 'txt'],
    patentes: [cv + 'patentes?idiomaAplicacao=1'],
    orientacoes: [cv + 'orientacoes?idiomaAplicacao=1'], redes: [cv + 'redes-sociais'],
  };
  for (const [k, [u, t]] of Object.entries(pedidos)) L[k] = await pega(API + u, t || 'json');
  /* a produção vem em duas etapas: a lista de sequências e, por POST, os itens */
  const seqs = (await pega(API + cv + 'producao/sequencias'))?.seqs || [];
  L.producao = seqs.length ? await pega(API + cv + 'producao/por-sequencias?idiomaAplicacao=1', 'json', seqs) : [];
  L.foto = await pega(API + `foto-perfil/${id}`, 'bin').catch(() => null);
  if (!L.estrutura) throw new Error('Lattes não encontrado: ' + id);
  L.doc = JSON.parse(L.estrutura.cvdoc);
  return L;
}

const NIVEIS = {
  GRADUACAO: { pt:'Graduação', en:'Bachelor\'s degree', fr:'Licence / diplôme d\'ingénieur' },
  ESPECIALIZACAO: { pt:'Especialização', en:'Specialization', fr:'Spécialisation' },
  MESTRADO: { pt:'Mestrado', en:'Master\'s degree', fr:'Master' },
  DOUTORADO: { pt:'Doutorado', en:'Ph.D.', fr:'Doctorat' },
  POS_DOUTORADO: { pt:'Pós-doutorado', en:'Postdoctoral fellowship', fr:'Postdoctorat' },
  LIVRE_DOCENCIA: { pt:'Livre-docência', en:'Habilitation', fr:'Habilitation' },
};

function formacao(xml){
  const out = [];
  for (const nivel of Object.keys(NIVEIS))
    for (const f of tags(xml, nivel)) out.push({
      nivel, curso: limpa(f['NOME-CURSO']) || null, inst: limpa(f['NOME-INSTITUICAO']),
      inicio: ano(f['ANO-DE-INICIO']), fim: ano(f['ANO-DE-CONCLUSAO'] || f['ANO-DE-OBTENCAO-DO-TITULO']),
      titulo: limpa(f['TITULO-DA-DISSERTACAO-TESE'] || f['TITULO-DO-TRABALHO-DE-CONCLUSAO-DE-CURSO']).replace(/\.$/, '') || null,
      orientador: limpa(f['NOME-COMPLETO-DO-ORIENTADOR'] || f['NOME-DO-ORIENTADOR']) || null,
      agencia: limpa(f['NOME-AGENCIA']) || null,
    });
  const ordem = Object.keys(NIVEIS);
  out.sort((a, b) => (b.fim || 9999) - (a.fim || 9999) || ordem.indexOf(b.nivel) - ordem.indexOf(a.nivel));
  const comp = [...tags(xml, 'FORMACAO-COMPLEMENTAR-CURSO-DE-CURTA-DURACAO'), ...tags(xml, 'FORMACAO-COMPLEMENTAR-DE-EXTENSAO-UNIVERSITARIA'), ...tags(xml, 'OUTROS')]
    .map(f => ({ nome: limpa(f['NOME-CURSO']), inst: limpa(f['NOME-INSTITUICAO']), inicio: ano(f['ANO-DE-INICIO']),
                 fim: ano(f['ANO-DE-CONCLUSAO']), horas: +f['CARGA-HORARIA'] || null }))
    .filter(f => f.nome).sort((a, b) => (b.fim || 0) - (a.fim || 0));
  return { formacao: out, complementar: comp };
}

function atuacoes(xml){
  const vinculos = [], gestao = [], linhas = [], projetos = [];
  for (const { a, xml: bl } of blocos(xml, 'ATUACAO-PROFISSIONAL')){
    const inst = limpa(a['NOME-INSTITUICAO']);
    for (const v of tags(bl, 'VINCULOS')){
      const cargo = limpa(v['OUTRO-ENQUADRAMENTO-FUNCIONAL-INFORMADO'] || v['OUTRO-VINCULO-INFORMADO'] || v['ENQUADRAMENTO-FUNCIONAL']);
      const revisor = /revisor de peri/i.test(v['OUTRO-VINCULO-INFORMADO'] || '');
      vinculos.push({ inst: revisor ? titulo(inst) : inst, cargo: cargo === 'LIVRE' ? '' : cargo, inicio: ano(v['ANO-INICIO']), fim: ano(v['ANO-FIM']),
                      info: limpa(v['OUTRAS-INFORMACOES']) || null, revisor: revisor || undefined });
    }
    for (const d of tags(bl, 'DIRECAO-E-ADMINISTRACAO'))
      gestao.push({ cargo: limpa(d['CARGO-OU-FUNCAO']), unidade: limpa(d['NOME-UNIDADE'] || d['NOME-ORGAO']) || null, inst,
                    inicio: ano(d['ANO-INICIO']), fim: ano(d['ANO-FIM']) });
    for (const d of tags(bl, 'CONSELHO-COMISSAO-E-CONSULTORIA'))
      gestao.push({ cargo: limpa(d['ESPECIFICACAO']), unidade: limpa(d['NOME-UNIDADE'] || d['NOME-ORGAO']) || null, inst,
                    inicio: ano(d['ANO-INICIO']), fim: ano(d['ANO-FIM']) });
    for (const l of tags(bl, 'LINHA-DE-PESQUISA'))
      linhas.push({ titulo: limpa(l['TITULO-DA-LINHA-DE-PESQUISA']), ativa: l['FLAG-LINHA-DE-PESQUISA-ATIVA'] === 'SIM',
                    objetivo: limpa(l['OBJETIVOS-LINHA-DE-PESQUISA']) || null });
    for (const { a: p, xml: px } of blocos(bl, 'PROJETO-DE-PESQUISA')){
      const eu = tags(px, 'INTEGRANTES-DO-PROJETO').find(i => i['NRO-ID-CNPQ'] === xml.__id);
      const resp = tags(px, 'INTEGRANTES-DO-PROJETO').find(i => i['FLAG-RESPONSAVEL'] === 'SIM');
      projetos.push({
        nome: limpa(p['NOME-DO-PROJETO']), inicio: ano(p['ANO-INICIO']), fim: ano(p['ANO-FIM']),
        situacao: p['SITUACAO'] || null, natureza: p['NATUREZA'] || null, inst,
        descricao: limpa(p['DESCRICAO-DO-PROJETO']).replace(/\s*Situação:.*$/s, '') || null,
        coordenador: resp ? limpa(resp['NOME-COMPLETO']) : null,
        financiadores: [...new Set(tags(px, 'FINANCIADOR-DO-PROJETO').map(f => limpa(f['NOME-INSTITUICAO'])).filter(Boolean))],
      });
    }
  }
  /* o mesmo projeto aparece em mais de uma instituição: fica o primeiro */
  const vistos = new Set();
  const proj = projetos.filter(p => { const k = chave(p.nome); if (vistos.has(k)) return false; vistos.add(k); return true; })
    .sort((a, b) => (b.fim || 9999) - (a.fim || 9999) || (b.inicio || 0) - (a.inicio || 0));
  const lin = []; const vl = new Set();
  for (const l of linhas){ const k = chave(l.titulo); if (!vl.has(k)){ vl.add(k); lin.push(l); } }
  const ordem = (a, b) => (b.fim || 9999) - (a.fim || 9999) || (b.inicio || 0) - (a.inicio || 0);
  /* pareceres avulsos e textos longos ficam no JSON, mas a página não lista */
  for (const g of gestao) if (g.cargo.length > 110 || /^(emiss|parecer)/i.test(g.cargo)) g.menor = true;
  return { vinculos: vinculos.sort(ordem), gestao: gestao.sort(ordem), linhas: lin, projetos: proj };
}

const SUB = {
  'Artigos Completos publicados em periódicos': 'artigos',
  'Trabalhos publicados em anais de congressos': 'anais',
  'Livros e Capítulos': 'livros',
  'Apresentações de Trabalho': 'apresentacoes',
  'Produtos Tecnológicos': 'produtos',
  'Programas de Computador sem Registro': 'software',
  'Entrevistas, Mesas Redondas e comentários na mídia': 'midia',
  'Cursos de Curta Duração Ministrados': 'cursos',
  'Outras Produções Técnicas': 'outras',
};

function producao(lista, id){
  const out = {};
  for (const x of lista || []){
    const grupo = SUB[x.subTipoproducao] || 'outras';
    const doi = doiDe(x.urlProducao, x.complementos?.homepage);
    const url = doi ? null : (/^https?:\/\//.test(x.complementos?.homepage || '') ? x.complementos.homepage : null);
    const autores = (x.coautores || []).map(c => ({ n: autor(c.nomeCitacaoBibliografica), eu: c.nroIdCnpq === id || undefined }));
    let veiculo = titulo(x.tituloPeriodicoPublic || x.nmePeriodico || x.tituloDosAnaisOuProcedings || x.nomeEvento || '')
      .replace(/(?<=\S )(On|And|Of|The|In|For)(?= )/g, w => w.toLowerCase()).replace(/\bIeee\b/g, 'IEEE');
    if (grupo === 'livros') veiculo = limpa((x.capitulosLivro?.[0]?.referenciaCapituloFormatada || '').replace(/,,/g, ', ').replace(/[,.]\s*$/, ''));
    const it = {
      titulo: caixa(x.tituloProducao).replace(/\.$/, ''), ano: ano(x.anoProducao), tipo: limpa(x.producaoNomeTipo) || null,
      autores: autores.length ? autores : undefined, veiculo: veiculo || undefined,
      volume: x.numeroVolume || undefined,
      paginas: x.numeroPaginaInicial ? [x.numeroPaginaInicial, x.numeroPaginaFinal].filter(Boolean).join('–') : undefined,
      doi: doi || undefined, url: url || undefined, idioma: x.complementos?.idioma || undefined,
      destaque: x.staRelevancia === 'SIM' || undefined,
    };
    (out[grupo] ||= []).push(it);
  }
  for (const k in out) out[k].sort((a, b) => (b.ano || 0) - (a.ano || 0) || a.titulo.localeCompare(b.titulo));
  return out;
}

function patentes(lista){
  return (lista || []).map(p => ({
    titulo: caixa(p.tituloProducao), tipo: p.tpoProducao, ano: ano(p.anoProducao), numero: p.numeroRegistro || null,
    instituto: p.institutoDeRegistro ? p.institutoDeRegistro.replace(/\s*-.*$/, '') : null,
    situacao: p.dataConcessao ? 'Concessão' : (p.situacoes?.at(-1)?.descricao || null),
    concessao: p.dataConcessao ? p.dataConcessao.slice(0, 10) : null,
  })).sort((a, b) => (b.ano || 0) - (a.ano || 0));
}

const NIVEL_OR = {
  'Tese de doutorado': 'doutorado', 'Dissertação de mestrado': 'mestrado', 'Iniciação Científica': 'ic',
  'Trabalho de conclusão de curso de graduação': 'tcc', 'Monografia de conclusão de curso de aperfeiçoamento/especialização': 'especializacao',
  'Supervisão de pós-doutorado': 'posdoc', 'Orientações de outra natureza': 'outra',
};
function orientacoes(lista){
  return (lista || []).map(o => ({
    nome: limpa(o.nomeOrientado), titulo: caixa(o.tituloProducao), ano: ano(o.anoProducao),
    nivel: NIVEL_OR[o.tipoProducao] || 'outra', andamento: o.tipoOrientacao === 'Em andamento' || undefined,
    coorientacao: /CO_?ORIENTADOR/i.test(o.tpoOrientacao || '') || undefined,
    inst: limpa(o.nomeInstituicaoTese) || null, curso: limpa(o.curso) || null,
  })).sort((a, b) => (a.andamento ? 0 : 1) - (b.andamento ? 0 : 1) || (b.ano || 0) - (a.ano || 0));
}

/* ---------------- ORCID ---------------- */
async function orcid(id){
  const r = await pega(ORCID + id + '/record');
  if (!r) throw new Error('ORCID não encontrado: ' + id);
  const works = (r['activities-summary']?.works?.group || []).map(g => {
    const s = g['work-summary'][0];
    const ids = (g['external-ids']?.['external-id'] || []);
    const doi = ids.find(e => e['external-id-type'] === 'doi')?.['external-id-value'] || null;
    return { put: s['put-code'], titulo: limpa(s.title?.title?.value), ano: ano(s['publication-date']?.year?.value),
             tipo: s.type, veiculo: limpa(s['journal-title']?.value) || null, doi: doi ? doi.toLowerCase() : null,
             url: s.url?.value || null };
  });
  const afil = k => (r['activities-summary']?.[k]?.['affiliation-group'] || []).flatMap(g => g.summaries.map(s => Object.values(s)[0]))
    .map(s => ({ inst: s.organization?.name, cargo: s['role-title'] || null, unidade: s['department-name'] || null,
                 inicio: ano(s['start-date']?.year?.value), fim: ano(s['end-date']?.year?.value) }));
  return {
    nome: [r.person?.name?.['given-names']?.value, r.person?.name?.['family-name']?.value].filter(Boolean).join(' '),
    bio: r.person?.biography?.content || null, works, empregos: afil('employments'),
    atualizado: r.history?.['last-modified-date']?.value ? new Date(r.history['last-modified-date'].value).toISOString().slice(0, 10) : null,
  };
}

/* autores de uma obra que só o ORCID tem */
async function orcidAutores(id, put){
  const w = await pega(ORCID + `${id}/work/${put}`, 'json', null, 2).catch(() => null);
  return (w?.contributors?.contributor || []).map(c => c['credit-name']?.value).filter(Boolean)
    .map(n => ({ n: n.includes(',') ? autor(n) : autor(n.split(' ').slice(-1)[0] + ', ' + n.split(' ').slice(0, -1).join(' ')) }));
}

const ORCID_GRUPO = { 'journal-article':'artigos', 'conference-paper':'anais', 'book-chapter':'livros', 'book':'livros' };

/* ---------------- monta ---------------- */
async function gerar(cfg){
  console.log(`→ ${cfg.slug}: Lattes ${cfg.lattes}${cfg.orcid ? ', ORCID ' + cfg.orcid : ''}`);
  const L = await lattes(cfg.lattes);
  const d = L.doc, dg = d['DADOS-GERAIS'] || {};
  const { formacao: form, complementar } = formacao(L.formacao);
  L.atuacoes = Object.assign(new String(L.atuacoes || ''), { __id: cfg.lattes });
  const at = atuacoes(L.atuacoes);
  const prod = producao(L.producao, cfg.lattes);
  const resumo = dg['RESUMO-CV'] || {};

  /* ORCID: completa DOIs e acrescenta o que o Lattes não tem */
  let oc = null, soOrcid = 0;
  if (cfg.orcid){
    oc = await orcid(cfg.orcid);
    const todos = Object.values(prod).flat();
    const porTitulo = new Map(todos.map(x => [chave(x.titulo), x]));
    const porDoi = new Map(todos.filter(x => x.doi).map(x => [x.doi.toLowerCase(), x]));
    for (const w of oc.works){
      const achou = (w.doi && porDoi.get(w.doi)) || porTitulo.get(chave(w.titulo));
      if (achou){
        if (!achou.doi && w.doi) achou.doi = w.doi;
        achou.orcid = true;
        continue;
      }
      const g = ORCID_GRUPO[w.tipo];
      if (!g) continue;
      const it = { titulo: w.titulo, ano: w.ano, veiculo: w.veiculo || undefined, doi: w.doi || undefined,
                   url: w.doi ? undefined : (w.url || undefined), orcid: true, fonte: 'orcid' };
      const au = await orcidAutores(cfg.orcid, w.put);
      if (au.length) it.autores = au;
      (prod[g] ||= []).push(it); soOrcid++;
      if (w.doi) porDoi.set(w.doi, it);
      porTitulo.set(chave(w.titulo), it);
    }
    for (const k in prod) prod[k].sort((a, b) => (b.ano || 0) - (a.ano || 0) || a.titulo.localeCompare(b.titulo));
  }

  /* links de fora: ResearcherID e Google Scholar vêm do próprio Lattes */
  const links = { lattes: `https://lattes.cnpq.br/${cfg.lattes}` };
  if (cfg.orcid) links.orcid = `https://orcid.org/${cfg.orcid}`;
  for (const c of L.citacoes || []){
    if (/researcherid|webofscience/.test(c.txtUriPesquisadorBase || '')) links.researcherid = c.txtUriPesquisadorBase.replace(/^http:/, 'https:');
    if (/scholar\.google/.test(c.txtArgumento || '')) links.scholar = c.txtArgumento.replace(/&hl=[^&]*/, '');
  }
  if (cfg.github) links.github = `https://github.com/${cfg.github.replace(/^.*github\.com\//, '').replace(/\/$/, '')}`;
  /* com e-mail da NeuroDynamics em pessoas.json, só ele; sem, o do Lattes */
  const emails = [cfg.email || (L.enderecos || '').match(/E-MAIL="([^"]+)"/)?.[1]].filter(Boolean);
  if (emails.length){ links.email = emails[0]; links.emails = emails; }

  const premios = tags(L.premios, 'PREMIO-TITULO').map(p => ({ ano: ano(p['ANO-DA-PREMIACAO']),
    nome: limpa(p['NOME-DO-PREMIO-OU-TITULO']).replace(/\s{2,}/g, ' '), entidade: limpa(p['NOME-DA-ENTIDADE-PROMOTORA']) || null }))
    .sort((a, b) => (b.ano || 0) - (a.ano || 0));
  const areas = tags(L.areas, 'AREA-DE-ATUACAO').map(a => ({
    pt: limpa(a['NOME-DA-ESPECIALIDADE'] || a['NOME-DA-SUB-AREA-DO-CONHECIMENTO'] || a['NOME-DA-AREA-DO-CONHECIMENTO']),
    area: limpa(a['NOME-DA-AREA-DO-CONHECIMENTO']),
    en: limpa(a['NOME-DA-ESPECIALIDADE-INGLES'] || a['NOME-DA-SUB-AREA-DO-CONHECIMENTO-INGLES']) || null,
  })).map(a => ({ ...a, pt: caixa(a.pt).replace(/^(\p{L})/u, c => c.toUpperCase()) }));
  const idiomas = tags(L.idiomas, 'IDIOMA').map(i => ({ idioma: i['IDIOMA'], nome: i['DESCRICAO-DO-IDIOMA'],
    fala: i['PROFICIENCIA-DE-FALA'], leitura: i['PROFICIENCIA-DE-LEITURA'], escrita: i['PROFICIENCIA-DE-ESCRITA'] }));
  const metricas = (L.citacoes || []).map(c => ({
    base: c.nomeBase === 'Outras' ? (c.txtDescBaseOutra || 'Outras') : c.nomeBase,
    citacoes: c.nroCitacoes, h: c.nroIndiceH, trabalhos: c.nroTrabalhos, data: c.dtaCitacao,
  })).sort((a, b) => (b.citacoes || 0) - (a.citacoes || 0));

  const dataLattes = (s => s && s.length === 8 ? `${s.slice(4)}-${s.slice(2, 4)}-${s.slice(0, 2)}` : null)(d['DATA-ATUALIZACAO']);
  let foto = null;
  if (L.foto && L.foto.length > 2000){
    writeFileSync(new URL(`${cfg.slug}.jpg`, RAIZ), L.foto);
    foto = `${cfg.slug}.jpg`;
  }

  const cv = {
    slug: cfg.slug,
    nome: limpa(dg['NOME-COMPLETO']) || oc?.nome,
    citacao: limpa((dg['NOME-EM-CITACOES-BIBLIOGRAFICAS'] || '').split(';')[0]) || null,
    foto,
    cargo: cfg.cargo || null,
    papel: cfg.papel && Object.values(cfg.papel).some(Boolean) ? cfg.papel : null,
    foco: cfg.foco && Object.values(cfg.foco).some(Boolean) ? cfg.foco : null,
    bio: {
      pt: primeiro(paragrafos(resumo['TEXTO-RESUMO-CV-RH'] || ''), cfg.bioPrimeiro) || null,
      en: primeiro(paragrafos(resumo['TEXTO-RESUMO-CV-RH-EN'] || oc?.bio || ''), cfg.bioPrimeiro) || null,
    },
    links,
    /* as áreas escritas em pessoas.json (curadas, nos três idiomas) valem
       sobre as do Lattes, que ficam em areasLattes */
    areas: cfg.areas?.length ? cfg.areas : areas, areasLattes: areas, linhas: at.linhas, idiomas, premios,
    formacao: form, complementar,
    vinculos: at.vinculos, gestao: at.gestao, projetos: at.projetos,
    producao: prod, patentes: patentes(L.patentes), orientacoes: orientacoes(L.orientacoes),
    metricas,
    totais: {
      artigos: prod.artigos?.length || 0, anais: prod.anais?.length || 0, livros: prod.livros?.length || 0,
      patentes: (L.patentes || []).length, orientacoes: (L.orientacoes || []).length, projetos: at.projetos.length,
    },
    fontes: {
      lattes: { id: cfg.lattes, atualizado: dataLattes },
      orcid: cfg.orcid ? { id: cfg.orcid, atualizado: oc?.atualizado, obras: oc?.works.length || 0, soOrcid } : null,
      importado: new Date().toISOString().slice(0, 10),
    },
  };
  writeFileSync(new URL(`${cfg.slug}.json`, RAIZ), JSON.stringify(cv, null, 1) + '\n');
  pagina(cv);
  console.log(`  ok: ${cv.totais.artigos} artigos, ${cv.totais.anais} em anais, ${cv.totais.patentes} registros, `
    + `${cv.totais.orientacoes} orientações, ${cv.totais.projetos} projetos; ${soOrcid} obra(s) só no ORCID`);
  return cv;
}

/* o cabeçalho já vem escrito no HTML: quem lê a página sem rodar
   JavaScript (verificadores de e-mail, buscadores) vê nome, cargo, links e
   e-mail. O cv.js desenha a página inteira por cima. <!--email_off--> impede
   o Cloudflare de trocar o e-mail por um código. */
function estatico(cv, esc){
  const phd = cv.formacao.some(f => f.nivel === 'DOUTORADO' && f.fim) ? ', Ph.D.' : '';
  const ROT = { lattes:'Lattes', orcid:'ORCID', researcherid:'ResearcherID', scholar:'Google Scholar', github:'GitHub' };
  const links = Object.entries(cv.links).filter(([k]) => ROT[k])
    .map(([k, u]) => `<a href="${esc(u)}" target="_blank" rel="noopener">${ROT[k]}</a>`).join('\n      ');
  const emails = (cv.links.emails || []).map(m => `<span class="mail"><!--email_off-->${esc(m)}<!--/email_off--></span>`).join('\n      ');
  const cargo = (cv.cargo?.en || cv.cargo?.pt || '').split('\n').map(esc).join('<br>');
  return `
  <header class="pessoa" lang="en">
    ${cv.foto ? `<img class="foto" src="../dados/${esc(cv.foto)}" alt="${esc(cv.nome)}">` : ''}
    <div>
      <h1>${esc(cv.nome + phd)}</h1>
      ${cv.foco?.en ? `<p class="foco">${esc(cv.foco.en)}</p>` : ''}
      ${cargo ? `<p class="cargo">${cargo}</p>` : ''}
      ${cv.areas.length ? `<p class="cargo">${cv.areas.map(a => esc(a.en || a.pt)).join(', ')}</p>` : ''}
      <div class="links">
      ${links}
      ${emails}
      </div>
    </div>
  </header>
  `;
}

/* cada pessoa ganha uma pasta: neurodynamics.dev/cv/<slug>/ */
/* cv.js e cv.css ganham ?v=<hash> nas páginas: o Cloudflare guarda os
   arquivos por horas, e um endereço novo a cada mudança fura esse cache */
const versao = () => createHash('sha1').update(readFileSync(new URL('../cv.js', RAIZ)))
  .update(readFileSync(new URL('../cv.css', RAIZ))).digest('hex').slice(0, 10);
function versionar(arq){
  const v = versao();
  writeFileSync(arq, readFileSync(arq, 'utf8').replace(/(cv\.(?:js|css))(\?v=[0-9a-f]+)?"/g, `$1?v=${v}"`));
}

function pagina(cv){
  const pasta = new URL(`../${cv.slug}/`, RAIZ);
  mkdirSync(pasta, { recursive: true });
  const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
  const desc = cv.foco?.en || ((cv.cargo?.en || '').split('\n')[0] + (cv.areas.length ? '. ' + cv.areas.slice(0, 3).map(a => a.en || a.pt).join(', ') : ''));
  writeFileSync(new URL('index.html', pasta), `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(cv.nome)} | NeuroDynamics</title>
<meta name="description" content="${esc(desc)}">
<meta property="og:title" content="${esc(cv.nome)}">
<meta property="og:description" content="${esc(desc)}">
${cv.foto ? `<meta property="og:image" content="https://neurodynamics.dev/cv/dados/${esc(cv.foto)}">` : ''}
<link rel="icon" type="image/png" href="../../favicon.png">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Archivo:wght@400;500;600;700&family=Instrument+Sans:wght@400;500;600&display=swap" rel="stylesheet">
<link rel="stylesheet" href="../cv.css?v=${versao()}">
</head>
<body data-pessoa="${esc(cv.slug)}">
<main id="cv">${estatico(cv, esc)}</main>
<script src="../cv.js?v=${versao()}"></script>
</body>
</html>
`);
}

/* o índice que cv/ lê: pouco, para abrir rápido */
function indice(cfgs){
  const lista = [];
  for (const c of cfgs){
    const arq = new URL(`${c.slug}.json`, RAIZ);
    if (!existsSync(arq)) continue;
    const cv = JSON.parse(readFileSync(arq, 'utf8'));
    lista.push({ slug: cv.slug, nome: cv.nome, phd: cv.formacao.some(f => f.nivel === 'DOUTORADO' && f.fim) || undefined, foto: cv.foto, cargo: cv.cargo, papel: cv.papel,
                 foco: cv.foco, areas: cv.areas.slice(0, 3), totais: cv.totais });
  }
  writeFileSync(new URL('indice.json', RAIZ), JSON.stringify({ pessoas: lista }, null, 1) + '\n');
}

const cfg = JSON.parse(readFileSync(new URL('pessoas.json', RAIZ), 'utf8')).pessoas;
const alvo = process.argv[2];
const quem = alvo ? cfg.filter(c => c.slug === alvo) : cfg;
if (!quem.length){ console.error(`"${alvo}" não está em pessoas/pessoas.json`); process.exit(1); }
for (const c of quem) await gerar(c);
indice(cfg);
versionar(new URL('../index.html', RAIZ));
