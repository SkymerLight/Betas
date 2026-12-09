// Recupera a senha principal usando outra senha cadastrada (ex.: a de uma senha secundária).
// Abre a chave dos dados com a senha que você sabe e grava uma senha nova no lugar da principal.
// Os membros não mudam. Uso (no PowerShell, dentro da pasta do projeto):
//   node tools/recuperar-senha.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { webcrypto as crypto } from 'node:crypto';

const FILE = process.argv[2] || 'data.enc.json';
const ITERATIONS = 250000;
const te = new TextEncoder();
const b64 = (b) => Buffer.from(b).toString('base64');
const ub = (s) => Buffer.from(s, 'base64');

// Lê uma senha sem mostrar o que é digitado
function ask(question) {
  return new Promise((resolve) => {
    process.stdout.write(question);
    const stdin = process.stdin;
    stdin.setRawMode(true);
    stdin.resume();
    stdin.setEncoding('utf8');
    let value = '';
    const onData = (ch) => {
      if (ch === '\r' || ch === '\n') {
        stdin.setRawMode(false);
        stdin.pause();
        stdin.removeListener('data', onData);
        process.stdout.write('\n');
        resolve(value);
      } else if (ch === '\u0003') {
        process.stdout.write('\n');
        process.exit(1);
      } else if (ch === '\u0008' || ch === '\u007f') {
        if (value) { value = value.slice(0, -1); process.stdout.write('\b \b'); }
      } else {
        value += ch;
        process.stdout.write('*'.repeat(ch.length));
      }
    };
    stdin.on('data', onData);
  });
}

async function pwKey(pw, salt, iter, usage) {
  const base = await crypto.subtle.importKey('raw', te.encode(pw), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'PBKDF2', salt, iterations: iter, hash: 'SHA-256' },
    base, { name: 'AES-GCM', length: 256 }, false, [usage]);
}

// Para testes automáticos: RECUP_KNOWN e RECUP_NEW pulam as perguntas
const env = process.env;
if (!(env.RECUP_KNOWN && env.RECUP_NEW) && !process.stdin.isTTY) {
  console.error('Rode este script no PowerShell (ou Prompt de Comando), não no Git Bash.');
  process.exit(1);
}

const blob = JSON.parse(readFileSync(FILE, 'utf8'));
if (blob.v !== 2) { console.error('Formato de dados não suportado.'); process.exit(1); }

const known = env.RECUP_KNOWN || await ask('Senha que você sabe (ex.: a da Michele): ');
let dek = null;
let opened = null;
for (const sl of blob.slots) {
  try {
    const k = await pwKey(known, ub(sl.salt), sl.iter, 'decrypt');
    dek = new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: ub(sl.iv) }, k, ub(sl.key)));
    opened = sl;
    break;
  } catch {}
}
if (!dek) { console.error('Essa senha não abre o painel.'); process.exit(1); }
console.log(`OK, abriu com a senha de "${opened.label}".`);

const admins = blob.slots.map((sl, i) => ({ sl, i })).filter(({ sl, i }) => sl.role === 'admin' || (!sl.role && i === 0));
const target = admins[0];
if (!target) { console.error('Não achei a senha principal no arquivo.'); process.exit(1); }

const pw1 = env.RECUP_NEW || await ask(`Nova senha para "${target.sl.label}" (principal): `);
const pw2 = env.RECUP_NEW || await ask('Repita a nova senha: ');
if (pw1.length < 6) { console.error('Use pelo menos 6 caracteres.'); process.exit(1); }
if (pw1 !== pw2) { console.error('As senhas não conferem.'); process.exit(1); }

const salt = crypto.getRandomValues(new Uint8Array(16));
const iv = crypto.getRandomValues(new Uint8Array(12));
const key = await pwKey(pw1, salt, ITERATIONS, 'encrypt');
const wrapped = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, dek);
blob.slots[target.i] = {
  id: target.sl.id, label: target.sl.label, role: 'admin',
  iter: ITERATIONS, salt: b64(salt), iv: b64(iv), key: b64(wrapped),
};
// Marca os dados como alterados agora, para quem estiver com o painel aberto receber o aviso de conflito
const dk = await crypto.subtle.importKey('raw', dek, 'AES-GCM', false, ['encrypt', 'decrypt']);
const data = JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: ub(blob.iv) }, dk, ub(blob.data))));
data.updatedAt = new Date().toISOString();
data.updatedBy = 'Recuperação de senha';
const dataIv = crypto.getRandomValues(new Uint8Array(12));
blob.iv = b64(dataIv);
blob.data = b64(await crypto.subtle.encrypt({ name: 'AES-GCM', iv: dataIv }, dk, te.encode(JSON.stringify(data))));

writeFileSync(FILE, JSON.stringify(blob, null, 2) + '\n');
console.log(`Pronto: a senha de "${target.sl.label}" foi trocada em ${FILE}.`);
console.log('Agora é só enviar para o GitHub (commit + push).');
