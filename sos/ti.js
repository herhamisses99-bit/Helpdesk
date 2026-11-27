"use strict";
/* Cria ou redefine uma conta da equipe de TI. Pare o servidor antes.  Uso: node ti.js email@escola.com "Nome" [senha]
   Usa o mesmo armazenamento do servidor (defina ARMAZENAMENTO=sqlite se for o seu caso). */
const fs = require("node:fs"), path = require("node:path"), crypto = require("node:crypto");
const [email, nome = "Equipe de TI", senhaArg] = process.argv.slice(2);
if (!email) { console.log('Uso: node ti.js email@escola.com "Nome" [senha]'); process.exit(1); }
const DIR = process.env.DATA_DIR || path.join(__dirname, "data");
fs.mkdirSync(DIR, { recursive: true });
const { db, salvar } = require("./armazenamento")(DIR, process.env.ARMAZENAMENTO);
const senha = senhaArg || crypto.randomBytes(6).toString("base64url"), sal = crypto.randomBytes(16).toString("hex");
const h = sal + ":" + crypto.scryptSync(senha, sal, 32).toString("hex");
const u = db.usuarios.find((x) => x.email === email.toLowerCase());
if (u) Object.assign(u, { papel: "tecnico", senha: h, sv: (u.sv || 0) + 1 });
else db.usuarios.push({ id: db.usuarios.reduce((m, x) => Math.max(m, x.id), 0) + 1, nome, email: email.toLowerCase(), papel: "tecnico", senha: h, sv: 0 });
salvar();
console.log(`Conta de TI pronta.\n  e-mail: ${email.toLowerCase()}\n  senha:  ${senha}`);
