import fs from 'node:fs';
import path from 'node:path';

const KEEP_DAYS = 3;
const KEEP_MONTHS = 2;

const [, , source, dir] = process.argv;
const now = process.env.BACKUP_NOW ? new Date(process.env.BACKUP_NOW) : new Date();
const text = fs.readFileSync(source, 'utf8');
const blob = JSON.parse(text);
if (blob.v !== 2 || !blob.slots?.length || !blob.iv || !blob.data) throw new Error('data.enc.json inválido, backup cancelado');

const month = (d) => new Date(d).toLocaleDateString('sv-SE', { timeZone: 'America/Sao_Paulo' }).slice(0, 7);
const indexFile = path.join(dir, 'index.json');
const old = fs.existsSync(indexFile) ? JSON.parse(fs.readFileSync(indexFile, 'utf8')).items : [];

const at = now.toISOString();
const stamp = at.slice(0, 19).replace(/:/g, '-');
const items = [...old, { file: `12h-${stamp}.json`, at, kind: '12h' }];
if (!old.some((x) => x.kind === 'mes' && month(x.at) === month(now))) {
  items.push({ file: `mes-${month(now)}.json`, at, kind: 'mes' });
}
for (const x of items.slice(old.length)) fs.writeFileSync(path.join(dir, x.file), text);

const limit = now.getTime() - KEEP_DAYS * 86400000;
const recent = items.filter((x) => x.kind === '12h' && new Date(x.at).getTime() > limit);
const monthly = items.filter((x) => x.kind === 'mes').sort((a, b) => a.at.localeCompare(b.at)).slice(-KEEP_MONTHS);
const keep = [...recent, ...monthly].filter((x) => fs.existsSync(path.join(dir, x.file)));
const names = new Set(keep.map((x) => x.file));

for (const f of fs.readdirSync(dir)) {
  if (/^(12h|mes)-.*\.json$/.test(f) && !names.has(f)) fs.unlinkSync(path.join(dir, f));
}
fs.writeFileSync(indexFile, `${JSON.stringify({ last: at, items: keep }, null, 2)}\n`);
console.log(`${keep.length} backups guardados`);
