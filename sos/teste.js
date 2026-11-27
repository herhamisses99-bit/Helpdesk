"use strict";
/* Testes automáticos: node teste.js (sobe um servidor temporário, não mexe nos seus dados). */
const { spawn } = require("node:child_process"), fs = require("node:fs"), os = require("node:os"), path = require("node:path"), assert = require("node:assert/strict");
const PORTA = 3900 + Math.floor(Math.random() * 90), BASE = `http://localhost:${PORTA}`, DATA = fs.mkdtempSync(path.join(os.tmpdir(), "sos-"));
const srv = spawn(process.execPath, ["server.js"], { cwd: __dirname, env: { ...process.env, PORT: PORTA, DATA_DIR: DATA } });
let saida = ""; srv.stdout.on("data", (d) => (saida += d)); srv.stderr.on("data", (d) => (saida += d));
const esperar = async () => { for (let i = 0; i < 50 && !/no ar/.test(saida); i++) await new Promise((r) => setTimeout(r, 100)); };

function cliente() {
    let ck = "";
    return async (caminho, metodo = "GET", corpo, extra = {}) => {
        const r = await fetch(BASE + caminho, { method: metodo, headers: { ...(corpo ? { "Content-Type": "application/json" } : {}), ...(ck ? { Cookie: ck } : {}), ...extra }, body: corpo ? JSON.stringify(corpo) : undefined });
        const novo = r.headers.get("set-cookie"); if (novo) ck = novo.split(";")[0];
        const t = await r.text(); let d = null; try { d = JSON.parse(t); } catch { d = t; }
        return { s: r.status, d, h: r.headers, cookie: () => ck, usar: (c) => (ck = c) };
    };
}
let n = 0; const ok = (nome) => console.log("  ok  " + nome) || n++;

