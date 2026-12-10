"use strict";

const STORAGE_KEYS = { SESSAO: "helpdesk_sessao_v1", CHAMADOS: "helpdesk_chamados_v1" };

function lerJSON(chave, fallback) {
    try {
        const bruto = localStorage.getItem(chave);
        return bruto ? JSON.parse(bruto) : fallback;
    } catch (erro) {
        console.error("Erro ao ler dados locais:", erro);
        return fallback;
    }
}
function gravarJSON(chave, valor) {
    try { localStorage.setItem(chave, JSON.stringify(valor)); }
    catch (_) { throw new Error("Não foi possível salvar. Verifique o espaço disponível no navegador."); }
}
function obterSessao() { return lerJSON(STORAGE_KEYS.SESSAO, null); }
function salvarSessao({ perfil, nome, email }) {
    const sessao = {
        perfil: perfil === "Gestão Escolar" ? "Gestão Escolar" : "Professor",
        nome: String(nome || "").trim(),
        email: String(email || "").trim().toLowerCase(),
        autenticadoEm: new Date().toISOString()
    };
    if (!sessao.nome || !sessao.email) throw new Error("Preencha nome e e-mail.");
    gravarJSON(STORAGE_KEYS.SESSAO, sessao);
    return sessao;
}
function limparSessao() { localStorage.removeItem(STORAGE_KEYS.SESSAO); }
function listarChamados() {
    const lista = lerJSON(STORAGE_KEYS.CHAMADOS, []);
    return Array.isArray(lista) ? lista : [];
}
function salvarChamados(lista) { gravarJSON(STORAGE_KEYS.CHAMADOS, Array.isArray(lista) ? lista : []); }

function criarChamado({ solicitante, prioridade, descricao, autorEmail, autorPerfil }) {
    const nome = String(solicitante || "").trim();
    const texto = String(descricao || "").trim();
    if (!nome) throw new Error("Informe o nome do solicitante ou local.");
    if (!texto) throw new Error("Descreva o problema encontrado.");
    if (!["Baixa", "Média", "Alta"].includes(prioridade)) throw new Error("Selecione uma prioridade válida.");
    const lista = listarChamados();
    const agora = new Date().toISOString();
    const maiorId = lista.reduce((maior, item) => Math.max(maior, Number(item.id) || 0), 0);
    const novo = {
        id: Math.max(Date.now(), maiorId + 1), solicitante: nome, prioridade, descricao: texto,
        status: "Aberto", autorEmail: String(autorEmail || "").trim().toLowerCase(),
        autorPerfil: autorPerfil || "Professor", criadoEm: agora, atualizadoEm: agora
    };
    lista.unshift(novo);
    salvarChamados(lista);
    return novo;
}
function atualizarChamado(id, alteracoes) {
    const lista = listarChamados();
    const indice = lista.findIndex((item) => Number(item.id) === Number(id));
    if (indice < 0) return null;
    if (!["Aberto", "Em andamento", "Resolvido"].includes(alteracoes.status)) {
        throw new Error("Status inválido.");
    }
    lista[indice] = { ...lista[indice], status: alteracoes.status, atualizadoEm: new Date().toISOString() };
    salvarChamados(lista);
    return lista[indice];
}

/* Melhoria 1 — contador por status (nível básico). */
function obterContadoresChamados(listaBase) {
    const lista = Array.isArray(listaBase) ? listaBase : listarChamados();
    return {
        total: lista.length,
        abertos: lista.filter((c) => c.status === "Aberto").length,
        emAndamento: lista.filter((c) => c.status === "Em andamento").length,
        resolvidos: lista.filter((c) => c.status === "Resolvido").length
    };
}

/* Melhoria 2 — busca textual no solicitante e na descrição (nível intermediário). */
function filtrarEOrdenarChamados({ status = "Todos", busca = "" } = {}, listaBase) {
    const lista = Array.isArray(listaBase) ? listaBase : listarChamados();
    const termo = String(busca || "").trim().toLocaleLowerCase("pt-BR");
    return lista.filter((c) => {
        const statusOk = status === "Todos" || c.status === status;
        const textoOk = !termo ||
            String(c.solicitante || "").toLocaleLowerCase("pt-BR").includes(termo) ||
            String(c.descricao || "").toLocaleLowerCase("pt-BR").includes(termo);
        return statusOk && textoOk;
    }).sort((a, b) => new Date(b.criadoEm) - new Date(a.criadoEm));
}
