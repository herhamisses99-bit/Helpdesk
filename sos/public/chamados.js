"use strict";
const $ = (id) => document.getElementById(id);
const lista = $("lista"), vazio = $("mensagem-vazia"), resultado = $("resultado");
const fStatus = $("filtro-status"), fPri = $("filtro-prioridade"), fBusca = $("filtro-busca"), fAtraso = $("filtro-atrasados"), maisBtn = $("mais");
const POR_PAGINA = 20;
let cache = [], usuario = null, cfg = null, limite = POR_PAGINA;
const abertos = new Set(); // cartões com o histórico aberto (para não fechar ao atualizar)

const detalhe = (rotulo, valor) => { const s = el("span"); s.append(el("strong", "", rotulo + ": "), valor); return s; };
const chip = (texto, classe) => el("span", "chip " + classe, texto);

function filtrar() {
    const termo = fBusca.value.trim().toLowerCase().replace(/^#/, "");
    return cache.filter((c) =>
        (fStatus.value === "Todos" || c.status === fStatus.value) && (fPri.value === "Todas" || c.prioridade === fPri.value) && (!fAtraso.checked || c.atrasado) &&
        (!termo || String(c.id) === termo || [c.nome, c.setor, c.categoria, c.descricao, c.responsavel || ""].some((v) => v.toLowerCase().includes(termo))));
}

async function enviar(id, caminho, metodo, corpo) {
    abertos.add(id);
    try { await api(`/chamados/${id}${caminho}`, metodo, corpo); await carregar(); aviso($("mensagem"), `Chamado #${id} atualizado.`, "ok"); }
    catch (e) { if (e.status === 401) return location.replace("entrar.html"); aviso($("mensagem"), `Chamado #${id}: ${e.message}`, "erro"); }
}

function criarAcoes(c) {
    const f = el("form", "acoes");
    const nota = el("textarea"); nota.rows = 2; nota.maxLength = 500; nota.id = "nota-" + c.id;
    const rotNota = el("label", "", usuario.papel === "tecnico" ? "Nota (obrigatória ao resolver)" : "Mensagem para a equipe de TI"); rotNota.htmlFor = nota.id;
    const botoes = el("div", "botoes");
    const botao = (texto, classe, fn) => { const b = el("button", "botao " + classe, texto); b.type = "button"; b.addEventListener("click", () => fn()); botoes.append(b); return b; };
    const comentar = () => enviar(c.id, "/comentarios", "POST", { texto: nota.value });
    if (usuario.papel === "tecnico") {
        const st = el("select"), pr = el("select"), ls = el("label", "", "Status"), lp = el("label", "", "Prioridade");
        st.id = "st-" + c.id; pr.id = "pr-" + c.id; ls.htmlFor = st.id; lp.htmlFor = pr.id;
        preencher(st, cfg.status); preencher(pr, cfg.prioridades); st.value = c.status; pr.value = c.prioridade;
        const linha = el("div", "campo-duplo"), a = el("div", "campo"), b = el("div", "campo");
        a.append(ls, st); b.append(lp, pr); linha.append(a, b);
        const caixa = el("div", "campo"); caixa.append(rotNota, nota);
        f.append(linha, caixa, botoes);
        botao("Salvar alterações", "botao-amarelo", () => enviar(c.id, "", "PATCH", { status: st.value, prioridade: pr.value, nota: nota.value }));
        if (c.responsavel !== usuario.nome) botao("Assumir chamado", "botao-contorno", () => enviar(c.id, "", "PATCH", { assumir: true }));
        botao("Só comentar", "botao-contorno", comentar);
    } else {
        const caixa = el("div", "campo"); caixa.append(rotNota, nota); f.append(caixa, botoes);
        botao("Enviar mensagem", "botao-amarelo", comentar);
        if (c.status === "Aberto") botao("Cancelar chamado", "botao-contorno", () => enviar(c.id, "", "PATCH", { status: "Cancelado" }));
        if (c.status === "Resolvido") botao("Reabrir chamado", "botao-contorno", () => enviar(c.id, "", "PATCH", { status: "Aberto", nota: nota.value }));
    }
    return f;
}

function criarCartao(c) {
    const cartao = el("article", "chamado s-" + slug(c.status));
    const topo = el("div", "chamado-topo");
    topo.append(el("span", "numero", "#" + c.id), chip(c.status, "st-" + slug(c.status)), chip("Urgência " + c.prioridade.toLowerCase(), "p-" + slug(c.prioridade)));
    if (c.atrasado) topo.append(chip("Prazo vencido", "atrasado"));

    const trilho = el("ol", "trilho"); trilho.setAttribute("aria-label", "Andamento do chamado");
    if (c.status === "Cancelado") trilho.append(el("li", "cancelado", "Chamado cancelado"));
    else {
        const atual = cfg.status.indexOf(c.status);
        cfg.status.slice(0, 3).forEach((s, n) => { const li = el("li", n <= atual ? "feito" : "", s); if (n === atual) li.setAttribute("aria-current", "step"); trilho.append(li); });
    }
    const dados = el("div", "detalhes");
    dados.append(detalhe("Solicitante", c.nome), detalhe("Local", c.setor), detalhe("Aberto em", formatarData(c.dataCriacao)), detalhe("Responsável", c.responsavel || "ainda sem responsável"));
    if (c.status === "Aberto" || c.status === "Em andamento") dados.append(detalhe("Prazo", formatarData(c.prazo)));

    const det = el("details", "mais-detalhes"); det.dataset.id = c.id; det.open = abertos.has(c.id);
    det.append(el("summary", "", `Histórico e ações (${c.historico.length})`));
    const hist = el("ul", "historico");
    c.historico.slice().reverse().forEach((h) => { const li = el("li"); li.append(el("time", "", formatarData(h.data)), el("span", "", ` ${h.por}: ${h.texto}`)); hist.append(li); });
    det.append(hist, criarAcoes(c));

    cartao.append(topo, el("h2", "titulo-chamado", c.categoria), el("p", "descricao-chamado", c.descricao), trilho, dados, det);
    return cartao;
}

function renderizar() {
    const todos = filtrar(), visiveis = todos.slice(0, limite);
    lista.replaceChildren(...visiveis.map(criarCartao));
    resultado.textContent = todos.length === 1 ? "1 chamado encontrado" : `${todos.length} chamados encontrados`;
    vazio.hidden = todos.length > 0;
    vazio.textContent = cache.length ? "Nenhum chamado com esses filtros. Ajuste a busca ou limpe os filtros." : "Nenhum chamado por aqui ainda. Quando alguém abrir o primeiro, ele aparece nesta tela.";
    maisBtn.hidden = todos.length <= limite;
    const itens = [...cfg.status.map((s) => [s, cache.filter((c) => c.status === s).length]), ["Prazo vencido", cache.filter((c) => c.atrasado).length]];
    $("resumo").replaceChildren(...itens.map(([r, n]) => { const d = el("div", "resumo-item" + (r === "Prazo vencido" && n ? " alerta" : "")); d.append(el("strong", "", String(n)), el("span", "", r)); return d; }));
}

async function carregar() {
    try { cache = await api("/chamados"); }
    catch (e) { if (e.status === 401) return location.replace("entrar.html"); aviso($("mensagem"), e.message, "erro"); return; }
    renderizar();
}

iniciar({ exigirLogin: true }).then((ctx) => {
    if (!ctx) return;
    ({ usuario, cfg } = ctx);
    const tec = usuario.papel === "tecnico";
    $("titulo").textContent = tec ? "Painel de chamados" : "Meus chamados";
    $("subtitulo").textContent = tec ? "Todos os chamados da escola. Assuma, atualize o status e registre o que foi feito." : "Acompanhe seus chamados, converse com a equipe de TI e cancele ou reabra quando precisar.";
    $("exportar").hidden = !tec;
    preencher(fStatus, ["Todos", ...cfg.status]); preencher(fPri, ["Todas", ...cfg.prioridades]);
    [fStatus, fPri, fAtraso].forEach((f) => f.addEventListener("change", () => { limite = POR_PAGINA; renderizar(); }));
    fBusca.addEventListener("input", () => { limite = POR_PAGINA; renderizar(); });
    $("limpar-filtros").addEventListener("click", () => { fStatus.value = "Todos"; fPri.value = "Todas"; fBusca.value = ""; fAtraso.checked = false; limite = POR_PAGINA; renderizar(); });
    maisBtn.addEventListener("click", () => { limite += POR_PAGINA; renderizar(); });
    lista.addEventListener("toggle", (e) => { const id = Number(e.target.dataset?.id); if (id) e.target.open ? abertos.add(id) : abertos.delete(id); }, true);
    carregar();
    setInterval(() => { // atualiza sozinho, sem atrapalhar quem está digitando
        if (document.hidden || lista.contains(document.activeElement) || lista.querySelector("details[open]") || document.activeElement === fBusca) return;
        carregar();
    }, 30000);
});
