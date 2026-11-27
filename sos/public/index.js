"use strict";
iniciar().then((ctx) => {
    if (!ctx) return;
    const ul = document.getElementById("lista-servicos");
    ctx.cfg.categorias.forEach((c) => ul.append(el("li", "", c)));
    document.getElementById("contato-local").textContent = `${ctx.cfg.escola}, ${ctx.cfg.local}`;
});
