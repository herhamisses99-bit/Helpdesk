"use strict";
/* SOS Chamados: servidor só com módulos nativos do Node (sem npm install). Rode: node server.js */
process.env.TZ = process.env.TZ || "America/Sao_Paulo";
const http = require("node:http"), fs = require("node:fs"), path = require("node:path"), crypto = require("node:crypto");
const PORTA = Number(process.env.PORT) || 3000;
const PUB = path.join(__dirname, "public"), DIR = process.env.DATA_DIR || path.join(__dirname, "data");
const CHAVE = path.join(DIR, "segredo.key");
const MIME = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".svg": "image/svg+xml", ".jpg": "image/jpeg", ".png": "image/png", ".webp": "image/webp" };

/* Configuração única: o site busca tudo isso em /api/config. Edite aqui para a sua escola. */
const CFG = {
    site: "SOS Chamados", escola: process.env.ESCOLA_NOME || "Escola do Brás", local: "Brás, São Paulo",
    status: ["Aberto", "Em andamento", "Resolvido", "Cancelado"],
    prioridades: ["Baixa", "Média", "Alta"],
    sla: { Baixa: 48, "Média": 24, Alta: 8 }, // prazo em HORAS ÚTEIS (seg a sex, 7h às 18h)
    categorias: ["Internet e Wi-Fi", "Computador", "Projetor ou TV", "Impressora", "Elétrica e iluminação", "Mobiliário", "Limpeza e conservação", "Segurança", "Outros"],
    setores: ["Secretaria", "Sala dos professores", "Laboratório de informática", "Biblioteca", "Quadra", "Cantina", "Pátio", "Sala de aula"],
};

/* ---------- banco de dados: JSON (padrão) ou SQLite com ARMAZENAMENTO=sqlite (ver armazenamento.js) ---------- */
fs.mkdirSync(DIR, { recursive: true });
const { db, salvar, modo: MODO } = require("./armazenamento")(DIR, process.env.ARMAZENAMENTO);
let SEGREDO = process.env.SEGREDO || db.segredo || (fs.existsSync(CHAVE) ? fs.readFileSync(CHAVE, "utf8").trim() : crypto.randomBytes(32).toString("hex"));
if (!process.env.SEGREDO && !fs.existsSync(CHAVE)) fs.writeFileSync(CHAVE, SEGREDO, { mode: 0o600 });
const tinhaSegredo = !!db.segredo; delete db.segredo;
if (tinhaSegredo) salvar(); // tira o segredo de dentro do db.json (versões antigas)
const proximoId = (l) => l.reduce((m, x) => Math.max(m, x.id), 0) + 1;

/* ---------- senhas, sessões e limites ---------- */
const hash = (s, sal = crypto.randomBytes(16).toString("hex")) => sal + ":" + crypto.scryptSync(s, sal, 32).toString("hex");
const FALSO = hash("senha-falsa"); // gasta o mesmo tempo quando o e-mail não existe
function conferir(s, h) {
    const [sal, ref] = h.split(":"), a = Buffer.from(hash(s, sal).split(":")[1], "hex"), b = Buffer.from(ref, "hex");
    return a.length === b.length && crypto.timingSafeEqual(a, b);
}
const assinar = (t) => crypto.createHmac("sha256", SEGREDO).update(t).digest("base64url");
const criarToken = (u) => { const t = `${u.id}.${u.sv || 0}.${Date.now() + 8 * 36e5}`; return t + "." + assinar(t); };
function sessao(req) {
    const c = /(?:^|;\s*)sessao=([^;]+)/.exec(req.headers.cookie || "");
    const p = c && c[1].split(".");
    if (!p || p.length !== 4) return null;
    const t = p.slice(0, 3).join("."), a = Buffer.from(p[3]), e = Buffer.from(assinar(t));
    if (a.length !== e.length || !crypto.timingSafeEqual(a, e) || Date.now() > Number(p[2])) return null;
    const u = db.usuarios.find((x) => x.id === Number(p[0]));
    return u && (u.sv || 0) === Number(p[1]) ? u : null; // "sv" muda ao sair/trocar senha e invalida tokens antigos
}
const cookie = (res, v, max) => res.setHeader("Set-Cookie", `sessao=${v}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${max}${process.env.HTTPS ? "; Secure" : ""}`);
const lim = new Map();
const conta = (k, ms) => { const t = Date.now(), r = lim.get(k); if (!r || t > r.ate) lim.set(k, { n: 1, ate: t + ms }); else r.n++; };
const estourou = (k, max) => { const r = lim.get(k); return !!r && Date.now() < r.ate && r.n >= max; };
setInterval(() => { const t = Date.now(); for (const [k, r] of lim) if (t > r.ate) lim.delete(k); }, 6e4).unref();
const ipDe = (req) => (process.env.TRUST_PROXY && String(req.headers["x-forwarded-for"] || "").split(",")[0].trim()) || req.socket.remoteAddress;

