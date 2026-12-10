"use strict";

const CODIGO_ACESSO_GESTAO = "GESTAO2026";
const estado = { perfil: "Professor", sessao: null, filtroStatus: "Todos", busca: "" };
const el = {
    telaLogin: document.getElementById("tela-login"), app: document.getElementById("app-principal"),
    btnProfessor: document.getElementById("btn-perfil-professor"), btnGestao: document.getElementById("btn-perfil-gestao"),
    campoCodigo: document.getElementById("campo-codigo-gestao"), codigo: document.getElementById("login-codigo-gestao"),
    formLogin: document.getElementById("form-login"), nome: document.getElementById("login-nome"),
    email: document.getElementById("login-email"), senha: document.getElementById("login-senha"),
    toggleSenha: document.getElementById("btn-toggle-senha"), loginAviso: document.getElementById("login-aviso"),
    perfilLabel: document.getElementById("topbar-perfil-label"), topNome: document.getElementById("topbar-nome"),
    topEmail: document.getElementById("topbar-email"), sair: document.getElementById("btn-sair"),
    tabAbrir: document.getElementById("tab-abrir"), tabVer: document.getElementById("tab-ver"),
    abaAbrir: document.getElementById("aba-abrir"), abaVer: document.getElementById("aba-ver"),
    formChamado: document.getElementById("form-chamado"), solicitante: document.getElementById("chamado-solicitante"),
    prioridade: document.getElementById("chamado-prioridade"), descricao: document.getElementById("chamado-descricao"),
    chamadoAviso: document.getElementById("chamado-aviso"), countTotal: document.getElementById("count-total"),
    countAberto: document.getElementById("count-aberto"), countAndamento: document.getElementById("count-andamento"),
    countResolvido: document.getElementById("count-resolvido"), filtros: [...document.querySelectorAll(".filtro-btn")],
    busca: document.getElementById("campo-busca"), lista: document.getElementById("lista-chamados"),
    vazio: document.getElementById("estado-vazio")
};

function aviso(alvo, mensagem, tipo = "") {
    alvo.textContent = mensagem;
    alvo.className = tipo ? `aviso ${tipo}` : "aviso";
}
function ehGestao() { return estado.sessao?.perfil === "Gestão Escolar"; }
function formatarData(valor) {
    const data = new Date(valor);
    return Number.isNaN(data.getTime()) ? "Data indisponível" :
        data.toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" });
}
function selecionarPerfil(perfil) {
    estado.perfil = perfil;
    const gestao = perfil === "Gestão Escolar";
    el.btnProfessor.classList.toggle("ativo", !gestao);
    el.btnGestao.classList.toggle("ativo", gestao);
    el.campoCodigo.hidden = !gestao;
    if (!gestao) el.codigo.value = "";
    aviso(el.loginAviso, "");
}
function mostrarApp(sessao) {
    estado.sessao = sessao;
    el.telaLogin.hidden = true;
    el.app.hidden = false;
    el.perfilLabel.textContent = `Perfil: ${sessao.perfil}`;
    el.topNome.textContent = sessao.nome;
    el.topEmail.textContent = `(${sessao.email})`;
    el.tabAbrir.hidden = ehGestao();
    trocarAba(ehGestao() ? "ver" : "abrir");
}
function mostrarLogin() {
    estado.sessao = null;
    el.app.hidden = true;
    el.telaLogin.hidden = false;
    el.codigo.value = "";
}
function trocarAba(aba) {
    const abrir = aba === "abrir" && !ehGestao();
    el.abaAbrir.hidden = !abrir;
    el.abaVer.hidden = abrir;
    el.tabAbrir.classList.toggle("ativa", abrir);
    el.tabVer.classList.toggle("ativa", !abrir);
    if (!abrir) renderizarChamados();
}
function criarElemento(tag, classe, texto) {
    const node = document.createElement(tag);
    if (classe) node.className = classe;
    if (texto !== undefined) node.textContent = texto;
    return node;
}
function atualizarContadores(todos) {
    const c = obterContadoresChamados(todos);
    el.countTotal.textContent = String(c.total);
    el.countAberto.textContent = String(c.abertos);
    el.countAndamento.textContent = String(c.emAndamento);
    el.countResolvido.textContent = String(c.resolvidos);
}
function criarCartao(chamado) {
    const card = criarElemento("article", "chamado-card");
    const cabecalho = criarElemento("div", "chamado-cabecalho");
    cabecalho.appendChild(criarElemento("h2", "chamado-solicitante", chamado.solicitante));
    const badges = criarElemento("div", "chamado-badges");
    const prioridade = criarElemento("span", "badge " + (chamado.prioridade === "Alta" ? "badge-alta" : chamado.prioridade === "Média" ? "badge-media" : "badge-baixa"), `Prioridade: ${chamado.prioridade}`);
    const status = criarElemento("span", "badge " + (chamado.status === "Resolvido" ? "badge-resolvido" : chamado.status === "Em andamento" ? "badge-andamento" : "badge-aberto"), chamado.status);
    badges.append(prioridade, status);
    cabecalho.appendChild(badges);
    card.append(cabecalho, criarElemento("p", "chamado-descricao", chamado.descricao));
    card.appendChild(criarElemento("small", "chamado-meta", `Chamado #${chamado.id} • ${formatarData(chamado.criadoEm)} • ${chamado.autorPerfil || "Solicitante"}`));
    if (ehGestao()) {
        const controles = criarElemento("div", "chamado-controles");
        const select = document.createElement("select");
        select.setAttribute("aria-label", `Alterar status do chamado ${chamado.id}`);
        ["Aberto", "Em andamento", "Resolvido"].forEach((valor) => {
            const option = document.createElement("option");
            option.value = valor; option.textContent = valor; option.selected = valor === chamado.status;
            select.appendChild(option);
        });
        select.addEventListener("change", () => {
            try { atualizarChamado(chamado.id, { status: select.value }); renderizarChamados(); }
            catch (erro) { alert(erro.message); }
        });
        controles.appendChild(select);
        card.appendChild(controles);
    }
    return card;
}
function renderizarChamados() {
    const todos = listarChamados();
    atualizarContadores(todos);
    const filtrados = filtrarEOrdenarChamados({ status: estado.filtroStatus, busca: estado.busca }, todos);
    el.lista.replaceChildren();
    el.vazio.hidden = filtrados.length > 0;
    const fragmento = document.createDocumentFragment();
    filtrados.forEach((chamado) => fragmento.appendChild(criarCartao(chamado)));
    el.lista.appendChild(fragmento);
}

