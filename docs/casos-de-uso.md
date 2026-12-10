# Casos de uso — Help Desk Escolar

## UC01 — Identificar-se no aplicativo
**Ator:** Professor ou Gestão Escolar.  
**Pré-condição:** Aplicativo aberto no navegador.  
**Fluxo principal:**
1. O usuário seleciona o perfil.
2. Informa nome, e-mail e senha de demonstração.
3. Se escolher Gestão Escolar, informa também o código de demonstração.
4. O aplicativo valida os campos e abre a tela principal.
**Pós-condição:** A sessão de demonstração fica registrada no navegador.

## UC02 — Cadastrar chamado
**Ator:** Professor.  
**Pré-condição:** Usuário identificado no perfil Professor.  
**Fluxo principal:**
1. Acessa a aba Abrir Chamado.
2. Informa solicitante/local, prioridade e descrição.
3. Seleciona Registrar Chamado.
4. O sistema valida os campos, gera um identificador e grava o chamado.
5. O chamado recebe status inicial Aberto.
**Exceção:** Se algum campo obrigatório estiver vazio ou a prioridade for inválida, o sistema mostra uma mensagem e não grava o chamado.

## UC03 — Listar e filtrar chamados
**Ator:** Professor ou Gestão Escolar.  
**Fluxo principal:**
1. Acessa Ver Chamados.
2. Visualiza os chamados registrados neste navegador.
3. Seleciona Todos, Abertos, Em Andamento ou Resolvido.
4. A lista mostra apenas os chamados correspondentes ao status escolhido.
**Alternativa:** Se não houver resultados, aparece a mensagem de lista vazia.

## UC04 — Alterar status de chamado
**Ator:** Gestão Escolar.  
**Pré-condição:** Há pelo menos um chamado cadastrado.  
**Fluxo principal:**
1. Acessa Ver Chamados.
2. Localiza o chamado desejado.
3. Altera o seletor de status.
4. O sistema grava o novo status e atualiza os contadores.
**Pós-condição:** O status permanece salvo no navegador após recarregar a página.

## UC05 — Melhoria 1: consultar contador por status
**Ator:** Professor ou Gestão Escolar.  
**Fluxo principal:**
1. Abre a listagem de chamados.
2. Visualiza total, abertos, em andamento e resolvidos.
3. Após uma mudança de status, os números são recalculados com base na lista completa.
**Regra:** Os contadores não devem ser afetados pelo filtro ou pela busca atualmente selecionados.

## UC06 — Melhoria 2: buscar chamado por texto
**Ator:** Professor ou Gestão Escolar.  
**Fluxo principal:**
1. Abre a listagem.
2. Digita uma palavra no campo de busca.
3. O sistema procura o termo no nome do solicitante e na descrição.
4. A lista é atualizada enquanto o usuário digita.
5. A busca pode ser combinada com o filtro de status.
**Alternativa:** Se nenhum chamado corresponder, o sistema apresenta o estado vazio.
