"use strict";
/* Funções comuns a todas as páginas: API, topo, rodapé e utilidades. */
const MSG_SERVIDOR = "Não encontrei o servidor do SOS Chamados. Inicie com \"node server.js\" na pasta do projeto e abra http://localhost:3000 (não abra o arquivo direto nem use o Live Server).";
let CFG = null;

function el(tag, classe, texto) {
    const e = document.createElement(tag);
    if (classe) e.className = classe;
    if (texto !== undefined) e.textContent = texto; // textContent protege contra XSS
    return e;
}
async function api(caminho, metodo = "GET", corpo) {
    let r;
    try {
        r = await fetch("/api" + caminho, { method: metodo, headers: corpo ? { "Content-Type": "application/json" } : {}, body: corpo ? JSON.stringify(corpo) : undefined });
    } catch { throw new Error(MSG_SERVIDOR); }
    const dados = await r.json().catch(() => null);
    if (!r.ok) throw Object.assign(new Error(dados?.erro || MSG_SERVIDOR), { status: r.status });
    return dados;
}
const slug = (s) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/\s+/g, "-");
const formatarData = (iso) => new Date(iso).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" });
function preencher(select, lista, rotulo) {
    if (rotulo) { const o = el("option", "", rotulo); o.value = ""; o.disabled = o.selected = true; select.append(o); }
    lista.forEach((v) => { const o = el("option", "", v); o.value = v; select.append(o); });
}
function aviso(alvo, texto, tipo) { alvo.textContent = texto; alvo.className = "mensagem " + (tipo || ""); }

const ICONE_LOGO = '<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M32 6 4 56h56z" fill="none" stroke="#ffd60a" stroke-width="6" stroke-linejoin="round"/><rect x="29" y="22" width="6" height="18" rx="3" fill="#ffd60a"/><circle cx="32" cy="47" r="3.6" fill="#ffd60a"/></svg>';
const ICONE_USUARIO = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="11" fill="#ffd60a"/><circle cx="12" cy="9.5" r="3.6" fill="#000"/><path d="M5.5 19c1.2-3.3 3.6-4.8 6.5-4.8s5.3 1.5 6.5 4.8" fill="#000"/></svg>';
function montarTopo(u) {
    const pagina = location.pathname.split("/").pop() || "index.html";
    const link = (href, texto, id) => { const a = el("a", "", texto); a.href = href; if (id === pagina) a.setAttribute("aria-current", "page"); return a; };
    const topo = document.getElementById("topo"), nav = el("nav", "nav");
    nav.setAttribute("aria-label", "Principal");
    const marca = el("a", "marca"); marca.href = "index.html";
    marca.innerHTML = ICONE_LOGO + '<span class="marca-texto"><b>SOS</b><span>Chamados</span></span>'; // texto fixo, sem dados de usuário
    nav.append(link("index.html", "Início", "index.html"));
    if (u) {
        nav.append(link("abrir.html", "Abrir chamado", "abrir.html"), link("chamados.html", u.papel === "tecnico" ? "Painel de chamados" : "Meus chamados", "chamados.html"), link("conta.html", "Minha conta", "conta.html"));
        const sair = el("button", "botao botao-contorno", "Sair");
        sair.type = "button";
        sair.addEventListener("click", async () => { try { await api("/sair", "POST", {}); } catch { /* sem servidor */ } location.replace("entrar.html"); });
        nav.append(sair);
    } else {
        nav.append(link("index.html#sobre", "Sobre"), link("index.html#servicos", "Serviços"), link("index.html#como-funciona", "Como Funciona"), link("index.html#contato", "Contato"));
        const a = link("entrar.html", ""); a.className = "botao botao-contorno botao-icone"; a.innerHTML = ICONE_USUARIO; a.append("Entrar"); nav.append(a);
    }
    topo.replaceChildren(marca, nav);
}
function montarRodape() {
    const r = document.getElementById("rodape");
    if (r) r.textContent = CFG ? `SOS Chamados, o apoio técnico da ${CFG.escola} (${CFG.local}).` : "SOS Chamados, o apoio técnico da escola.";
}
function avisoServidor(texto) {
    const d = el("div", "aviso-servidor", texto); d.setAttribute("role", "alert");
    document.body.prepend(d);
}
/** Inicia a página: carrega a configuração e a sessão; com exigirLogin, manda para a entrada quem não entrou. */
async function iniciar({ exigirLogin = false } = {}) {
    let usuario = null;
    try { CFG = await api("/config"); usuario = await api("/eu"); }
    catch (e) { montarTopo(null); montarRodape(); avisoServidor(e.message); return null; }
    if (exigirLogin && !usuario) { location.replace("entrar.html"); return null; }
    montarTopo(usuario); montarRodape();
    document.querySelectorAll("[data-escola]").forEach((e) => (e.textContent = CFG.escola));
    return { cfg: CFG, usuario };
}