if (!db.usuarios.some((u) => u.papel === "tecnico")) {
    const senha = crypto.randomBytes(6).toString("base64url"), email = (process.env.TI_EMAIL || "ti@escola.local").toLowerCase();
    db.usuarios.push({ id: proximoId(db.usuarios), nome: "Equipe de TI", email, papel: "tecnico", senha: hash(senha), sv: 0 });
    salvar();
    console.log(`\nConta da equipe de TI criada.\n  e-mail: ${email}\n  senha:  ${senha}\n  (anote agora: ela não será mostrada de novo; para gerar outra use: node ti.js)\n`);
}

/* ---------- utilidades ---------- */
const json = (res, s, d) => { res.writeHead(s, { "Content-Type": "application/json; charset=utf-8" }); res.end(JSON.stringify(d)); };
const txt = (v, min, max) => (typeof v === "string" && v.trim().length >= min && v.trim().length <= max ? v.trim() : null);
const publico = (u) => ({ id: u.id, nome: u.nome, email: u.email, papel: u.papel });
const ler = (req) => new Promise((ok, no) => {
    let b = "";
    req.setEncoding("utf8");
    req.on("data", (c) => { b += c; if (b.length > 2e4) { no(Object.assign(new Error("Corpo grande demais."), { status: 413 })); req.pause(); } });
    req.on("end", () => { try { ok(b ? JSON.parse(b) : {}); } catch { ok(null); } });
    req.on("error", () => no(new Error("Falha ao ler a requisição.")));
});
const util = (d) => d.getDay() > 0 && d.getDay() < 6 && d.getHours() >= 7 && d.getHours() < 18;
function prazo(c) { // soma horas úteis (seg a sex, 7h às 18h) a partir da abertura
    let d = new Date(c.dataCriacao), n = CFG.sla[c.prioridade];
    while (n > 0) { if (util(d)) n--; d = new Date(d.getTime() + 36e5); }
    return d;
}
const aberto = (c) => c.status === "Aberto" || c.status === "Em andamento";
const visao = (c) => { const p = prazo(c); return { ...c, prazo: p.toISOString(), atrasado: aberto(c) && Date.now() > p.getTime() }; };
const cel = (v) => { v = String(v ?? ""); if (/^[=+\-@\t\r]/.test(v)) v = "'" + v; return '"' + v.replace(/"/g, '""') + '"'; }; // evita injeção de fórmulas no Excel

/* ---------- API ---------- */
async function api(req, res, p) {
    const m = req.method;
    if (p === "/api/config" && m === "GET") return json(res, 200, CFG);
    if (m !== "GET" && !(req.headers["content-type"] || "").startsWith("application/json")) return json(res, 415, { erro: "Requisição inválida." });
    const corpo = m === "GET" ? {} : await ler(req);
    if (corpo === null || typeof corpo !== "object") return json(res, 400, { erro: "Dados inválidos." });
    const usuario = sessao(req), ip = ipDe(req);

    if (p === "/api/eu" && m === "GET") return json(res, 200, usuario ? publico(usuario) : null);
    if (p === "/api/sair" && m === "POST") { if (usuario) { usuario.sv = (usuario.sv || 0) + 1; salvar(); } cookie(res, "", 0); return json(res, 200, { ok: true }); }

    if (p === "/api/registrar" && m === "POST") {
        if (estourou("reg|" + ip, 5)) return json(res, 429, { erro: "Muitos cadastros deste computador. Tente de novo em 1 hora." });
        conta("reg|" + ip, 36e5);
        const nome = txt(corpo.nome, 2, 80), email = txt(corpo.email, 5, 120)?.toLowerCase();
        if (!nome) return json(res, 400, { erro: "Informe seu nome." });
        if (!email || !/^\S+@\S+\.\S+$/.test(email)) return json(res, 400, { erro: "Informe um e-mail válido." });
        if (typeof corpo.senha !== "string" || corpo.senha.length < 8 || corpo.senha.length > 100) return json(res, 400, { erro: "A senha precisa ter de 8 a 100 caracteres." });
        if (db.usuarios.some((u) => u.email === email)) return json(res, 409, { erro: "Já existe uma conta com esse e-mail. Use a opção Entrar." });
        const novo = { id: proximoId(db.usuarios), nome, email, papel: "solicitante", senha: hash(corpo.senha), sv: 0 };
        db.usuarios.push(novo); salvar();
        cookie(res, criarToken(novo), 28800);
        return json(res, 201, publico(novo));
    }
    if (p === "/api/entrar" && m === "POST") {
        const email = String(corpo.email || "").trim().toLowerCase().slice(0, 120), chave = "login|" + ip + "|" + email;
        if (estourou(chave, 5)) return json(res, 429, { erro: "Muitas tentativas. Aguarde 10 minutos." });
        const u = db.usuarios.find((x) => x.email === email), senha = typeof corpo.senha === "string" ? corpo.senha.slice(0, 100) : "";
        const certo = conferir(senha, u ? u.senha : FALSO);
        if (!u || !certo) { conta(chave, 6e5); return json(res, 401, { erro: "E-mail ou senha incorretos." }); }
        lim.delete(chave);
        cookie(res, criarToken(u), 28800);
        return json(res, 200, publico(u));
    }

    if (!usuario) return json(res, 401, { erro: "Entre na sua conta para continuar." });
    const tecnico = usuario.papel === "tecnico";

    if (p === "/api/senha" && m === "POST") {
        if (typeof corpo.nova !== "string" || corpo.nova.length < 8 || corpo.nova.length > 100) return json(res, 400, { erro: "A nova senha precisa ter de 8 a 100 caracteres." });
        if (typeof corpo.atual !== "string" || !conferir(corpo.atual.slice(0, 100), usuario.senha)) return json(res, 403, { erro: "A senha atual está incorreta." });
        usuario.senha = hash(corpo.nova); usuario.sv = (usuario.sv || 0) + 1; salvar();
        cookie(res, criarToken(usuario), 28800);
        return json(res, 200, { ok: true });
    }
    if (p === "/api/chamados" && m === "GET") return json(res, 200, db.chamados.filter((c) => tecnico || c.usuarioId === usuario.id).map(visao).sort((a, b) => b.id - a.id));
    if (p === "/api/exportar.csv" && m === "GET") {
        if (!tecnico) return json(res, 403, { erro: "Só a equipe de TI exporta." });
        const cab = ["Número", "Aberto em", "Solicitante", "Local", "Categoria", "Prioridade", "Status", "Responsável", "Prazo", "Atrasado", "Descrição"];
        const linhas = db.chamados.map(visao).map((c) => [c.id, c.dataCriacao, c.nome, c.setor, c.categoria, c.prioridade, c.status, c.responsavel || "", c.prazo, c.atrasado ? "sim" : "não", c.descricao].map(cel).join(";"));
        res.writeHead(200, { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": 'attachment; filename="chamados.csv"' });
        return res.end("\uFEFF" + [cab.map(cel).join(";"), ...linhas].join("\r\n"));
    }
    if (p === "/api/chamados" && m === "POST") {
        const setor = txt(corpo.setor, 2, 80), descricao = txt(corpo.descricao, 10, 500);
        if (!setor || !descricao || !CFG.categorias.includes(corpo.categoria) || !CFG.prioridades.includes(corpo.prioridade)) return json(res, 400, { erro: "Preencha todos os campos corretamente." });
        const agora = new Date().toISOString();
        const c = { id: proximoId(db.chamados), usuarioId: usuario.id, nome: usuario.nome, setor, categoria: corpo.categoria, prioridade: corpo.prioridade, descricao, status: "Aberto", responsavel: null, dataCriacao: agora, historico: [{ data: agora, por: usuario.nome, texto: "Chamado aberto" }] };
        const quando = prazo(c).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" });
        c.historico.push({ data: agora, por: "Bot SOS", texto: `Recebemos o seu chamado e vamos resolvê-lo. Prazo previsto: ${quando}.` });
        db.chamados.push(c); salvar();
        const bot = `Olá, ${usuario.nome.split(" ")[0]}! Aqui é o Bot do SOS Chamados. Recebi o seu chamado #${c.id} (${c.categoria}) e já avisei a equipe de TI. Vamos resolver o seu chamado! Prazo previsto: ${quando}. Você pode acompanhar o andamento em "Meus chamados".`;
        return json(res, 201, { ...visao(c), bot });
    }
    const alvo = /^\/api\/chamados\/(\d+)(\/comentarios)?$/.exec(p);
    if (alvo && (m === "PATCH" || (m === "POST" && alvo[2]))) {
        const c = db.chamados.find((x) => x.id === Number(alvo[1]));
        if (!c || !(tecnico || c.usuarioId === usuario.id)) return json(res, 404, { erro: "Chamado não encontrado." });
        const agora = new Date().toISOString(), add = (t) => c.historico.push({ data: agora, por: usuario.nome, texto: t });
        if (alvo[2]) {
            const t = txt(corpo.texto, 2, 500);
            if (!t) return json(res, 400, { erro: "Escreva a mensagem (2 a 500 caracteres)." });
            add("Comentário: " + t); salvar();
            return json(res, 200, visao(c));
        }
        const nota = corpo.nota ? txt(corpo.nota, 3, 500) : "";
        if (nota === null) return json(res, 400, { erro: "A nota precisa ter de 3 a 500 caracteres." });
        const novo = corpo.status, pri = corpo.prioridade;
        if (novo !== undefined && !CFG.status.includes(novo)) return json(res, 400, { erro: "Status inválido." });
        if (pri !== undefined && !CFG.prioridades.includes(pri)) return json(res, 400, { erro: "Prioridade inválida." });
        if (!tecnico) {
            const ok = (novo === "Cancelado" && c.status === "Aberto") || (novo === "Aberto" && c.status === "Resolvido" && nota);
            if (pri !== undefined || corpo.assumir || !ok) return json(res, 403, { erro: "Ação não permitida. Para reabrir, explique o motivo." });
        } else if (novo === "Resolvido" && c.status !== "Resolvido" && !nota) return json(res, 400, { erro: "Descreva o que foi feito para resolver o chamado." });
        let mudou = false;
        if (novo && novo !== c.status) { add(`Status: ${c.status} → ${novo}` + (nota ? ` (${nota})` : "")); c.status = novo; mudou = true; }
        else if (nota) { add("Nota: " + nota); mudou = true; }
        if (pri && pri !== c.prioridade) { add(`Prioridade: ${c.prioridade} → ${pri}`); c.prioridade = pri; mudou = true; }
        if (corpo.assumir && c.responsavel !== usuario.nome) { c.responsavel = usuario.nome; add("Assumiu o chamado"); mudou = true; }
        if (mudou) salvar();
        return json(res, 200, visao(c));
    }
    return json(res, 404, { erro: "Rota não encontrada." });
}

/* ---------- arquivos estáticos ---------- */
function estatico(res, p) {
    let rel;
    try { rel = decodeURIComponent(p); } catch { res.writeHead(400, { "Content-Type": "text/plain; charset=utf-8" }); return res.end("Endereço inválido"); }
    const f = path.join(PUB, path.normalize(rel === "/" ? "/index.html" : rel));
    if (rel.includes("\0") || !f.startsWith(PUB + path.sep)) { res.writeHead(403); return res.end(); }
    fs.readFile(f, (e, d) => {
        if (e) { res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" }); return res.end("Página não encontrada"); }
        res.writeHead(200, { "Content-Type": MIME[path.extname(f)] || "application/octet-stream", "Cache-Control": "no-cache" }); res.end(d);
    });
}

http.createServer(async (req, res) => {
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("X-Frame-Options", "DENY");
    res.setHeader("Referrer-Policy", "same-origin");
    res.setHeader("Content-Security-Policy", "default-src 'self'; img-src 'self' data:; base-uri 'self'; form-action 'self'; frame-ancestors 'none'");
    if (process.env.HTTPS) res.setHeader("Strict-Transport-Security", "max-age=31536000");
    try {
        const p = new URL(req.url, "http://localhost").pathname;
        if (p.startsWith("/api/")) { res.setHeader("Cache-Control", "no-store"); return await api(req, res, p); }
        if (req.method !== "GET" && req.method !== "HEAD") { res.writeHead(405); return res.end(); }
        estatico(res, p);
    } catch (e) {
        if (res.headersSent) return;
        if (e.status === 413) { res.setHeader("Connection", "close"); return json(res, 413, { erro: "Dados grandes demais." }); }
        console.error(e); json(res, 500, { erro: "Erro interno do servidor." });
    }
}).listen(PORTA, () => console.log(`SOS Chamados no ar: http://localhost:${PORTA}  (armazenamento: ${MODO === "sqlite" ? "SQLite, data/sos.db" : "JSON, data/db.json"})`));
