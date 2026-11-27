"use strict";
const form = document.getElementById("form-senha"), msg = document.getElementById("mensagem");
iniciar({ exigirLogin: true }).then((ctx) => {
    if (!ctx) return;
    document.getElementById("conta-nome").textContent = ctx.usuario.nome;
    document.getElementById("conta-email").textContent = ctx.usuario.email + (ctx.usuario.papel === "tecnico" ? " (equipe de TI)" : "");
    form.addEventListener("submit", async (e) => {
        e.preventDefault();
        try { await api("/senha", "POST", { atual: form.elements.atual.value, nova: form.elements.nova.value }); form.reset(); aviso(msg, "Senha alterada. Os outros aparelhos foram desconectados.", "ok"); }
        catch (erro) { aviso(msg, erro.message, "erro"); }
    });
});
