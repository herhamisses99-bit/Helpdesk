# Help Desk Escolar — versão final

Aplicativo web para abertura e acompanhamento de chamados de suporte técnico escolar. O projeto usa HTML, CSS e JavaScript, com persistência no `localStorage` do navegador.

## Integrantes
- [Nome do integrante 1]
- [Nome do integrante 2]
- [Nome do integrante 3]
- [Nome do integrante 4]

## Publicação
- GitHub Pages: [cole aqui o link publicado]

## Funcionalidades do projeto
- Abertura de chamados com solicitante, prioridade e descrição.
- Listagem dos chamados registrados neste navegador.
- Filtro original por status: todos, abertos, em andamento e resolvidos.
- Alteração do status pelo perfil Gestão Escolar.
- **Melhoria 1 — Contador por status (básica):** total e quantidade por status, atualizados após mudanças.
- **Melhoria 2 — Busca por texto (intermediária):** pesquisa pelo nome do solicitante ou pela descrição, combinada com o filtro de status.
- Proteção contra XSS: os dados digitados são inseridos na página com `textContent` e elementos DOM, nunca interpretados como HTML.
- PWA: manifest e service worker para instalação e carregamento dos arquivos principais sem conexão após o primeiro acesso.

## Tecnologias
HTML5, CSS3 responsivo, JavaScript (ES6+), `localStorage`, Web App Manifest e Service Worker.

## Como executar
1. Abra esta pasta no VS Code.
2. Inicie um servidor local, por exemplo, a extensão Live Server.
3. Acesse `index.html`.
4. Na tela de entrada, informe nome, e-mail válido e senha com pelo menos 6 caracteres. O formulário é uma identificação de demonstração: não existe autenticação real nem servidor de contas.
5. Para testar o perfil Gestão Escolar, selecione esse perfil e use o código de demonstração `GESTAO2026`.

## Estrutura
- `index.html`: estrutura das telas.
- `style.css`: estilos e responsividade.
- `storage.js`: leitura, gravação, criação, atualização, contadores e busca dos dados.
- `app.js`: eventos e interface; não acessa `localStorage` diretamente.
- `manifest.json` e `sw.js`: recursos PWA.
- `docs/casos-de-uso.md`: casos de uso pedidos no enunciado.
- `docs/diario-bordo.md`: modelo para registrar as oito aulas e a retrospectiva.
- `docs/relatorio-de-testes.md`: roteiro e espaço para registrar os testes entre grupos.

## Persistência e limitações
Os chamados ficam no `localStorage` do navegador e do dispositivo em que foram criados. Portanto, não são compartilhados automaticamente entre computadores ou usuários. Para isso, seria necessário um servidor, uma API e um banco de dados centralizado. O código de acesso de demonstração também fica no JavaScript do navegador e não deve ser considerado uma proteção real.

O modo offline do PWA funciona depois que o app é carregado uma primeira vez em um endereço seguro (HTTPS, como GitHub Pages, ou `localhost`). Os dados permanecem locais.

## Publicar no GitHub Pages
1. Envie todos os arquivos ao repositório.
2. No GitHub, abra **Settings → Pages**.
3. Em **Build and deployment**, escolha a branch principal e a pasta `/ (root)`.
4. Salve, aguarde a publicação e copie o endereço gerado para a seção Publicação acima.

## Versionamento
Cada integrante deve fazer seus próprios commits, com mensagens que descrevam a alteração. Exemplo: `Adiciona busca por texto na listagem`. Antes de começar, use `git pull`; ao terminar, `git status`, `git add .`, `git commit -m "mensagem"` e `git push`.

## Testes
Siga o roteiro em `docs/relatorio-de-testes.md`. Registre os resultados reais; não marque testes como aprovados sem executá-los.
