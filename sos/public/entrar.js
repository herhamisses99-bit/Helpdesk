"use strict";
iniciar().then((ctx) => { if (ctx?.usuario) location.replace("chamados.html"); });
function ligar(form, caminho, campos) {
    const msg = form.querySelector(".mensagem");
    form.addEventListener("submit", async (e) => {
        e.preventDefault();
        const dados = {};
        campos.forEach((c) => (dados[c] = c === "senha" ? form.elements[c].value : form.elements[c].value.trim()));
        const botao = form.querySelector("button[type=submit]");
        botao.disabled = true;
        try { await api(caminho, "POST", dados); location.replace("abrir.html"); }
        catch (erro) { aviso(msg, erro.message, "erro"); botao.disabled = false; }
    });
}
ligar(document.getElementById("form-entrar"), "/entrar", ["email", "senha"]);
ligar(document.getElementById("form-criar"), "/registrar", ["nome", "email", "senha"]);
