# Currículos dos membros (`neurodynamics.dev/cv/`)

Cada pesquisador tem uma página própria, no estilo de um perfil ORCID, mas
hospedada no site: **`neurodynamics.dev/cv/<slug>/`**. O índice de todos fica
em **`neurodynamics.dev/cv/`**. As páginas são claras e simples, de propósito
diferentes do site escuro: fundo branco, preto, cinza e o Synapse só como
marcação (nunca como cor de texto, por contraste).

Os dados vêm do **Lattes** (API pública da busca textual do CNPq) e do
**ORCID** (API pública v3.0). Nada é digitado à mão, além do cargo e do papel
na NeuroDynamics.

## Arquivos

| Caminho | O que é |
|---------|---------|
| `dados/pessoas.json` | **O único arquivo editado à mão:** quem tem currículo, com Lattes, ORCID, GitHub, cargo e papel |
| `dados/<slug>.json` | O currículo gerado (formação, atuação, projetos, produção, patentes, orientações, prêmios, citações) |
| `dados/<slug>.jpg` | A foto do Lattes |
| `dados/indice.json` | O resumo que o índice `cv/` lista |
| `<slug>/index.html` | A página da pessoa, gerada (título, descrição e imagem para compartilhamento) |
| `cv.js`, `cv.css` | O desenho das páginas, em pt, en e fr (o mesmo `nd-lang` do site; `?lang=en` força) |

## Acrescentar uma pessoa ou atualizar

1. Em `dados/pessoas.json`, acrescente um objeto com `slug` (ex.: `maria-souza`),
   `lattes` (os 16 dígitos), `orcid` (opcional), `github` (usuário, opcional), `email` (o da NeuroDynamics, opcional; quando preenchido, substitui o e-mail do Lattes),
   `cargo`, `papel` e `foco` (uma frase sobre a pesquisa) em `pt`/`en`/`fr`, `areas` (lista curada, nos três idiomas, que substitui as áreas do Lattes) e `bioPrimeiro` (expressão regular que acha, em pt e en, o parágrafo da biografia que deve abrir o texto), todos opcionais.
2. Rode, na raiz do repositório:

   ```sh
   node scripts/curriculo.mjs maria-souza   # ou sem argumento, para todos
   ```

3. Faça commit de `cv/` e publique. O script também põe `?v=<hash>` em `cv.js` e `cv.css` nas páginas; depois de mexer nesses dois arquivos, rode-o de novo, senão o Cloudflare continua servindo a versão antiga por horas. Para atualizar quando o Lattes mudar,
   basta rodar o script de novo.

O script precisa só de Node 18+ e de acesso a `busca-cv-lattes-api.cnpq.br` e
`pub.orcid.org`.

## Como os dados são combinados

- A base é o Lattes. O ORCID completa os DOIs que faltam (casando por DOI ou
  pelo título) e acrescenta as obras que só existem lá.
- Títulos em caixa alta viram caixa de frase; nomes de periódico em caixa alta
  viram Título Próprio; autores saem como "Sobrenome, I." com a própria pessoa
  em negrito.
- Pareceres avulsos da gestão ficam no JSON, mas a página não lista; vínculos
  sem cargo e de revisor de periódico também não.
- Os textos (títulos, resumos, projetos) ficam na língua em que foram
  escritos no Lattes; só a biografia tem versão em inglês (a do Lattes).

## Próximo passo possível

O portal (SOMA) já guarda `lattes` e `github` de cada membro (migração
`2.19.2_recadastro_completo.sql`). Dá para gerar o `pessoas.json` a partir de
lá e rodar o script num GitHub Action agendado, para os currículos se
atualizarem sozinhos.