el.btnProfessor.addEventListener("click", () => selecionarPerfil("Professor"));
el.btnGestao.addEventListener("click", () => selecionarPerfil("Gestão Escolar"));
el.toggleSenha.addEventListener("click", () => {
    const mostrar = el.senha.type === "password";
    el.senha.type = mostrar ? "text" : "password";
    el.toggleSenha.textContent = mostrar ? "Ocultar" : "Mostrar";
});
el.formLogin.addEventListener("submit", (evento) => {
    evento.preventDefault();
    const nome = el.nome.value.trim(), email = el.email.value.trim(), senha = el.senha.value;
    if (!nome) { aviso(el.loginAviso, "Preencha seu nome completo.", "erro"); el.nome.focus(); return; }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { aviso(el.loginAviso, "Informe um e-mail válido.", "erro"); el.email.focus(); return; }
    if (senha.length < 6) { aviso(el.loginAviso, "A senha deve ter pelo menos 6 caracteres.", "erro"); el.senha.focus(); return; }
    if (ehGestao() && el.codigo.value.trim() !== CODIGO_ACESSO_GESTAO) {
        aviso(el.loginAviso, "Código de acesso da Gestão Escolar inválido.", "erro"); el.codigo.focus(); return;
    }
    try { mostrarApp(salvarSessao({ perfil: estado.perfil, nome, email })); }
    catch (erro) { aviso(el.loginAviso, erro.message, "erro"); }
});
el.sair.addEventListener("click", () => { limparSessao(); mostrarLogin(); });
el.tabAbrir.addEventListener("click", () => trocarAba("abrir"));
el.tabVer.addEventListener("click", () => trocarAba("ver"));
el.formChamado.addEventListener("submit", (evento) => {
    evento.preventDefault();
    try {
        const criado = criarChamado({
            solicitante: el.solicitante.value, prioridade: el.prioridade.value,
            descricao: el.descricao.value, autorEmail: estado.sessao.email, autorPerfil: estado.sessao.perfil
        });
        el.formChamado.reset();
        aviso(el.chamadoAviso, `Chamado #${criado.id} registrado com sucesso!`, "ok");
    } catch (erro) { aviso(el.chamadoAviso, erro.message, "erro"); }
});
el.filtros.forEach((botao) => botao.addEventListener("click", () => {
    estado.filtroStatus = botao.dataset.status || "Todos";
    el.filtros.forEach((item) => item.classList.toggle("ativo", item === botao));
    renderizarChamados();
}));
el.busca.addEventListener("input", () => { estado.busca = el.busca.value; renderizarChamados(); });

const sessaoSalva = obterSessao();
if (sessaoSalva?.email && sessaoSalva?.nome) mostrarApp(sessaoSalva);
else mostrarLogin();

if ("serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost")) {
    window.addEventListener("load", () => navigator.serviceWorker.register("./sw.js").catch((erro) => {
        console.warn("Não foi possível registrar o modo offline:", erro);
    }));
}
