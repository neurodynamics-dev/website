# Site institucional — neurodynamics.dev

Site principal da NeuroDynamics em **três idiomas** (inglês, português e
francês, com seletor no cabeçalho): home, **Quem somos**, **Projetos** (com
uma página para cada projeto) e **Contato**. Apresenta a equipe como um **grupo universitário de pesquisa em tecnologia para a
saúde**, nascido na Escola de Engenharia da UFMG e sediado no LABBIO, com tom
acadêmico: linhas de pesquisa, método, evidência e parcerias. Arquivo único (`index.html`), no mesmo padrão dos
demais apps do SOMA, com a base visual do site do processo seletivo (paleta,
vidro, fundo animado) em versão mais sóbria.

## Conteúdo

| Arquivo        | O que é |
|----------------|---------|
| `index.html`   | O site (rotas por hash: `#/`, `#/about`, `#/projects`, `#/projects/<slug>`, `#/news`, `#/contact`) |
| `hero/`        | O hero da home: efeito de glifos em WebGL2, a fonte Obel Mono e os pôsteres dos clipes (ver [Hero](#hero)) |
| `anim/`        | As animações das páginas de projeto, uma por arquivo, e os pôsteres (ver [Animações](#animações)) |
| `cv/`          | Currículos dos membros, com endereço próprio (`/cv/<slug>/`), gerados do Lattes e do ORCID (ver `cv/LEIAME.md`) |
| `admin.html`   | Aviso de que a edição mudou para o portal; redireciona para `#/admin/site` do SOMA |
| `assets/`      | Logos locais usadas no letreiro de parceiros |
| `ds/`          | Tokens e casca do design system, copiados do repositório `brand` |
| `scripts/`     | `posteres.mjs`, que gera os pôsteres das animações; `curriculo.mjs`, que gera os currículos de `cv/` |
| `testes/`      | Testes no navegador, sem banco (ver `testes/LEIAME.md`) |
| `CNAME`        | Domínio do GitHub Pages (`neurodynamics.dev`) |

## Pré-requisitos

Aplicar as migrações **`soma_v9.sql`** (tabela dos projetos),
**`soma_v13.sql`** (colunas de tradução) e **`2.21.0_site_projetos.sql`**
(família, animação, números e produção de cada projeto) no SQL Editor do
Supabase. Todas moram no repositório do SOMA (`neurodynamics-dev/membro`, pasta
`db/`). Sem elas o site continua no ar com o conteúdo de reserva (bloco
`FALLBACK_PROJECTS` no `<script>`), mas a edição pelo portal fica
indisponível.

> Ao colar SQL no Supabase, atenção ao travessão (—): em alguns caminhos de
> cópia ele vira `--`, comenta o resto da linha e quebra a migração. Foi o
> que aconteceu na primeira tentativa da `soma_v9.sql`. As migrações novas
> evitam travessão dentro de strings; acentos são seguros.

## Os três idiomas

O site é publicado em inglês, português e francês. O seletor fica no canto
superior direito do cabeçalho flutuante; a escolha é lembrada no navegador
(`localStorage`) e pode ser forçada por link com `?lang=pt` ou `?lang=fr`.
Sem escolha prévia, o site segue o idioma do navegador e cai no inglês.

- **Textos das páginas:** bloco `L` no topo do `<script>` de `index.html`,
  com um objeto por idioma (`en`, `pt`, `fr`). É o único lugar a editar.
- **Textos dos projetos:** no banco, em colunas por idioma: o inglês nas
  colunas originais (`tagline`, `resumo`, `descricao`; o mesmo vale para o
  rótulo dos números e a nota da produção) e as traduções com sufixo
  (`_pt`, `_fr`). O que ficar vazio cai no inglês e, sem inglês, no
  português.
- **Status e tags:** guardados uma única vez, em inglês, e traduzidos pelo
  site por dicionário (`status` e `tags` dentro de cada idioma no bloco `L`).
  Ao criar um status ou tag novo, acrescente a tradução lá.
- **Números por extenso:** o título "Cinco frentes, uma direção" conta os
  projetos publicados; a lista `nums` de cada idioma tem as formas usadas
  (em português, no feminino: "uma", "duas"…). O índice de projetos conta
  no masculino ("Oito projetos"), pela lista `numsM` do português.
- **Números das seções:** contados na hora de desenhar a página, então
  acrescentar ou remover uma seção (a de imprensa, por exemplo) nunca deixa
  buraco na numeração.
- **Títulos de vídeos e matérias** ficam na língua em que foram publicados,
  como deve ser: são nomes próprios, não texto nosso.

## Como editar

- **Projetos:** no portal do membro, em **Administração › Site
  institucional** (`membro.neurodynamics.dev/#/admin/site`), com papel `admin`
  ou `pessoal`. Ver [Páginas de projeto](#páginas-de-projeto). O supervisor de
  um projeto do SOMA também propõe números e produção pela página do projeto
  no portal; a gestão revisa e põe no ar.
- **Imprensa (aba *Who we are*):** no portal do membro, em **Studio ›
  Configurações › Imprensa do site** (`membro.neurodynamics.dev/#/studio/config/imprensa`).
  O site lê a lista do banco na hora; os blocos `PRESS_VIDEOS` e
  `PRESS_ARTICLES` do `index.html` são só a reserva. Ver [Imprensa](#imprensa).
- **Parceiros do letreiro:** bloco `PARTNERS` no topo do `<script>` de
  `index.html`. Itens com `img` usam o arquivo (coloque em `assets/`);
  sem `img`, o site desenha uma marca tipográfica monocromática — troque
  pela logo real quando o arquivo existir (UFMG e Escola de Engenharia
  estão tipográficas por enquanto).
- **E-mail de contato:** constante `CONTACT_EMAIL` no mesmo bloco
  (hoje `hello@neurodynamics.dev`).
- **Estrutura das páginas:** funções `pageHome/pageAbout/pageProjects/pageContact`
  no `<script>` de `index.html` (elas só montam o HTML; o texto vem do bloco `L`).
  A página de cada projeto é montada por `pageProjeto` e suas partes
  (`projetoTopo`, `projetoPalco`, `projetoCorpo`).

## Páginas de projeto

`#/projects` é o índice: um cartão de vidro por projeto publicado, na ordem
do banco, com o pôster da animação e um filtro por fase. O primeiro ocupa a
largura maior. Cada cartão abre `#/projects/<slug>`, uma página única, curta,
feita para ver mais do que para ler:

1. **Topo:** nome, a frase (`tagline`), fase, área e parceiros.
2. **Palco:** a animação do projeto, em tela cheia na largura.
3. **Por que existe:** um parágrafo (`descricao`). O resto do texto da
   planilha fica fora de propósito; o público quer ver o impacto.
4. **Em números:** poucos números grandes; três é a medida. Cada um diz se vem da
   **literatura** (com fonte e link obrigatórios) ou do **projeto** (dado
   nosso). A seção some quando não há número publicado.
5. **Produção:** artigos, apresentações, estudos, parcerias, prêmios,
   patentes e software, com situação e data. Quando há mais de um tipo,
   aparece o filtro.
6. **Próximo projeto** e a banda de contato na cor da família, com e-mail
   já endereçado ("Projeto Órion").

O site lê a lista por `site_projetos_publico()` e a página por
`site_projeto_publico(slug)`, que devolve projeto, números e produção
**publicados**. Se o banco não responder, a página vem da reserva.

### Cores

Cada projeto tem uma **família** das cores secundárias da marca (`ion`,
`neuron`, `glia`, `retina`, `nexo`, `dendrito`, `lumen`, `ritmo`, `impulso`,
`plexo`, `iris`), escolhida no portal. Ela pinta o cartão no hover, a borda
dos números, a banda e o botão de contato da página; o vidro, o brilho e o
desfoque continuam nas cores principais (Cortex, Axon, Synapse), como manda
o guia da marca. Uma família por superfície.

### O que se preenche no portal

Em **Administração › Site institucional**, três abas:

- **Páginas:** nome, slug, fase, ordem, família, animação, vínculo com o
  projeto do SOMA, os textos (PT, EN, FR), áreas, imagem e publicação.
- **Números:** valor (ou faixa, "13 a 30"), casas decimais, unidade, prefixo
  ("mais de", "até", "cerca de"), rótulo nos três idiomas, origem e fonte.
  Ver a prévia antes de salvar: é como o site escreve.
- **Produção:** tipo, título (como foi publicado), veículo, situação, data,
  link, logo (parcerias) e nota.

O supervisor do projeto, na página do projeto no portal, vê o cartão **No
site** e acrescenta números e produção como rascunho; só a gestão publica.
Item no ar não se edita pelo supervisor (o banco recusa com `no_ar`).

Regra para números: **nenhum sem fonte verificável.** Da literatura, o link
para o artigo; do projeto, só o que a equipe mede ou especifica. Na dúvida,
o projeto fica sem número, como Gaia, Zéfiro e Aurora hoje.

## Hero

A home abre com uma sequência de clipes (gerados por IA, sem pacientes reais)
que passam por um shader: o vídeo desfocado vira fundo, mapeado na família de
cor do clipe, e por cima corre uma grade de glifos em **Obel Mono** (`N R O`,
`U F M G`, `1 3 6` e sinais). Cada visita mostra três clipes, os que a pessoa
ainda não viu primeiro, e fecha com o símbolo da marca desenhado pelo mesmo
efeito. A tomografia (9A, 9B) e as células (13) passam sempre juntas.

| Arquivo | O que é |
|---|---|
| `hero/hero.js` | O efeito, a sequência, o painel de olhar do clipe 06, o hud e a pausa |
| `hero/hero.css` | Layout do hero, a fonte e o hud |
| `hero/obel/` | Obel Mono (SIL OFL 1.1, licença junto) |
| `hero/posters/` | Primeiro quadro de cada clipe, 480×270. O primeiro desenho já sai com o efeito |
| `scripts/hero-midia.sh` | Gera vídeos e pôsteres a partir dos masters |

**Hero da home (dez. 2026): quadros em 2K, sem WebGL.** A home não carrega mais
`hero/hero.js`. Cada cena é um quadro nítido de 2560 px (`media/hero/v3/<id>.webp`,
mais `<id>-m.webp` de 1280 px para telas pequenas, 3.2 MB os 12 arquivos) que se
aproxima devagar a partir do assunto (só escala, então a borda nunca aparece). Os
clipes de 854 px, a origem da baixa qualidade, ficam atrás só como textura: muito
desfocados e escuros (`.hv-tx`), em `media/hero/v2/<id>.webm` e `.mp4` (960 px, sem
áudio). A esquerda escura do quadro se dissolve nessa textura (`m` em `HV_FOCO`). A
cena 10 (microscópio, com o rosto de um membro da equipe) está fora do hero até o uso ser autorizado; para voltar, recolocar `10` em `HV_CLIPES` e `HV_FOCO`, e `10.webp` e `10-m.webp` em `media/hero/v3/` (estão no histórico do git). As cenas 13 (células), 09b (TC), 04b (prótese e braço)
e 07 (respiração) não têm quadro em 2K: usam só o clipe, com um desfoque forte já gravado no
arquivo (`media/hero/v2/<id>`, 768 px, 45 a 100 KB), então não há filtro em tempo real. No
celular o clipe de textura atrás dos quadros não carrega (desfoque sobre vídeo pesa lá), e
sem movimento ou com economia de dados só entram as cenas com quadro. ND-01: cada camada tem
o tamanho da própria imagem (eram 11 camadas de 1280x2480 px), e o filtro do grupo só existe no desktop. Os quadros foram refeitos a partir do
primeiro quadro de cada clipe e depois passaram por um acabamento fotográfico (textura de
pele e tecido, micro contraste, halação, aberração cromática e grão de filme) para não
parecerem lisos demais; refaça do mesmo jeito se uma cena entrar (referência
de imagem, 2K, mesma composição). A cena troca a cada 7,5 s, e com movimento
reduzido fica parada no primeiro quadro. O enquadramento (escala e deslocamento em
JS, `HV_FOCO`) leva o assunto ao mesmo ponto em todas as cenas. `?clipe=05` fixa a
primeira. O login do SOMA usa o 05 daqui, por `https://neurodynamics.dev/media/hero/v2/`.

Só as pastas `media/hero/v2/` e `media/hero/v3/` entram no git; o resto de `media/`
(masters e a v1 do hero em WebGL) continua ignorado.

Testar local: rode `scripts/hero-midia.sh <pasta-dos-masters>`, sirva a raiz
(`python3 -m http.server`) e abra `http://localhost:8000/`. `?hero=06,09b` força uma sequência para revisar clipes.

Desempenho: o efeito roda em três passadas (o fundo difuso numa textura de um terço
da resolução, uma conta por célula da grade, e por pixel só a montagem), com teto de
4,2 milhões de pixels. Se os quadros ficarem lentos por 2 s, a densidade de pixels
desce sozinha. Perder o contexto do WebGL leva ao fundo estático, sem erro.

Acessibilidade: com `prefers-reduced-motion` o hero abre parado, só com o
pôster, e nenhum vídeo é baixado até a pessoa apertar play. O botão de pausa
para tudo; o hero também para quando sai da tela ou a aba fica oculta. Sem
WebGL2, o fundo antigo do site aparece no lugar.

## Marca de projeto

`marca-projeto/marca.js` e `marca.css` desenham a marca de cada projeto: uma malha
3x3 de figuras, PROJETO em Synapse e o nome em Archivo. O desenho de cada projeto
fica em `DESENHOS`; projeto sem desenho ganha um estável, tirado do slug.
`NDMarca.icone(slug)` devolve só a malha; `NDMarca.assinatura(p, { tamanho })`, a
assinatura inteira (`p`, `m`, `g`, `xg`, `pg`).

## Animações

Cada animação é uma página em `anim/<nome>.html` que o site embute num
`iframe` (`anim/<nome>.html?lang=pt`). Hoje: `opalina`, `orion`, `calima`,
`nebula`, `equio`, `aurora`, `gaia` e `zefiro`. A escolha é feita no portal;
um projeto sem animação mostra o placeholder técnico.

- **3D** (Opalina, Órion, Calima, Nebula, Équio, Aurora): three.js 0.185.1 do
  jsDelivr e o modelo humano `anim/modelo/humano.glb`. Eletrodos, correntes e
  EEG são pintados no próprio modelo; os rótulos usam Archivo, como o site.
- **2D** (Gaia, Zéfiro): `anim/cena2d.js`, canvas puro, no mesmo traço.
- `anim/anim.js` é comum a todas: lê `?lang` (pt, en, fr), traz os rótulos
  traduzidos, o botão de pausa (que respeita `prefers-reduced-motion`) e avisa
  a altura à página (`postMessage({ nd:'anim', h })`), que ajusta o palco.
- `?poster=1&t=<segundos>` congela a cena sem rótulos: é o que gera os
  pôsteres de `anim/posters/`, usados no cartão do índice e no fundo do palco
  enquanto a animação carrega. Ao mudar uma animação, gere de novo:

```sh
python3 -m http.server 8766 -d . &
node scripts/posteres.mjs nebula        # sem nome: todas
```

Animação nova segue o mesmo caminho: copiar a mais próxima, trocar a cena,
acrescentar o nome em `ANIMACOES` (`index.html`), em `SITE_ANIMACOES`
(`membro/mod-site.js`), na lista da restrição de `site_projetos.animacao`
(migração nova no SOMA) e em `QUADROS` (`scripts/posteres.mjs`).

## Imprensa

A seção **In the press**, em destaque na página inicial (logo depois do propósito), tem duas partes: o carrossel
de vídeos (`PRESS_VIDEOS`) e, embaixo dele, as matérias escritas em cartões
menores (`PRESS_ARTICLES`). Cada lista funciona sozinha — se uma estiver
vazia, só a outra aparece; vazias as duas, a seção inteira some da página.

### Onde se edita: no portal, não aqui

Desde a migração **23.0** (`membro/db/v23_studio.sql`), a lista que vale mora
no banco, na tabela `site_imprensa`, e é editada no portal do membro, em
**Studio › Configurações › Imprensa do site**: acrescentar um vídeo é colar o
link do YouTube (o portal tira o id), pôr o veículo e o ano; a ordem de lá é a
ordem do carrossel; o olho tira do site sem apagar. Editam a gestão do Studio
(admin e o grupo aprovador) e, como no painel do site, `admin` e `pessoal`.

O site lê a lista por `site_imprensa_publico()`, com a chave anon, depois de
desenhar a página. Se o banco não responder (ou a 23.0 ainda não tiver sido
aplicada), ficam os blocos `PRESS_VIDEOS` e `PRESS_ARTICLES` do `index.html` —
que agora são só a **reserva**. A página *A NeuroDynamics* do site do processo
seletivo lê a mesma lista: acabou o "ao acrescentar um, atualize os dois".

O que está abaixo continua valendo para os campos — a diferença é onde se
preenche.

### O carrossel

O carrossel toca um clipe
por vez, começa **mudo** (única forma de autoplay que os navegadores
permitem), passa sozinho para o próximo quando o vídeo acaba e volta ao
primeiro no fim da lista. Ele pausa quando sai da tela — para não gastar
banda de quem não está olhando — e não toca sozinho para quem usa
`prefers-reduced-motion`; nesse caso aparece um botão de play. O botão de
som liga o áudio (a partir daí ele continua ligado nos próximos clipes),
e as setas e a régua de baixo escolhem o clipe na mão.

A lista fica no topo do `<script>` de `index.html`, no mesmo lugar de
`PARTNERS`, e a ordem dela é a ordem do carrossel.

O `title` é opcional: **sem ele, o veículo vira o rótulo do clipe** e o ano
fica na linha de baixo — que é como as reportagens de TV estão hoje ("Jornal
Nacional · 2026"). Quando o clipe é nosso ou tem nome próprio, aí sim vale
preencher o `title` e deixar o veículo no `outlet`.

### Hospedagem: YouTube

Ficou decidido que os vídeos ficam no **YouTube** — sem custo, sem limite de
banda, com qualidade adaptativa, e é o caminho que não depende de nós
mantermos servidor de mídia no ar. Cada item da lista é assim:

```js
{ title:'Reportagem sobre a Calima',   // aparece no site
  outlet:'TV UFMG', date:'2025',       // opcionais
  youtube:'dQw4w9WgXcQ',               // só o id, não a URL inteira
  href:'https://ufmg.br/...' }         // opcional: vira o botão "Source"
```

Para achar o id, abra o vídeo no YouTube e pegue o que vem depois de
`watch?v=` (ou depois de `youtu.be/`), jogando fora tudo a partir do `&`:

```
https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=42s   ->  dQw4w9WgXcQ
https://youtu.be/dQw4w9WgXcQ                        ->  dQw4w9WgXcQ
```

Ao subir cada vídeo, duas coisas importam:

- **Visibilidade "não listado" funciona** — o vídeo não aparece na busca do
  YouTube, mas embute normalmente no site. Visibilidade "privado" **não**
  embute; o player mostra erro e o carrossel pula o clipe.
- **Deixe a incorporação permitida** (é o padrão). Em *Conteúdo → Editar →
  Mostrar mais → Licença*, a opção "Permitir incorporação" precisa estar
  marcada, senão o vídeo só toca dentro do YouTube.

O player usa `youtube-nocookie.com`, carrega a API do YouTube só quando
existe algum vídeo na lista, monta **um único** player para o carrossel
inteiro (trocar de clipe não remonta o iframe) e pula sozinho o clipe que
não carregar. A ordem da lista é a ordem do carrossel.

Se um dia algum vídeo tiver de ser hospedado por nós — corte bruto, algo que
não pode ir para o YouTube — o mesmo carrossel aceita arquivo direto no
lugar do `youtube:`, e os dois tipos convivem na mesma lista:

```js
{ title:'…', outlet:'…', date:'2024',
  src:'https://media.neurodynamics.dev/press/clip.mp4',
  poster:'https://media.neurodynamics.dev/press/clip.jpg' }
```

Nesse caso o arquivo **não** vai neste repositório (incha o histórico do git
para sempre, e o GitHub Pages não serve Git LFS — entrega o ponteiro, não o
vídeo). As opções são **Cloudflare R2** com domínio próprio, tipo
`media.neurodynamics.dev` — 10 GB grátis, egress zero, e o DNS já está no
Cloudflare — ou o **Supabase Storage** em bucket público, mais rápido de
montar porque o projeto já existe, mas com 1 GB de arquivos e 5 GB de
tráfego por mês no plano free. Prepare o MP4 com H.264 + AAC e
`+faststart`, que é o que deixa o vídeo começar antes de baixar inteiro:

```sh
ffmpeg -i original.mov -vf "scale='min(1280,iw)':-2" \
       -c:v libx264 -crf 23 -preset slow -c:a aac -b:a 128k \
       -movflags +faststart tv-ufmg-2025.mp4

ffmpeg -i tv-ufmg-2025.mp4 -ss 2 -frames:v 1 tv-ufmg-2025.jpg   # poster
```

720p é suficiente para o tamanho em que o vídeo aparece na página, e vale
cortar a reportagem no trecho que interessa — quem entra na página não vai
ver oito minutos de telejornal. Isso vale para o YouTube também.

### As matérias escritas

Embaixo do carrossel, sob o rótulo *Also written about*, entram os cartões
de `PRESS_ARTICLES` — um por matéria publicada em texto:

```js
{ title:'Tecnologia desenvolvida pela UFMG leva atleta paraplégico…',
  outlet:'Globo Esporte', date:'2024',
  href:'https://ge.globo.com/mg/noticia/2024/10/21/…' }
```

O título vai **na língua em que a matéria foi publicada** — é o título dela,
não texto nosso; por isso os que estão lá hoje estão em português, no meio
de uma página em inglês. O cartão inteiro é o link, que abre em outra aba.

### Direitos

Uma reportagem é obra do veículo que a produziu. Se o próprio veículo já
publicou a matéria no canal dele, o caminho limpo é apontar o `youtube:`
para **esse** vídeo, com o `href:` levando à matéria — assim ninguém
republica nada. Subir a reportagem em canal nosso é republicação, e essa
pede autorização do veículo.

## Como publicar

Este repositório é o do site: o GitHub Pages publica a branch `main` a
partir da raiz, e o `CNAME` fixa o domínio `neurodynamics.dev`. No
Cloudflare, o apex e o `www` apontam para o GitHub Pages (CNAME para
`neurodynamics-dev.github.io`, achatado pelo Cloudflare, ou os registros
`A`/`AAAA` do Pages).

## Segurança

O site usa apenas a chave `anon` do Supabase e lê o banco exclusivamente
pelas funções `security definer` (`site_projetos_publico` e
`site_projeto_publico`), que devolvem só o que está publicado. As tabelas
`site_projetos`, `site_projeto_numeros` e `site_projeto_saidas` não têm
política para `anon`; a escrita exige login no SOMA e papel `admin` ou
`pessoal` (ou ser supervisor do projeto vinculado, só em rascunho). A regra
mora no banco, não na interface. Os textos vindos do banco entram na página
sempre escapados; links só `https://`.
