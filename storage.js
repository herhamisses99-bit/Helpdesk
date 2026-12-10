"use strict";

const KEYS = {
    SESSAO: "helpdesk_sessao_v5",
    CHAMADOS: "helpdesk_chamados_v5"
};

function obterSessao() {
    const raw = localStorage.getItem(KEYS.SESSAO);
    return raw ? JSON.parse(raw) : null;
}

function salvarSessao({ perfil, nome, email }) {
    const sessao = {
        perfil: perfil === "Gestão Escolar" ? "Gestão Escolar" : "Professor",
        nome: String(nome || "").trim(),
        email: String(email || "").trim().toLowerCase()
    };
    localStorage.setItem(KEYS.SESSAO, JSON.stringify(sessao));
    return sessao;
}

function limparSessao() {
    localStorage.removeItem(KEYS.SESSAO);
}

function listarChamadosArmazenados() {
    const raw = localStorage.getItem(KEYS.CHAMADOS);
    return raw ? JSON.parse(raw) : [];
}

function persistirChamados(lista) {
    localStorage.setItem(KEYS.CHAMADOS, JSON.stringify(lista));
}

function criarChamadoRegistro({ solicitante, prioridade, descricao, autorEmail, autorPerfil }) {
    const lista = listarChamadosArmazenados();
    const novo = {
        id: Date.now(),
        solicitante: String(solicitante || "").trim(),
        prioridade: prioridade || "Média",
        descricao: String(descricao || "").trim(),
        status: "Aberto",
        autorEmail: autorEmail || "",
        autorPerfil: autorPerfil || "Professor",
        criadoEm: new Date().toISOString()
    };
    lista.unshift(novo);
    persistirChamados(lista);
    return novo;
}

function atualizarChamadoRegistro(id, dados) {
    const lista = listarChamadosArmazenados();
    const idx = lista.findIndex((item) => item.id === Number(id));
    if (idx === -1) return null;
    lista[idx] = {
        ...lista[idx],
        ...dados
    };
    persistirChamados(lista);
    return lista[idx];
}

function excluirChamadoRegistro(id) {
    const filtrados = listarChamadosArmazenados().filter((item) => item.id !== Number(id));
    persistirChamados(filtrados);
}
