"use strict";
/* Camada de armazenamento dos dados (contas de login e chamados).
   "json"   (padrão): data/db.json, com cópia automática em db.bak.json.
   "sqlite" (ARMAZENAMENTO=sqlite): data/sos.db, banco de verdade. Exige Node.js 22.13 ou mais novo.
   Ao ligar o modo sqlite pela primeira vez, os dados do db.json são importados sozinhos. */
const fs = require("node:fs"), path = require("node:path");

module.exports = function abrir(DIR, modoPedido) {
    const modo = String(modoPedido || "json").toLowerCase() === "sqlite" ? "sqlite" : "json";
    const ARQ = path.join(DIR, "db.json");
    const lerJson = () => {
        if (!fs.existsSync(ARQ)) return { usuarios: [], chamados: [] };
        try { return JSON.parse(fs.readFileSync(ARQ, "utf8")); }
        catch { console.error(`\nO arquivo ${ARQ} está corrompido.\nCopie ${path.join(DIR, "db.bak.json")} por cima dele e inicie de novo.\n`); process.exit(1); }
    };
    let db, salvar, importar = false;

    if (modo === "json") {
        db = lerJson();
        salvar = () => {
            if (fs.existsSync(ARQ)) fs.copyFileSync(ARQ, path.join(DIR, "db.bak.json"));
            fs.writeFileSync(ARQ + ".tmp", JSON.stringify(db, null, 1)); fs.renameSync(ARQ + ".tmp", ARQ);
        };
    } else {
        let DatabaseSync;
        try { ({ DatabaseSync } = require("node:sqlite")); }
        catch { console.error("\nO modo SQLite precisa do Node.js 22.13 ou mais novo (https://nodejs.org).\nAtualize o Node ou rode sem ARMAZENAMENTO=sqlite para usar o modo JSON.\n"); process.exit(1); }
        const sql = new DatabaseSync(path.join(DIR, "sos.db"));
        sql.exec(`PRAGMA journal_mode = WAL;
            CREATE TABLE IF NOT EXISTS usuarios (id INTEGER PRIMARY KEY, nome TEXT NOT NULL, email TEXT NOT NULL UNIQUE, papel TEXT NOT NULL, senha TEXT NOT NULL, sv INTEGER NOT NULL DEFAULT 0);
            CREATE TABLE IF NOT EXISTS chamados (id INTEGER PRIMARY KEY, usuario_id INTEGER NOT NULL, nome TEXT NOT NULL, setor TEXT NOT NULL, categoria TEXT NOT NULL, prioridade TEXT NOT NULL, descricao TEXT NOT NULL, status TEXT NOT NULL, responsavel TEXT, data_criacao TEXT NOT NULL);
            CREATE TABLE IF NOT EXISTS historico (id INTEGER PRIMARY KEY AUTOINCREMENT, chamado_id INTEGER NOT NULL, data TEXT NOT NULL, por TEXT NOT NULL, texto TEXT NOT NULL);`);
        const us = sql.prepare("SELECT * FROM usuarios ORDER BY id").all();
        if (us.length) {
            const hist = new Map();
            for (const h of sql.prepare("SELECT * FROM historico ORDER BY id").all()) {
                if (!hist.has(h.chamado_id)) hist.set(h.chamado_id, []);
                hist.get(h.chamado_id).push({ data: h.data, por: h.por, texto: h.texto });
            }
            db = {
                usuarios: us.map((u) => ({ id: u.id, nome: u.nome, email: u.email, papel: u.papel, senha: u.senha, sv: u.sv })),
                chamados: sql.prepare("SELECT * FROM chamados ORDER BY id").all().map((c) => ({ id: c.id, usuarioId: c.usuario_id, nome: c.nome, setor: c.setor, categoria: c.categoria, prioridade: c.prioridade, descricao: c.descricao, status: c.status, responsavel: c.responsavel, dataCriacao: c.data_criacao, historico: hist.get(c.id) || [] })),
            };
        } else { db = lerJson(); importar = true; } // primeira vez: traz os dados do db.json, se houver
        salvar = () => { // grava tudo numa transação: ou entra completo ou não entra nada
            sql.exec("BEGIN");
            try {
                sql.exec("DELETE FROM historico");
                const iu = sql.prepare("INSERT OR REPLACE INTO usuarios (id, nome, email, papel, senha, sv) VALUES (?, ?, ?, ?, ?, ?)");
                const ic = sql.prepare("INSERT OR REPLACE INTO chamados (id, usuario_id, nome, setor, categoria, prioridade, descricao, status, responsavel, data_criacao) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)");
                const ih = sql.prepare("INSERT INTO historico (chamado_id, data, por, texto) VALUES (?, ?, ?, ?)");
                db.usuarios.forEach((u) => iu.run(u.id, u.nome, u.email, u.papel, u.senha, u.sv || 0));
                db.chamados.forEach((c) => { ic.run(c.id, c.usuarioId, c.nome, c.setor, c.categoria, c.prioridade, c.descricao, c.status, c.responsavel ?? null, c.dataCriacao); c.historico.forEach((h) => ih.run(c.id, h.data, h.por, h.texto)); });
                sql.exec("COMMIT");
            } catch (e) { sql.exec("ROLLBACK"); throw e; }
        };
    }
    db.usuarios ||= []; db.chamados ||= [];
    db.chamados.forEach((c) => { c.historico = (c.historico || []).map((h) => ({ data: h.data, por: h.por, texto: h.texto || "Status: " + h.status })); }); // migra versões antigas
    if (importar) salvar();
    return { db, salvar, modo };
};