(async () => {
    await esperar();
    const ti = cliente(), ana = cliente(), bia = cliente(), anon = cliente();
    const [, email, senha] = [0, /e-mail: (\S+)/.exec(saida)[1], /senha:\s+(\S+)/.exec(saida)[1]];

    let r = await anon("/api/config"); assert.equal(r.s, 200); assert.equal(r.d.site, "SOS Chamados"); ok("config pública");
    for (const p of ["/", "/abrir.html", "/chamados.html", "/entrar.html", "/conta.html", "/style.css", "/base.js"]) assert.equal((await anon(p)).s, 200, p);
    ok("páginas estáticas");
    const bruto = (cam) => new Promise((ok2) => require("node:http").get({ host: "localhost", port: PORTA, path: cam }, (res) => { res.resume(); ok2(res.statusCode); }));
    assert.notEqual(await bruto("/%2e%2e/server.js"), 200); assert.notEqual(await bruto("/..%2fserver.js"), 200); assert.equal(await bruto("/%E0%A4%A"), 400); assert.equal(await bruto("/nada.html"), 404); ok("caminhos perigosos e inválidos");
    r = await anon("/"); assert.match(r.h.get("content-security-policy"), /frame-ancestors 'none'/); ok("cabeçalhos de segurança");
    r = await anon("/api/chamados"); assert.equal(r.s, 401); ok("API exige login");
    r = await anon("/api/entrar", "POST", { email: "x".repeat(30000) }); assert.equal(r.s, 413); ok("corpo grande vira 413");
    r = await anon("/api/entrar", "POST", { email: "ninguem@x.com", senha: "12345678" }); assert.equal(r.s, 401); ok("login inválido");

    r = await ti("/api/entrar", "POST", { email, senha }); assert.equal(r.s, 200); assert.equal(r.d.papel, "tecnico"); ok("login da equipe de TI");
    r = await ana("/api/registrar", "POST", { nome: "Ana Souza", email: "ana@x.com", senha: "12345678" }); assert.equal(r.s, 201); assert.equal(r.d.papel, "solicitante");
    r = await bia("/api/registrar", "POST", { nome: "Bia Lima", email: "bia@x.com", senha: "12345678" }); assert.equal(r.s, 201);
    r = await anon("/api/registrar", "POST", { nome: "Ana Souza", email: "ana@x.com", senha: "12345678" }); assert.equal(r.s, 409);
    r = await anon("/api/registrar", "POST", { nome: "A", email: "ruim", senha: "1" }); assert.equal(r.s, 400); ok("cadastro e validações");

    const dados = { setor: "Sala 12", categoria: "Projetor ou TV", prioridade: "Alta", descricao: "Projetor sem imagem desde cedo" };
    r = await ana("/api/chamados", "POST", { ...dados, categoria: "Inventada" }); assert.equal(r.s, 400);
    r = await ana("/api/chamados", "POST", { ...dados, descricao: "curto" }); assert.equal(r.s, 400);
    r = await ana("/api/chamados", "POST", dados); assert.equal(r.s, 201); const id = r.d.id; assert.equal(r.d.status, "Aberto"); assert.ok(r.d.prazo); ok("abrir chamado");
    assert.match(r.d.bot, /Vamos resolver o seu chamado/); assert.match(r.d.bot, /Ana/); assert.equal(r.d.historico.at(-1).por, "Bot SOS"); ok("Bot SOS responde ao abrir o chamado");
    r = await bia("/api/chamados"); assert.equal(r.d.length, 0); r = await ana("/api/chamados"); assert.equal(r.d.length, 1); r = await ti("/api/chamados"); assert.equal(r.d.length, 1); ok("privacidade entre usuários");
    r = await bia(`/api/chamados/${id}`, "PATCH", { status: "Cancelado" }); assert.equal(r.s, 404); r = await bia(`/api/chamados/${id}/comentarios`, "POST", { texto: "oi" }); assert.equal(r.s, 404); ok("outro usuário não mexe no chamado");
    r = await ana(`/api/chamados/${id}`, "PATCH", { status: "Resolvido" }); assert.equal(r.s, 403); r = await ana(`/api/chamados/${id}`, "PATCH", { prioridade: "Baixa" }); assert.equal(r.s, 403); ok("solicitante não resolve nem muda prioridade");
    r = await ti(`/api/chamados/${id}`, "PATCH", { assumir: true, status: "Em andamento" }); assert.equal(r.s, 200); assert.equal(r.d.responsavel, "Equipe de TI"); assert.equal(r.d.status, "Em andamento"); ok("TI assume e atualiza");
    r = await ti(`/api/chamados/${id}`, "PATCH", { status: "Resolvido" }); assert.equal(r.s, 400); ok("resolver exige nota");
    r = await ti(`/api/chamados/${id}`, "PATCH", { status: "Resolvido", nota: "Troquei o cabo HDMI", prioridade: "Média" }); assert.equal(r.s, 200); assert.equal(r.d.prioridade, "Média"); ok("resolver com nota");
    r = await ana(`/api/chamados/${id}/comentarios`, "POST", { texto: "Obrigada!" }); assert.equal(r.s, 200); assert.match(r.d.historico.at(-1).texto, /Obrigada/); ok("comentário");
    r = await ana(`/api/chamados/${id}`, "PATCH", { status: "Aberto" }); assert.equal(r.s, 403);
    r = await ana(`/api/chamados/${id}`, "PATCH", { status: "Aberto", nota: "Voltou a falhar" }); assert.equal(r.s, 200); assert.equal(r.d.status, "Aberto"); ok("reabrir com motivo");
    r = await ana(`/api/chamados/${id}`, "PATCH", { status: "Cancelado" }); assert.equal(r.s, 200); assert.equal(r.d.status, "Cancelado"); ok("cancelar");
    r = await ana("/api/exportar.csv"); assert.equal(r.s, 403); r = await ti("/api/exportar.csv"); assert.equal(r.s, 200); assert.match(r.d, /Projetor sem imagem/); ok("exportação só para TI");

    const tokenAna = (await ana("/api/eu")).cookie();
    r = await ana("/api/senha", "POST", { atual: "errada123", nova: "novasenha1" }); assert.equal(r.s, 403);
    r = await ana("/api/senha", "POST", { atual: "12345678", nova: "novasenha1" }); assert.equal(r.s, 200);
    assert.equal(await (await fetch(BASE + "/api/eu", { headers: { Cookie: tokenAna } })).json(), null); ok("trocar senha derruba sessões antigas");
    r = await anon("/api/entrar", "POST", { email: "ana@x.com", senha: "novasenha1" }); assert.equal(r.s, 200); ok("login com a nova senha");
    const t2 = (await ti("/api/eu")).cookie(); r = await ti("/api/sair", "POST", {}); assert.equal(r.s, 200);
    assert.equal(await (await fetch(BASE + "/api/eu", { headers: { Cookie: t2 } })).json(), null); ok("sair invalida a sessão");
    for (let i = 0; i < 5; i++) await anon("/api/entrar", "POST", { email: "ana@x.com", senha: "errada!!" });
    r = await anon("/api/entrar", "POST", { email: "ana@x.com", senha: "novasenha1" }); assert.equal(r.s, 429); ok("bloqueio após 5 tentativas");
    r = await anon("/api/registrar", "POST", { nome: "Bot", email: "b1@x.com", senha: "12345678" });
    for (let i = 2; i < 6; i++) r = await anon("/api/registrar", "POST", { nome: "Bot", email: `b${i}@x.com`, senha: "12345678" });
    assert.equal(r.s, 429); ok("limite de cadastros por computador");
    srv.kill();
    let temSqlite = true; try { require("node:sqlite"); } catch { temSqlite = false; }
    if (!temSqlite) console.log("  --  modo SQLite pulado (precisa do Node 22.13 ou mais novo)");
    else {
        const D2 = fs.mkdtempSync(path.join(os.tmpdir(), "sos-sql-")), P2 = PORTA + 1, B2 = `http://localhost:${P2}`;
        const subir = async () => { const p = spawn(process.execPath, ["server.js"], { cwd: __dirname, env: { ...process.env, PORT: P2, DATA_DIR: D2, ARMAZENAMENTO: "sqlite" } }); let o = ""; p.stdout.on("data", (d) => (o += d)); p.stderr.on("data", (d) => (o += d)); for (let i = 0; i < 60 && !/no ar/.test(o); i++) await new Promise((r) => setTimeout(r, 100)); assert.match(o, /SQLite/); return p; };
        const chamar = async (cam, m, corpo, ck) => { const r = await fetch(B2 + cam, { method: m, headers: { "Content-Type": "application/json", ...(ck ? { Cookie: ck } : {}) }, body: corpo ? JSON.stringify(corpo) : undefined }); return { s: r.status, d: await r.json(), ck: (r.headers.get("set-cookie") || "").split(";")[0] }; };
        let p2 = await subir();
        let rr = await chamar("/api/registrar", "POST", { nome: "Caio Reis", email: "caio@x.com", senha: "12345678" }); assert.equal(rr.s, 201);
        rr = await chamar("/api/chamados", "POST", dados, rr.ck); assert.equal(rr.s, 201);
        p2.kill(); await new Promise((r) => setTimeout(r, 300)); p2 = await subir();
        rr = await chamar("/api/entrar", "POST", { email: "caio@x.com", senha: "12345678" }); assert.equal(rr.s, 200);
        rr = await chamar("/api/chamados", "GET", null, rr.ck); assert.equal(rr.d.length, 1); assert.equal(rr.d[0].historico.length, 2); assert.ok(fs.existsSync(path.join(D2, "sos.db"))); p2.kill();
        ok("modo SQLite guarda contas e chamados entre reinícios");
    }
    console.log(`\n${n} verificações passaram.`);
})().then(() => { srv.kill(); process.exit(0); }).catch((e) => { console.error("\nFALHOU:", e.message, "\n", e.stack.split("\n")[1]); srv.kill(); process.exit(1); });
