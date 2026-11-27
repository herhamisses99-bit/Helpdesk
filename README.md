# SOS Chamados

Sistema de chamados de TI para escolas. Só precisa do Node.js 18 ou mais novo (https://nodejs.org). Não tem `npm install`.

## Como rodar
1. Na pasta do projeto: `node server.js` (Windows: dois cliques em `iniciar.bat`; Mac/Linux: `./iniciar.sh`).
2. Abra **http://localhost:3000**. Não abra os `.html` direto nem use Live Server.
3. Na **primeira execução** o terminal mostra o e-mail e a senha da equipe de TI. Anote: a senha não aparece de novo.

## Como usar
- Alunos, professores e funcionários criam conta em **Entrar** e só veem os próprios chamados. Podem mandar mensagens, cancelar (chamado aberto) e reabrir (chamado resolvido, explicando o motivo).
- A equipe de TI vê tudo em **Painel de chamados**: assume chamados, muda status e urgência, registra notas (obrigatória ao resolver) e exporta a planilha CSV.
- Prazos (SLA) contam em **horas úteis** (seg a sex, 7h às 18h, fuso de São Paulo).
- Todo mundo pode trocar a senha em **Minha conta**.

## Bot SOS
Ao registrar um chamado, o **Bot SOS** responde na hora que recebeu o pedido, que a equipe de TI já foi avisada, que vão resolver e qual é o prazo previsto. A mensagem também fica registrada no histórico do chamado.

## Armazenamento de dados (contas de login e chamados)
- **JSON (padrão):** `data/db.json`, com cópia automática em `db.bak.json`. Funciona em qualquer Node 18+.
- **SQLite:** um banco de verdade em `data/sos.db` (tabelas `usuarios`, `chamados` e `historico`). Exige Node 22.13 ou mais novo. Para ligar:
  - Mac/Linux: `ARMAZENAMENTO=sqlite node server.js`
  - Windows (cmd): `set ARMAZENAMENTO=sqlite` e depois `node server.js`
  - Na primeira vez, os dados do `db.json` (se existirem) são importados sozinhos. Depois disso o `db.json` deixa de ser usado.
  - O terminal mostra qual modo está ativo ao iniciar. Use sempre o mesmo modo, e o mesmo `ARMAZENAMENTO` ao rodar `node ti.js`.
- Em ambos os modos as senhas são guardadas só como hash, e o segredo das sessões fica em `data/segredo.key`.

## Equipe de TI: criar conta ou recuperar senha
Pare o servidor e rode: `node ti.js email@escola.com "Nome" [senha]`. Se omitir a senha, uma é gerada. Funciona para criar um novo técnico ou redefinir a senha de um existente. Nada é apagado.

## Ajustes
- Nome da escola, categorias, setores e prazos: objeto `CFG` no começo do `server.js` (o site lê tudo de lá).
- Variáveis: `PORT=8080`, `TI_EMAIL=ti@suaescola.com.br` (só na primeira execução), `ESCOLA_NOME="Minha Escola"`, `DATA_DIR=/caminho` (onde ficam os dados).
- **Faça backup da pasta `data/` inteira** (dados e `segredo.key`).
- Dados de versões anteriores são migrados sozinhos.

## Publicar na internet
O Node não faz HTTPS sozinho. Coloque o servidor atrás de um proxy com certificado (Caddy ou nginx) e inicie com `HTTPS=1 TRUST_PROXY=1 node server.js` (liga cookie `Secure`, HSTS e lê o IP real para os limites de tentativas).

## Testes
`npm test` sobe servidores temporários e confere login, permissões, regras dos chamados, o Bot SOS, limites de segurança e o modo SQLite (se o Node for 22.13+).
