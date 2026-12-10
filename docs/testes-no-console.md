# Teste das funções do `storage.js` no console

O enunciado pede que as funções novas sejam verificadas no console do navegador (F12) antes de serem ligadas à interface. Abra o app com Live Server, entre e execute os exemplos abaixo na aba Console.

> Os exemplos criam dados de teste no `localStorage` deste navegador. Remova-os ao terminar, se desejar.

```js
// 1. Conferir o estado inicial e os contadores.
listarChamados();
obterContadoresChamados();

// 2. Criar exemplos.
const testeA = criarChamado({
  solicitante: "Sala de Informática",
  prioridade: "Alta",
  descricao: "Computador não liga",
  autorEmail: "teste@escola.edu.br",
  autorPerfil: "Professor"
});
const testeB = criarChamado({
  solicitante: "Biblioteca",
  prioridade: "Baixa",
  descricao: "Impressora sem papel",
  autorEmail: "teste@escola.edu.br",
  autorPerfil: "Professor"
});

// 3. Verificar os contadores.
obterContadoresChamados();

// 4. Testar a busca textual.
filtrarEOrdenarChamados({ busca: "computador" });
filtrarEOrdenarChamados({ busca: "termo que não existe" });

// 5. Testar busca combinada ao filtro de status.
filtrarEOrdenarChamados({ status: "Aberto", busca: "sala" });

// 6. Alterar status e conferir atualização dos contadores.
atualizarChamado(testeA.id, { status: "Resolvido" });
obterContadoresChamados();
```

Para limpar somente os dois chamados de teste, execute:

```js
salvarChamados(listarChamados().filter(
  chamado => chamado.id !== testeA.id && chamado.id !== testeB.id
));
```

Depois, recarregue a página e confira se os chamados restantes continuam salvos. Registre no diário os comandos executados e os resultados que você realmente observou.
