# Help Desk Escolar

## 1. Sobre o projeto

O Help Desk Escolar é uma aplicação web desenvolvida para facilitar o registro, a consulta e o gerenciamento de solicitações de suporte dentro do ambiente escolar.

O sistema permite que alunos, professores e funcionários registrem chamados, acompanhem seu andamento e consultem solicitações. O perfil de Gestão / Técnico de TI possui acesso ao gerenciamento dos chamados e à atualização de seus status.

**Aplicação:** [https://herhamisses99-bit.github.io/Helpdesk/](https://www.google.com/search?q=https://herhamisses99-bit.github.io/Helpdesk/)

## 2. Integrantes

* Rhamisses
* Murilo
* Lucas

## 3. Objetivos

* Facilitar a comunicação entre a comunidade escolar e a equipe de suporte.
* Organizar solicitações em um único sistema.
* Permitir o acompanhamento dos chamados.
* Controlar o andamento das solicitações.
* Aplicar conhecimentos de desenvolvimento web, organização de dados e segurança.

## 4. Tecnologias utilizadas

* HTML5: estrutura das páginas e interface estilo aplicativo.
* CSS3: estilização, tema escuro e responsividade.
* JavaScript: funcionalidades, interações e regras da aplicação.
* Camada de dados (`storage.js`) e persistência no navegador: gerenciamento de contas, sessões e chamados.
* Git e GitHub: versionamento, colaboração e commits individuais de todos os integrantes.
* GitHub Pages: publicação na web.

## 5. Funcionalidades

### Cadastro e autenticação

* Criação de contas.
* Login de usuários.
* Identificação de perfis.
* Encerramento de sessão.

### Registro de chamados

* Cadastro de solicitações.
* Preenchimento de informações sobre o problema (local/setor, categoria, urgência e descrição).
* Seleção de categoria e prioridade.
* Descrição do problema.
* Feedback interativo ao registrar o chamado.

### Consulta e gerenciamento

* Visualização de chamados.
* Filtragem e organização de solicitações.
* Atualização do andamento pelo perfil de Gestão / Técnico de TI.
* Controle de permissões conforme o tipo de usuário.

### Perfis de acesso

**Aluno:** pode registrar e consultar seus chamados.

**Professor / Funcionário:** pode registrar e consultar seus chamados.

**Gestão / Técnico de TI:** possui acesso ao gerenciamento dos chamados e à atualização dos status.

Os status utilizados são:

* Aberto.
* Em andamento.
* Resolvido.
* Cancelado.

## 6. Melhorias implementadas

### 6.1. Contadores de chamados por status (Básico)

Foi implementado um painel no topo da listagem que apresenta em tempo real a quantidade de chamados:

* Total de chamados.
* Chamados abertos.
* Chamados em andamento.
* Chamados resolvidos.

O objetivo é facilitar o acompanhamento das solicitações e oferecer uma visão geral rápida do sistema.

### 6.2. Pesquisa de chamados e filtro combinado (Intermediário)

Foi implementado um campo de pesquisa por texto que permite localizar solicitações por:

* Nome do solicitante.
* Local ou setor.
* Categoria.
* Descrição.

A pesquisa pode ser utilizada em conjunto com o filtro de status (e urgência), refinando os resultados na tela.

## 7. Segurança

Uma das correções obrigatórias é substituir a utilização inadequada de `innerHTML` na exibição de conteúdo fornecido pelos usuários por `textContent`.

Essa alteração evita que textos inseridos pelos usuários sejam interpretados diretamente como código HTML (prevenção contra XSS).

Também é previsto o teste com a entrada:

`<b>teste</b>`

**Resultado esperado:** o sistema deve apresentar o texto literalmente, sem interpretar a marcação HTML.

Boas práticas de segurança também orientam que dados sensíveis ou regras críticas não fiquem expostos de forma insegura no cliente, mantendo validações e permissões bem definidas.

## 8. Arquitetura do sistema

O projeto segue a separação entre a camada de dados e a camada de interface.

O funcionamento ocorre da seguinte maneira:

1. O usuário acessa a aplicação pelo navegador (via Live Server ou GitHub Pages).
2. A interface gerencia telas, navegação estilo app, formulários e exibição segura dos dados.
3. A camada de dados (`storage.js`) centraliza o armazenamento e as operações sobre os registros.
4. As melhorias operam de forma modularizada sobre os dados e refletem na interface.

**Observação:** quando o armazenamento ocorre no navegador de cada usuário, os dados ficam locais; para que os chamados apareçam de forma centralizada em outro computador, é necessária uma arquitetura com servidor, API e banco de dados.

## 9. Casos de uso

### Caso 1: Cadastro de usuário

**Ator:** usuário.

**Objetivo:** criar uma conta para acessar o sistema.

**Fluxo:**

1. O usuário acessa a tela de cadastro.
2. Informa os dados solicitados.
3. Confirma o cadastro.
4. O sistema realiza o registro.

**Resultado esperado:** usuário cadastrado.

### Caso 2: Registrar chamado

**Ator:** aluno, professor ou funcionário.

**Objetivo:** registrar uma solicitação de suporte.

**Fluxo:**

1. O usuário acessa a área de registro.
2. Preenche as informações do chamado.
3. Seleciona categoria e prioridade.
4. Adiciona uma descrição.
5. Envia o formulário.

**Resultado esperado:** chamado armazenado com status inicial aberto.

### Caso 3: Consultar e gerenciar chamados

**Ator:** usuário autenticado / Gestão / Técnico de TI.

**Objetivo:** consultar solicitações registradas e acompanhar ou atualizar seu andamento.

**Fluxo:**

1. O usuário acessa a listagem.
2. Visualiza os chamados disponíveis conforme suas permissões.
3. Aplica filtros ou interage com as melhorias disponíveis.
4. O perfil de Gestão / Técnico de TI atualiza o status quando necessário.

**Resultado esperado:** listagem e status atualizados conforme as ações realizadas.

### Caso 4: Consultar contadores por status (Melhoria 1 — Básico)

**Ator:** usuário autenticado / Gestão / Técnico de TI.

**Objetivo:** acompanhar a quantidade de chamados por situação no painel superior.

**Fluxo:**

1. O usuário acessa a listagem de chamados.
2. O sistema contabiliza os chamados por status e o total geral.
3. Os valores são exibidos e atualizados quando novos chamados entram ou mudam de status.

**Resultado esperado:** contadores exibindo os totais corretos em tempo real.

### Caso 5: Pesquisar chamados com filtro combinado (Melhoria 2 — Intermediário)

**Ator:** usuário autenticado / Gestão / Técnico de TI.

**Objetivo:** encontrar chamados específicos combinando busca por texto e filtro de status.

**Fluxo:**

1. O usuário digita um termo na busca (nome, setor, categoria ou descrição).
2. Seleciona um status no filtro (opcionalmente combinado com a busca).
3. O sistema filtra os registros conforme os critérios escolhidos.

**Resultado esperado:** lista atualizada apenas com os chamados que atendem à busca e ao filtro.

## 10. Plano de testes

Os seguintes cenários foram definidos para verificar o funcionamento da aplicação.

| Teste | Procedimento | Resultado esperado |
| --- | --- | --- |
| Cadastro | Criar uma conta | Conta registrada |
| Login | Entrar com uma conta válida | Acesso permitido |
| Registro | Cadastrar um chamado | Chamado salvo |
| Consulta | Visualizar chamados na lista | Dados exibidos corretamente |
| Gestão | Acessar com perfil de Gestão / TI | Controles disponíveis |
| Permissões | Acessar com perfil de aluno ou professor | Sem permissão para alterar status de gestão |
| Logout | Encerrar sessão | Retorno à tela de login |
| Segurança | Inserir `<b>teste</b>` na descrição | Texto exibido literalmente |
| Contadores | Criar ou alterar status de chamados | Números do painel atualizados |
| Pesquisa e filtro | Buscar por termo e filtrar por status | Resultados correspondentes exibidos |

Os resultados práticos devem ser registrados após a execução dos testes.

## 11. Teste cruzado entre grupos

A atividade de teste cruzado foi organizada entre o **Grupo da Ana Lívia**, como grupo avaliador, e o grupo composto por **Rhamisses, Murilo e Lucas**, como grupo avaliado.

**Grupo avaliador:** Grupo da Ana Lívia.

**Grupo avaliado:** Rhamisses, Murilo e Lucas.

**Sistema avaliado:** Help Desk Escolar.

Os pontos considerados na avaliação são:

* Acesso e navegação pelo sistema.
* Cadastro e registro de chamados.
* Consulta das solicitações.
* Funcionamento das melhorias (contadores e pesquisa/filtro combinado).
* Facilidade de utilização.

Os problemas identificados e as sugestões de melhoria devem ser registrados em Issues no GitHub, juntamente com as correções realizadas.

## 12. Desenvolvimento do projeto

O desenvolvimento do Help Desk Escolar está sendo conduzido em etapas, com commits de todos os integrantes e registro no diário de bordo.

Durante o processo, estão sendo trabalhados:

* Organização dos arquivos e do repositório.
* Planejamento e casos de uso.
* Implementação dos contadores por status e da pesquisa/filtro combinado.
* Testes internos e rodada de testes com o grupo da Ana Lívia.
* Correções de issues e substituição de `innerHTML` por `textContent`.
* Publicação no GitHub Pages e documentação final.

## 13. Retrospectiva

### O que deu certo?

A organização em etapas, a divisão de tarefas entre Rhamisses, Murilo e Lucas e a clareza nos requisitos ajudaram a estruturar o projeto com mais segurança.

### O que ficou travado e como foi resolvido?

Os pontos de bloqueio encontrados durante o desenvolvimento e os testes estão sendo tratados com revisão de código, testes passo a passo e ajustes incrementais.

### O que faríamos diferente?

Manter o registro contínuo no diário de bordo, validar as funções de dados desde cedo e distribuir os commits de forma equilibrada entre os integrantes ao longo das aulas.

### Como permitir o acesso aos dados em outro computador?

Para permitir que os dados sejam acessados de diferentes computadores, é necessário utilizar uma arquitetura com aplicação cliente, servidor e banco de dados centralizado.

O navegador acessa a aplicação, que se comunica com uma API ou serviço backend. Esse serviço realiza as operações no banco de dados e devolve as informações ao usuário.

## 14. Publicação

A aplicação será publicada por meio do GitHub Pages.

**Aplicação:** [https://herhamisses99-bit.github.io/Helpdesk/](https://www.google.com/search?q=https://herhamisses99-bit.github.io/Helpdesk/)

**Repositório:** [https://github.com/herhamisses99-bit/Helpdesk](https://www.google.com/search?q=https://github.com/herhamisses99-bit/Helpdesk)

## 15. Considerações finais

O desenvolvimento do Help Desk Escolar permite aplicar na prática conhecimentos de HTML, CSS, JavaScript, organização de dados, controle de acesso, segurança contra XSS e versionamento colaborativo no GitHub.

As melhorias implementadas — junto à troca de testes com o grupo da Ana Lívia — reforçam a qualidade do sistema e a organização do trabalho em equipe.
