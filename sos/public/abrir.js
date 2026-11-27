"use strict";
const form = document.getElementById("form-chamado"), msg = document.getElementById("mensagem"), contador = document.getElementById("contador");
const CAMPOS = { setor: "Informe o local ou setor.", categoria: "Escolha uma categoria.", prioridade: "Escolha a urgência.", descricao: "Descreva o problema com pelo menos 10 caracteres." };
const campo = (c) => document.getElementById(c);

/** O Bot SOS "digita" por um instante e então responde ao solicitante. */
function mostrarBot(texto) {
    const caixa = campo("bot"), avatar = el("div", "bot-avatar"), corpo = el("div"), balao = el("div", "bot-balao"), pontos = el("span", "pontos");
    avatar.innerHTML = ICONE_LOGO; // texto fixo definido em base.js
    pontos.setAttribute("role", "img"); pontos.setAttribute("aria-label", "O Bot SOS está digitando");
    pontos.append(el("i"), el("i"), el("i")); balao.append(pontos);
    corpo.append(el("strong", "bot-nome", "Bot SOS"), balao);
    caixa.replaceChildren(avatar, corpo); caixa.hidden = false;
    setTimeout(() => {
        const a = el("a", "", "Acompanhar meus chamados"); a.href = "chamados.html";
        balao.replaceChildren(el("p", "", texto), a);
    }, matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 1100);
}

iniciar({ exigirLogin: true }).then((ctx) => {
    if (!ctx) return;
    const { cfg } = ctx;
    preencher(campo("categoria"), cfg.categorias, "Selecione");
    preencher(campo("prioridade"), cfg.prioridades, "Selecione");
    cfg.setores.forEach((s) => { const o = el("option"); o.value = s; campo("setores").append(o); });
    campo("prioridade").addEventListener("change", (e) => (campo("dica-prazo").textContent = `Prazo de atendimento: ${cfg.sla[e.target.value]} horas úteis.`));
    campo("descricao").addEventListener("input", () => (contador.textContent = `${campo("descricao").value.length}/500`));

    form.addEventListener("submit", async (ev) => {
        ev.preventDefault();
        const dados = {}, erros = {};
        Object.keys(CAMPOS).forEach((c) => { dados[c] = campo(c).value.trim(); if (!dados[c]) erros[c] = CAMPOS[c]; });
        if (dados.descricao && dados.descricao.length < 10) erros.descricao = CAMPOS.descricao;
        Object.keys(CAMPOS).forEach((c) => { campo("erro-" + c).textContent = erros[c] || ""; campo(c).toggleAttribute("aria-invalid", Boolean(erros[c])); });
        const primeiro = Object.keys(CAMPOS).find((c) => erros[c]);
        if (primeiro) { aviso(msg, "Corrija os campos destacados.", "erro"); campo(primeiro).focus(); return; }
        const botao = form.querySelector("button[type=submit]");
        botao.disabled = true;
        try {
            const criado = await api("/chamados", "POST", dados);
            aviso(msg, `Chamado #${criado.id} registrado.`, "ok");
            mostrarBot(criado.bot);
            form.reset(); campo("categoria").selectedIndex = 0; campo("prioridade").selectedIndex = 0; contador.textContent = "0/500"; campo("dica-prazo").textContent = "";
        } catch (e) {
            if (e.status === 401) return location.replace("entrar.html");
            aviso(msg, e.message, "erro");
        } finally { botao.disabled = false; }
    });
});
