/* Currículos dos membros. Lê cv/dados/<slug>.json (gerado por
   scripts/curriculo.mjs a partir do Lattes e do ORCID) e desenha a página.
   Sem pessoa no <body data-pessoa>, desenha o índice (cv/). */
(function(){
  'use strict';
  const slug = document.body.dataset.pessoa || '';
  const BASE = slug ? '../' : './';
  const DADOS = BASE + 'dados/';
  const SITE = slug ? '../../' : '../';
  const LANGS = ['pt', 'en', 'fr'];

  const L = {
    pt:{ em:'em', htmlLang:'pt-BR', sobre:'Sobre', formacao:'Formação', atuacao:'Atuação profissional', gestao:'Gestão acadêmica',
      projetos:'Projetos', producao:'Produção', patentes:'Patentes e registros', orientacoes:'Orientações', premios:'Prêmios',
      citacoes:'Citações', atual:'atual', andamento:'em andamento', coord:'coordenação', orientador:'Orientação',
      verMais:'Ver mais ({n})', verMenos:'Ver menos', email:'E-mail',
      nums:{ artigos:'artigos em periódicos', anais:'trabalhos em anais', patentes:'patentes e registros', orientacoes:'orientações' },
      grupos:{ artigos:'Artigos', anais:'Anais de congressos', livros:'Livros e capítulos', produtos:'Produtos tecnológicos',
        software:'Software', apresentacoes:'Apresentações', midia:'Na mídia', cursos:'Cursos ministrados', outras:'Outras' },
      niveis:{ DOUTORADO:'Doutorado', MESTRADO:'Mestrado', GRADUACAO:'Graduação', ESPECIALIZACAO:'Especialização',
        POS_DOUTORADO:'Pós-doutorado', LIVRE_DOCENCIA:'Livre-docência' },
      or:{ doutorado:'Doutorado', mestrado:'Mestrado', ic:'Iniciação científica', tcc:'TCC', especializacao:'Especialização',
        posdoc:'Pós-doutorado', outra:'Outra natureza' },
      todas:'Todas', emAndamento:'Em andamento', concluidas:'Concluídas',
      cit:'{n} citações', h:'índice h {n}', trab:'{n} trabalhos',
      fonte:'Dados do <a href="{lattes}" target="_blank" rel="noopener">Currículo Lattes{sai}</a> (atualizado em {d}){orcid}. Importado em {i}.', eOrcid:' e do <a href="{u}" target="_blank" rel="noopener">ORCID{sai}</a>',
      voltar:'NeuroDynamics', indiceH:'Pessoas', indiceLead:'Currículos dos pesquisadores da NeuroDynamics, a partir do Lattes e do ORCID.',
      naoAchou:'Currículo não encontrado.', erro:'Não foi possível carregar o currículo.' },
    en:{ em:'in', htmlLang:'en', sobre:'About', formacao:'Education', atuacao:'Professional experience', gestao:'Academic leadership',
      projetos:'Projects', producao:'Publications and outputs', patentes:'Patents and registrations', orientacoes:'Supervision', premios:'Awards',
      citacoes:'Citations', atual:'present', andamento:'ongoing', coord:'lead', orientador:'Advisor',
      verMais:'Show more ({n})', verMenos:'Show less', email:'Email',
      nums:{ artigos:'journal articles', anais:'conference papers', patentes:'patents and registrations', orientacoes:'students supervised' },
      grupos:{ artigos:'Articles', anais:'Conference papers', livros:'Books and chapters', produtos:'Technological products',
        software:'Software', apresentacoes:'Talks', midia:'In the media', cursos:'Short courses taught', outras:'Other' },
      niveis:{ DOUTORADO:'Ph.D.', MESTRADO:'M.Sc.', GRADUACAO:'B.Eng.', ESPECIALIZACAO:'Specialization',
        POS_DOUTORADO:'Postdoc', LIVRE_DOCENCIA:'Habilitation' },
      or:{ doutorado:'Ph.D.', mestrado:'M.Sc.', ic:'Undergraduate research', tcc:'Undergraduate thesis', especializacao:'Specialization',
        posdoc:'Postdoc', outra:'Other' },
      todas:'All', emAndamento:'Ongoing', concluidas:'Completed',
      cit:'{n} citations', h:'h-index {n}', trab:'{n} works',
      fonte:'Data from the <a href="{lattes}" target="_blank" rel="noopener">Lattes CV{sai}</a> (updated {d}){orcid}. Imported {i}. Titles appear in their original language.', eOrcid:' and <a href="{u}" target="_blank" rel="noopener">ORCID{sai}</a>',
      voltar:'NeuroDynamics', indiceH:'People', indiceLead:'CVs of NeuroDynamics researchers, built from Lattes and ORCID.',
      naoAchou:'CV not found.', erro:'Could not load the CV.' },
    fr:{ em:'en', htmlLang:'fr', sobre:'À propos', formacao:'Formation', atuacao:'Parcours professionnel', gestao:'Responsabilités académiques',
      projetos:'Projets', producao:'Publications et productions', patentes:'Brevets et dépôts', orientacoes:'Encadrement', premios:'Prix',
      citacoes:'Citations', atual:'aujourd\'hui', andamento:'en cours', coord:'coordination', orientador:'Direction',
      verMais:'Voir plus ({n})', verMenos:'Voir moins', email:'E-mail',
      nums:{ artigos:'articles de revue', anais:'communications', patentes:'brevets et dépôts', orientacoes:'étudiants encadrés' },
      grupos:{ artigos:'Articles', anais:'Communications', livros:'Livres et chapitres', produtos:'Produits technologiques',
        software:'Logiciels', apresentacoes:'Présentations', midia:'Dans les médias', cursos:'Cours donnés', outras:'Autres' },
      niveis:{ DOUTORADO:'Doctorat', MESTRADO:'Master', GRADUACAO:'Diplôme d\'ingénieur', ESPECIALIZACAO:'Spécialisation',
        POS_DOUTORADO:'Postdoctorat', LIVRE_DOCENCIA:'HDR' },
      or:{ doutorado:'Doctorat', mestrado:'Master', ic:'Initiation à la recherche', tcc:'Projet de fin d\'études', especializacao:'Spécialisation',
        posdoc:'Postdoctorat', outra:'Autre' },
      todas:'Tout', emAndamento:'En cours', concluidas:'Terminés',
      cit:'{n} citations', h:'indice h {n}', trab:'{n} travaux',
      fonte:'Données du <a href="{lattes}" target="_blank" rel="noopener">CV Lattes{sai}</a> (mis à jour le {d}){orcid}. Importées le {i}. Les titres restent dans leur langue d\'origine.', eOrcid:' et d\'<a href="{u}" target="_blank" rel="noopener">ORCID{sai}</a>',
      voltar:'NeuroDynamics', indiceH:'Personnes', indiceLead:'Les CV des chercheurs de NeuroDynamics, à partir de Lattes et d\'ORCID.',
      naoAchou:'CV introuvable.', erro:'Impossible de charger le CV.' },
  };

  function pickLang(){
    const q = new URLSearchParams(location.search).get('lang');
    if (LANGS.includes(q)) return q;
    try{ const s = localStorage.getItem('nd-lang'); if (LANGS.includes(s)) return s; }catch(_){}
    const n = (navigator.language || 'pt').slice(0, 2);
    return LANGS.includes(n) ? n : 'en';
  }
  let lang = pickLang(), cv = null;
  const abertos = {}, filtro = { producao:'artigos', orientacoes:'todas' };
  const T = () => L[lang];
  const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const fmt = (s, o) => s.replace(/\{(\w+)\}/g, (_, k) => o[k] ?? '');
  const tr = o => !o ? '' : typeof o === 'string' ? o : (o[lang] || o.en || o.pt || '');
  const data = iso => { if (!iso) return ''; const [a, m, d] = iso.split('-'); return lang === 'en' ? `${a}-${m}-${d}` : `${d}/${m}/${a}`; };
  const periodo = (i, f) => !i ? (f || '') : i === f ? String(i) : `${i}–${f || T().atual}`;
  const $ = s => document.querySelector(s);

  const IC = {
    lattes:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M6 3h9l3 3v15H6z"/><path d="M9 10h6M9 14h6M9 18h4"/></svg>',
    orcid:'<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="11" fill="currentColor"/><path fill="#fff" d="M8.3 7.2a.9.9 0 1 1 0 1.8.9.9 0 0 1 0-1.8zM7.6 10h1.4v7.3H7.6zM10.7 10h3.6c3.4 0 4.9 2.5 4.9 3.7 0 2-1.6 3.7-4.9 3.7h-3.6zm1.4 1.3v4.8h2.2c2.4 0 3.4-1.4 3.4-2.4 0-1.2-1-2.4-3.4-2.4z"/></svg>',
    scholar:'<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 3 1 10l11 7 9-5.7V18h2v-8z"/><path d="M6 14.2V18c0 1.7 2.7 3 6 3s6-1.3 6-3v-3.8l-6 3.8z" opacity=".6"/></svg>',
    researcherid:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="9"/><path d="M9 16V8h3.5a2.5 2.5 0 0 1 0 5H9m3 0 3 3"/></svg>',
    github:'<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 1.5a10.5 10.5 0 0 0-3.3 20.5c.5.1.7-.2.7-.5v-1.9c-2.9.6-3.5-1.3-3.5-1.3-.5-1.2-1.2-1.5-1.2-1.5-1-.6.1-.6.1-.6 1 .1 1.6 1.1 1.6 1.1.9 1.6 2.5 1.2 3.1.9.1-.7.4-1.2.7-1.4-2.3-.3-4.8-1.2-4.8-5.2 0-1.1.4-2.1 1.1-2.8-.1-.3-.5-1.4.1-2.8 0 0 .9-.3 2.9 1.1a10 10 0 0 1 5.2 0c2-1.4 2.9-1.1 2.9-1.1.6 1.4.2 2.5.1 2.8.7.7 1.1 1.7 1.1 2.8 0 4-2.5 4.9-4.8 5.2.4.3.7 1 .7 1.9v2.8c0 .3.2.6.7.5A10.5 10.5 0 0 0 12 1.5z"/></svg>',
    email:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/></svg>',
  };
  const SAI = '<svg class="sai" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.4" aria-hidden="true"><path d="M4 2h6v6M10 2 2 10"/></svg>';
  const ext = (u, txt) => `<a class="ext" href="${esc(u)}" target="_blank" rel="noopener">${txt}${SAI}</a>`;
  /* "Nome, Ph.D." quando há doutorado concluído */
  const nomeTitulo = c => c.nome + ((c.formacao || []).some(f => f.nivel === 'DOUTORADO' && f.fim) || c.phd ? ', Ph.D.' : '');
  const ROTULO = { lattes:'Lattes', orcid:'ORCID', scholar:'Google Scholar', researcherid:'ResearcherID', github:'GitHub' };

  /* ---------- pedaços ---------- */
  function topo(){
    return `<div class="topo">
      <a href="${SITE}?lang=${lang}" aria-label="NeuroDynamics"><img src="${BASE}imagotipo.webp" alt="NeuroDynamics" width="94" height="16"></a>
      <div class="idiomas" role="group">${LANGS.map(l => `<button type="button" data-lang="${l}" aria-pressed="${l === lang}">${l}</button>`).join('')}</div>
    </div>`;
  }

  /* lista que começa curta e abre com "ver mais" */
  function lista(id, itens, linha, n = 6){
    const aberto = abertos[id], vis = aberto ? itens : itens.slice(0, n);
    return `<ul class="lista">${vis.map(linha).join('')}</ul>${itens.length > n
      ? `<button class="mais" data-mais="${id}">${aberto ? T().verMenos : fmt(T().verMais, { n: itens.length - n })}</button>` : ''}`;
  }
  const li = (q, t, s = '') => `<li><span class="q">${q}</span><div><div class="t">${t}</div>${s ? `<div class="s">${s}</div>` : ''}</div></li>`;
  const secao = (id, h, corpo) => corpo ? `<section id="${id}"><h2>${esc(h)}</h2>${corpo}</section>` : '';

  function autores(a){
    if (!a?.length) return '';
    const nomes = a.map(x => x.eu ? `<span class="eu">${esc(x.n)}</span>` : esc(x.n));
    return nomes.length > 8 ? nomes.slice(0, 6).join(', ') + ', … ' + nomes.at(-1) : nomes.join(', ');
  }
  function obra(o){
    const link = o.doi ? ext('https://doi.org/' + o.doi, 'DOI') : o.url ? ext(o.url, 'link') : '';
    const au = autores(o.autores);
    const sub = au && o.veiculo ? `${au}${/\.(<\/span>)?$/.test(au) ? '' : '.'} <i>${esc(o.veiculo)}</i>` : au || (o.veiculo ? `<i>${esc(o.veiculo)}</i>` : '');
    return li(o.ano || '', esc(o.titulo) + link, sub);
  }

  function pagina(){
    const t = T(), c = cv, nums = c.totais;
    document.documentElement.lang = t.htmlLang;
    const links = Object.entries(c.links).filter(([k]) => ROTULO[k]).map(([k, u]) =>
      `<a href="${esc(u)}" target="_blank" rel="noopener">${IC[k] || ''}${ROTULO[k] || k}${SAI}</a>`).join('')
      + (c.links.emails || (c.links.email ? [c.links.email] : [])).map(m => `<span class="mail">${IC.email}${esc(m)}</span>`).join('');

    const bio = (lang === 'pt' ? c.bio.pt : c.bio.en || c.bio.pt) || '';
    const areas = [...new Set(c.areas.map(a => a[lang] || a.en || a.pt))];

    const vinc = c.vinculos.filter(v => v.cargo && !v.revisor);
    const gest = c.gestao.filter(g => !g.menor);
    const grupos = Object.keys(t.grupos).filter(k => c.producao[k]?.length);
    if (!grupos.includes(filtro.producao)) filtro.producao = grupos[0];
    const prod = c.producao[filtro.producao] || [];
    const ori = c.orientacoes.filter(o => filtro.orientacoes === 'todas' || (filtro.orientacoes === 'andamento') === !!o.andamento);
    const nAnd = c.orientacoes.filter(o => o.andamento).length;

    const botao = (grupo, k, rotulo, n) => `<button type="button" data-f="${grupo}" data-v="${k}" aria-pressed="${filtro[grupo] === k}">${esc(rotulo)}<small>${n}</small></button>`;

    $('#cv').innerHTML = `${topo()}
    <header class="pessoa">
      ${c.foto ? `<img class="foto" src="${DADOS}${esc(c.foto)}" alt="${esc(c.nome)}">` : '<div class="foto"></div>'}
      <div>
        <h1>${esc(nomeTitulo(c))}</h1>
        ${tr(c.foco) ? `<p class="foco">${esc(tr(c.foco))}</p>` : ''}
        ${tr(c.cargo) ? `<p class="cargo">${tr(c.cargo).split(/\n|\s+·\s+/).map(esc).join('<br>')}</p>` : ''}
        ${tr(c.papel) ? `<p class="papel">${esc(tr(c.papel))}</p>` : ''}
        <div class="links">${links}</div>
      </div>
    </header>
    <div class="nums">${['artigos', 'anais', 'patentes', 'orientacoes'].map(k => `<div><b>${nums[k]}</b><span>${esc(t.nums[k])}</span></div>`).join('')}</div>

    ${secao('sobre', t.sobre, (bio ? `<div class="bio">${bio.split(/\n\s*\n/).map(p => `<p>${esc(p)}</p>`).join('')}</div>` : '')
      + (areas.length ? `<p class="tags">${areas.map(esc).join(', ')}</p>` : ''))}

    ${secao('formacao', t.formacao, lista('formacao', c.formacao, f => li(periodo(f.inicio, f.fim),
      `${esc(t.niveis[f.nivel] || f.nivel)}${f.curso ? ' ' + esc(t.em) + ' ' + esc(f.curso) : ''}`,
      [esc(f.inst), f.titulo ? `<i>${esc(f.titulo)}</i>` : '', f.orientador ? `${esc(t.orientador)}: ${esc(f.orientador)}` : ''].filter(Boolean).join('<br>')), 10))}

    ${secao('producao', t.producao, grupos.length ? `<div class="filtros" role="group">${grupos.map(k => botao('producao', k, t.grupos[k], c.producao[k].length)).join('')}</div>
      ${lista('producao-' + filtro.producao, prod, obra, 8)}` : '')}

    ${secao('patentes', t.patentes, c.patentes.length ? lista('patentes', c.patentes, p => li(p.ano || '', esc(p.titulo),
      esc([p.tipo, p.numero, p.instituto, p.situacao].filter(Boolean).join(', '))), 6) : '')}

    ${secao('orientacoes', t.orientacoes, c.orientacoes.length ? `<div class="filtros" role="group">
        ${botao('orientacoes', 'todas', t.todas, c.orientacoes.length)}${nAnd ? botao('orientacoes', 'andamento', t.emAndamento, nAnd) : ''}${botao('orientacoes', 'concluidas', t.concluidas, c.orientacoes.length - nAnd)}</div>
      ${lista('orientacoes-' + filtro.orientacoes, ori, o => li(o.ano || '', esc(o.nome) + (o.andamento ? `<span class="and">${esc(t.andamento)}</span>` : ''),
        `${esc(t.or[o.nivel] || o.nivel)}<br><i>${esc(o.titulo)}</i>`), 6)}` : '')}

    ${secao('projetos', t.projetos, c.projetos.length ? lista('projetos', c.projetos, p => li(periodo(p.inicio, p.fim),
      esc(p.nome) + (p.coordenador === c.nome ? `<span class="and">${esc(t.coord)}</span>` : ''),
      p.financiadores.length ? esc(p.financiadores.join(', ')) : ''), 5) : '')}

    ${secao('atuacao', t.atuacao, lista('atuacao', vinc, v => li(periodo(v.inicio, v.fim), esc(v.cargo), esc(v.inst))))}

    ${secao('gestao', t.gestao, gest.length ? lista('gestao', gest, g => li(periodo(g.inicio, g.fim), esc(g.cargo), esc([g.unidade, g.inst].filter(Boolean).join(', ')))) : '')}

    ${secao('premios', t.premios, c.premios.length ? lista('premios', c.premios, p => li(p.ano || '', esc(p.nome), esc(p.entidade || '')), 6) : '')}

    ${secao('citacoes', t.citacoes, c.metricas.length ? `<div class="cit">${c.metricas.map(m => `<div><b>${m.citacoes ?? '—'}</b>
      <span>${esc(m.base)}</span>
      <span>${[m.h ? fmt(t.h, { n: m.h }) : '', m.trabalhos ? fmt(t.trab, { n: m.trabalhos }) : ''].filter(Boolean).map(esc).join(', ')}</span></div>`).join('')}</div>` : '')}

    <footer>
      <p>${fmt(t.fonte, { lattes: esc(c.links.lattes), d: data(c.fontes.lattes.atualizado),
        orcid: c.fontes.orcid ? fmt(t.eOrcid, { u: esc(c.links.orcid), sai: SAI }) : '', i: data(c.fontes.importado), sai: SAI })}</p>
      <p><a href="${SITE}?lang=${lang}">neurodynamics.dev</a></p>
    </footer>`;
  }

  function indice(lista){
    const t = T();
    document.documentElement.lang = t.htmlLang;
    document.title = `${t.indiceH} | NeuroDynamics`;
    $('#cv').innerHTML = `${topo()}<div class="indice">
      <h1>${esc(t.indiceH)}</h1><p class="lead">${esc(t.indiceLead)}</p>
      ${lista.map(p => `<a class="cartao" href="${esc(p.slug)}/">
        ${p.foto ? `<img src="dados/${esc(p.foto)}" alt="" loading="lazy">` : '<img alt="">'}
        <div><h2>${esc(p.nome + (p.phd ? ', Ph.D.' : ''))}</h2><p>${esc(tr(p.cargo).split(/\n|\s+·\s+/)[0] || p.areas.map(a => a[lang] || a.en || a.pt).join(', '))}</p></div></a>`).join('')}
    </div>`;
  }

  /* ---------- eventos ---------- */
  let desenhar = () => {};
  document.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.lang){
      lang = b.dataset.lang;
      try{ localStorage.setItem('nd-lang', lang); }catch(_){}
      const u = new URL(location.href); u.searchParams.set('lang', lang); history.replaceState(null, '', u);
      desenhar();
    } else if (b.dataset.mais){
      abertos[b.dataset.mais] = !abertos[b.dataset.mais];
      const y = b.closest('section')?.offsetTop;
      desenhar();
      if (!abertos[b.dataset.mais] && y != null) window.scrollTo({ top: y - 20 });
    } else if (b.dataset.f){
      filtro[b.dataset.f] = b.dataset.v; desenhar();
    }
  });

  async function iniciar(){
    try{
      if (!slug){
        const r = await fetch(DADOS + 'indice.json', { cache:'no-cache' });
        const d = await r.json();
        desenhar = () => indice(d.pessoas); desenhar(); return;
      }
      const r = await fetch(DADOS + encodeURIComponent(slug) + '.json', { cache:'no-cache' });
      if (!r.ok){ $('#cv').innerHTML = topo() + `<p class="msg">${esc(T().naoAchou)}</p>`; return; }
      cv = await r.json();
      desenhar = pagina; desenhar();
    }catch(_){
      $('#cv').innerHTML = topo() + `<p class="msg">${esc(T().erro)}</p>`;
    }
  }
  iniciar();
})();
