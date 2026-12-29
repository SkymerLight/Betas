'use strict';

const REPO = 'SkymerLight/Betas';
const BRANCH = 'main';
const DATA_FILE = 'data.enc.json';
const ITERATIONS = 250000;
const CATS = { betas: 'Betas', similar: 'Similar' };
const PLATFORMS = {
  android: { label: 'Android' },
  tablet: { label: 'Android · Tablet' },
  ios: { label: 'iOS' },
  desktop: { label: 'Desktop' },
  similar: { label: 'Similar' },
};
const ICONS = {
  shield: '<path d="M12 3l7.500 2.800v5.700c0 4.600-3 7.800-7.500 9.500-4.500-1.700-7.500-4.900-7.500-9.500V5.800z"/>',
  undo: '<path d="M4 5v5h5M4.600 10a8 8 0 1 1-.4 4.500"/>',
  clock: '<circle cx="12" cy="12" r="8.500"/><path d="M12 7v5l3.500 2"/>',
  mail: '<rect x="3" y="5" width="18" height="14" rx="2.500"/><path d="m4 7.500 8 6 8-6"/>',
  discord: '<path d="M8.300 17.200c2.400.8 5 .8 7.400 0M8 6.300c-1.200.3-2.300.7-3.300 1.300C3.100 10.500 2.500 13.600 2.700 17c1.400 1 2.900 1.700 4.600 2.100l1-1.900M16 6.300c1.200.3 2.300.7 3.300 1.300 1.600 2.900 2.200 6 2 9.400-1.400 1-2.900 1.700-4.600 2.100l-1-1.900M8 6.300l.6 1.200a16 16 0 0 1 6.800 0l.6-1.200M9.200 12.600h.01M14.800 12.600h.01"/>',
  box: '<path d="M4 8l8-4.500L20 8v8l-8 4.500L4 16zM4 8l8 4.500L20 8M12 12.500v8"/>',
  crown: '<path d="M4 18h16l1-10-5 4-4-7-4 7-5-4z"/>',
  funnel: '<path d="M4 5h16l-6.500 7.500V19l-3-1.500v-5z"/>',
  android: '<path d="M4 17a8 8 0 0 1 16 0zM7 6l2 3.5M17 6l-2 3.5M9 14h.01M15 14h.01"/>',
  tablet: '<rect x="4" y="3" width="16" height="18" rx="2.5"/><path d="M11 18h2"/>',
  ios: '<rect x="7" y="2.5" width="10" height="19" rx="2.8"/><path d="M11 5.5h2"/>',
  desktop: '<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M9 20h6M12 16v4"/>',
  similar: '<path d="M12 3l2.4 6.6L21 12l-6.6 2.4L12 21l-2.4-6.6L3 12l6.6-2.4z"/>',
  copy: '<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h10"/>',
  check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
  calendar: '<rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M3.5 10h17M8 2.5V6M16 2.5V6"/>',
  pencil: '<path d="M4 20l1-4.5L16.5 4 20 7.5 8.5 19z"/>',
  trash: '<path d="M4 7h16M9 7V4h6v3M6.5 7l1 13h9l1-13"/>',
};
const ROLES = {
  admin: { label: 'GM', rank: 5 },
  adm: { label: 'ADM', rank: 4 },
  gerente: { label: 'Gerente', rank: 3 },
  supervisor: { label: 'Supervisor', rank: 2 },
  moderador: { label: 'Moderador', rank: 1 },
};
const PERMS = {
  deliver: ['Entregar VIP', 'Marcar entregue, mudar a data e desfazer'],
  absent: ['Marcar "Não trabalhou"', 'Registrar e apagar faltas'],
  add: ['Adicionar membros', 'Cadastrar gente nova em Betas e Similar'],
  edit: ['Editar membros', 'Nome, ID, e-mail, plataformas e observação'],
  remove: ['Retirar membros', 'Retirar da equipe e excluir cadastro'],
  report: ['Copiar relatório e menções', 'Copiar a lista inteira de uma vez'],
  save: ['Salvar no GitHub', 'Com token próprio; sem isso, a mudança fica só no aparelho da pessoa'],
  export: ['Exportar backup', 'Baixar um arquivo com todos os membros'],
  history: ['Ver o Histórico', 'Quem alterou o quê e quando'],
  revert: ['Reverter alterações', 'Precisa também de Ver o Histórico'],
  backup: ['Restaurar backups', 'Precisa também de Ver o Histórico'],
  invite: ['Criar usuário e senha', 'Dar acesso a alguém, com cargo até o próprio nível'],
  reset: ['Trocar senha de outra pessoa', 'Definir uma senha nova para quem está abaixo'],
  access: ['Mudar cargo e remover pessoas', 'Só de quem está abaixo, com cargo até o próprio nível'],
};
const BASIC = ['deliver', 'absent', 'add', 'edit', 'remove', 'report', 'save', 'export'];
const DEFAULT_PERMS = {
  moderador: BASIC,
  supervisor: [...BASIC, 'history'],
  gerente: [...BASIC, 'history', 'revert'],
  adm: [...BASIC, 'history', 'revert', 'backup', 'invite', 'reset', 'access'],
};
const CYCLE_DAYS = 30;
const SOON_DAYS = 5;
const IDLE_CYCLES = 2;
const IDLE_DAYS = CYCLE_DAYS * IDLE_CYCLES;

const LS = {
  local: 'vip.localBlob',
  dirty: 'vip.dirty',
  pw: 'vip.pw',
  token: 'vip.ghToken',
  tab: 'vip.tab',
  sort: 'vip.sort',
  user: 'vip.user',
  slot: 'vip.slot',
  scene: 'vip.scene',
  last: 'vip.lastCopied',
};

let state = null;
let password = null;
let remoteBlob = null;
let baseUpdatedAt = null;
let currentCat = lsGet(LS.tab) || 'betas';
let lastCopied = (() => { try { return JSON.parse(lsGet(LS.last)) || {}; } catch { return {}; } })();

let filter = 'all';
let dayFilter = null;
let shown = [];

const $ = (s) => document.querySelector(s);

function lsGet(k) { try { return localStorage.getItem(k); } catch { return null; } }
function lsSet(k, v) { try { localStorage.setItem(k, v); } catch {} }
function lsDel(k) { try { localStorage.removeItem(k); } catch {} }

function fmtDate(iso) {
  return new Date(iso).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
}
function toLocalInput(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
}
function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
function uid() { return Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4); }
function cleanDiscord(v) {
  const digits = String(v).match(/\d{5,}/);
  return digits ? digits[0] : String(v).trim();
}

function toast(msg, actions = []) {
  const t = $('#toast');
  t.textContent = '';
  const text = document.createElement('span');
  text.textContent = msg;
  t.append(text);
  for (const a of actions) {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = a.label;
    b.addEventListener('click', () => { t.hidden = true; a.onClick(); });
    t.append(b);
  }
  t.hidden = false;
  clearTimeout(toast._t);
  toast._t = setTimeout(() => { t.hidden = true; }, actions.length ? 7000 : 2400);
}

async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const ta = document.createElement('textarea');
    ta.value = text;
    document.body.appendChild(ta);
    ta.select();
    document.execCommand('copy');
    ta.remove();
  }
}

const te = new TextEncoder();
const td = new TextDecoder();
const b64 = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf)));
const unb64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
const rand = (n) => crypto.getRandomValues(new Uint8Array(n));

let dekRaw = null;
let slots = [];
let mySlotId = null;

async function pwKey(pw, salt, iter) {
  const base = await crypto.subtle.importKey('raw', te.encode(pw), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt, iterations: iter, hash: 'SHA-256' },
    base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}
const dataKey = (raw) => crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['encrypt', 'decrypt']);

async function makeSlot(label, pw, id = uid(), role = 'moderador') {
  const salt = rand(16);
  const iv = rand(12);
  const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await pwKey(pw, salt, ITERATIONS), dekRaw);
  return { id, label, role, iter: ITERATIONS, salt: b64(salt), iv: b64(iv), key: b64(ct) };
}

async function encryptData(obj) {
  const iv = rand(12);
  const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await dataKey(dekRaw), te.encode(JSON.stringify(obj)));
  return { v: 2, slots, iv: b64(iv), data: b64(ct) };
}

const userKey = (name) => String(name || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().replace(/\s+/g, ' ').toLowerCase();
const byUser = (name) => (sl) => userKey(sl.label) === userKey(name);
const bySlot = (id) => (sl) => sl.id === id;

async function openBlob(blob, pw, match = () => true) {
  if (blob.v !== 2) {
    const key = await pwKey(pw, unb64(blob.salt), blob.iter);
    const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(blob.iv) }, key, unb64(blob.data));
    return { data: JSON.parse(td.decode(pt)), dek: null, slots: null, slotId: null };
  }
  for (const sl of blob.slots.filter(match)) {
    let dek;
    try {
      const k = await pwKey(pw, unb64(sl.salt), sl.iter);
      dek = new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(sl.iv) }, k, unb64(sl.key)));
    } catch { continue; }
    const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(blob.iv) }, await dataKey(dek), unb64(blob.data));
    return { data: JSON.parse(td.decode(pt)), dek, slots: blob.slots, slotId: sl.id };
  }
  throw new DOMException('Senha incorreta', 'OperationError');
}

function ghHeaders() {
  return {
    Accept: 'application/vnd.github+json',
    Authorization: `Bearer ${lsGet(LS.token)}`,
    'X-GitHub-Api-Version': '2022-11-28',
  };
}

async function ghGetFile() {
  const r = await fetch(`https://api.github.com/repos/${REPO}/contents/${DATA_FILE}?ref=${BRANCH}`,
    { headers: ghHeaders(), cache: 'no-store' });
  if (r.status === 404) return null;
  if (!r.ok) throw new Error(`GitHub ${r.status}`);
  const j = await r.json();
  return { sha: j.sha, blob: JSON.parse(atob(j.content.replace(/\n/g, ''))) };
}

async function loadRemote() {
  if (lsGet(LS.token)) {
    try { const f = await ghGetFile(); if (f) return f.blob; } catch {}
  }
  const r = await fetch(`${DATA_FILE}?t=${Date.now()}`, { cache: 'no-store' });
  if (!r.ok) throw new Error('Não foi possível carregar os dados.');
  return r.json();
}

const AUTOSAVE_MS = 10000;
let autoTimer = null;
let saving = false;

function scheduleAutoSave() {
  clearTimeout(autoTimer);
  autoTimer = null;
  if (!lsGet(LS.token) || !can('save')) return;
  autoTimer = setTimeout(() => { autoTimer = null; saveToGitHub({ auto: true }); }, AUTOSAVE_MS);
  renderSync();
}

async function saveToGitHub({ force = false, auto = false } = {}) {
  if (!can('save')) { if (!auto) need('save'); return; }
  if (!lsGet(LS.token)) { if (!auto) openTokenModal(true); return; }
  if (saving) { if (auto) scheduleAutoSave(); return; }
  if (auto && !lsGet(LS.dirty)) return;
  clearTimeout(autoTimer);
  autoTimer = null;
  saving = true;
  const savedAt = state.updatedAt;
  const btn = $('#saveGh');
  btn.disabled = true;
  btn.querySelector('span').textContent = 'Salvando…';
  renderSync();
  try {
    const current = await ghGetFile();
    if (current && !force) {
      let remote;
      try { remote = await openBlob(current.blob, password, bySlot(mySlotId)); } catch {
        throw new Error('sua senha não abre mais a versão do GitHub (foi removida ou trocada).');
      }
      if (remote.data.updatedAt > baseUpdatedAt && remote.data.updatedAt !== state.updatedAt) {
        openConflict(remote, current.blob);
        return;
      }
    }
    if (current && force) {
      let lost;
      try { lost = await openBlob(current.blob, password, bySlot(mySlotId)); } catch {
        throw new Error('sua senha não abre mais a versão do GitHub (foi removida ou trocada).');
      }
      adoptAccess(lost);
      state.log = mergeLogs(lost.data.log, state.log);
      addLog(`Sobrescreveu a versão de ${lost.data.updatedBy || 'outra pessoa'}`, diffMembers(lost.data.members, state.members));
    }
    const blob = await encryptData(state);
    const body = {
      message: `Atualiza membros (${new Date().toLocaleString('pt-BR')})`,
      content: btoa(JSON.stringify(blob, null, 2) + '\n'),
      branch: BRANCH,
    };
    if (current) body.sha = current.sha;
    const r = await fetch(`https://api.github.com/repos/${REPO}/contents/${DATA_FILE}`,
      { method: 'PUT', headers: ghHeaders(), body: JSON.stringify(body) });
    if (r.status === 401 || r.status === 403 || r.status === 404) throw new Error('token sem permissão de escrita neste repositório.');
    if (r.status === 409) throw new Error('o arquivo mudou no GitHub enquanto salvava, tente de novo.');
    if (!r.ok) throw new Error(`GitHub respondeu ${r.status}`);
    remoteBlob = blob;
    baseUpdatedAt = savedAt;
    if (state.updatedAt === savedAt) lsDel(LS.dirty);
    if (!auto) toast('Salvo no GitHub ✓');
  } catch (e) {
    toast((auto ? 'Erro no salvamento automático: ' : 'Erro ao salvar: ') + e.message);
  } finally {
    saving = false;
    btn.disabled = false;
    btn.querySelector('span').textContent = 'Salvar';
    if (lsGet(LS.dirty) && state.updatedAt !== savedAt) scheduleAutoSave();
    renderSync();
  }
}

function openConflict(remote, blob) {
  const who = remote.data.updatedBy ? ` por <b>${esc(remote.data.updatedBy)}</b>` : '';
  openModal('Outra pessoa salvou antes', `
    <p>O painel foi salvo no GitHub${who} em <b>${esc(fmtDate(remote.data.updatedAt))}</b>, depois que você abriu.</p>
    <p class="muted">Se você sobrescrever, as alterações dessa pessoa serão perdidas. Se carregar a versão do GitHub,
      as suas alterações não salvas é que serão perdidas.</p>`, [
    {
      label: 'Carregar versão do GitHub', cls: 'left', onClick: () => {
        applyOpened(remote);
        remoteBlob = blob;
        baseUpdatedAt = remote.data.updatedAt;
        lsSet(LS.local, JSON.stringify(blob));
        lsDel(LS.dirty);
        render();
        toast('Versão do GitHub carregada');
      },
    },
    { label: 'Cancelar' },
    { label: 'Sobrescrever', cls: 'danger', onClick: () => { setTimeout(() => saveToGitHub({ force: true }), 0); } },
  ]);
}

async function commit(text = '') {
  addLog(text, diffMembers(JSON.parse(committed), state.members));
  committed = JSON.stringify(state.members);
  state.updatedAt = new Date().toISOString();
  const me = slots.find((x) => x.id === mySlotId);
  if (me) state.updatedBy = me.label;
  lsSet(LS.local, JSON.stringify(await encryptData(state)));
  lsSet(LS.dirty, '1');
  render();
  scheduleAutoSave();
}

function applyOpened(o) {
  permDraft = null;
  state = o.data;
  committed = JSON.stringify(state.members);
  if (o.dek) {
    dekRaw = o.dek;
    slots = o.slots.map((x, i) => (ROLES[x.role] ? x : { ...x, role: !x.role && i === 0 ? 'admin' : 'moderador' }));
    mySlotId = o.slotId;
  }
}

function mySlot() { return slots.find((x) => x.id === mySlotId); }
function isAdmin() { const me = mySlot(); return Boolean(me && me.role === 'admin'); }
function permsOf(role) {
  if (role === 'admin') return Object.fromEntries(Object.keys(PERMS).map((k) => [k, true]));
  const saved = state?.perms?.[role];
  if (saved) return { invite: Boolean(saved.access), reset: Boolean(saved.access), ...saved };
  return Object.fromEntries((DEFAULT_PERMS[role] || []).map((k) => [k, true]));
}
function can(perm) { const me = mySlot(); return Boolean(me && permsOf(me.role)[perm]); }
function need(perm) {
  if (can(perm)) return true;
  toast('Seu cargo não tem permissão para isso');
  return false;
}

async function unlock(pw, remember, match) {
  if (!remoteBlob) remoteBlob = await loadRemote();
  const remote = await openBlob(remoteBlob, pw, match);

  let local = null;
  const raw = lsGet(LS.local);
  if (raw) { try { local = await openBlob(JSON.parse(raw), pw, bySlot(remote.slotId)); } catch {} }

  const useLocal = local && local.data.updatedAt > remote.data.updatedAt;
  applyOpened(useLocal ? local : remote);
  if (useLocal) adoptAccess(remote);
  baseUpdatedAt = remote.data.updatedAt;
  password = pw;

  if (!dekRaw) {
    dekRaw = rand(32);
    const sl = await makeSlot('Principal', pw, uid(), 'admin');
    slots = [sl];
    mySlotId = sl.id;
    lsSet(LS.local, JSON.stringify(await encryptData(state)));
    lsSet(LS.dirty, '1');
    setTimeout(() => toast('Formato atualizado — clique em “Salvar no GitHub”'), 400);
  } else if (useLocal) {
    lsSet(LS.dirty, '1');
  } else {
    lsDel(LS.dirty);
    lsSet(LS.local, JSON.stringify(remoteBlob));
  }
  if (remember) {
    lsSet(LS.pw, pw);
    lsSet(LS.slot, mySlotId);
  }
  lsSet(LS.user, mySlot().label);

  $('#lock').hidden = true;
  $('#app').hidden = false;
  render();
  enter();
  renderBackup();
  loadBackups();
  if (lsGet(LS.dirty)) scheduleAutoSave();
}

$('#lockForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const err = $('#lockErr');
  err.hidden = true;
  try {
    await unlock($('#lockPw').value, $('#lockRemember').checked, byUser($('#lockUser').value));
  } catch (ex) {
    err.textContent = ex instanceof DOMException || ex.name === 'OperationError'
      ? 'Usuário ou senha incorretos.' : ex.message;
    err.hidden = false;
  }
});

function platsOf(m) {
  const list = Array.isArray(m.platforms) ? m.platforms : (m.platform ? [m.platform] : []);
  const valid = list.filter((k) => PLATFORMS[k]);
  if (!valid.length && m.cat === 'similar' && !Array.isArray(m.platforms)) return ['similar'];
  return valid;
}

const icon = (name) => `<svg class="ic i-${name}" viewBox="0 0 24 24" aria-hidden="true">${ICONS[name]}</svg>`;

function platTag(key) {
  const p = PLATFORMS[key];
  if (!p) return '<span class="ptag none">Sem plataforma</span>';
  return `<span class="ptag ${key}">${icon(key)}${p.label}</span>`;
}

function initials(name) {
  const parts = String(name || '').trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return '?';
  return (parts[0][0] + (parts.length > 1 ? parts[parts.length - 1][0] : '')).toUpperCase();
}

function deliveries(m) {
  const list = Array.isArray(m.history) ? m.history : Object.values(m.delivered || {});
  return [...list].sort();
}
function setDeliveries(m, list) {
  m.history = [...list].sort();
  delete m.delivered;
}
function lastDelivery(m) { const h = deliveries(m); return h.length ? h[h.length - 1] : null; }
function dayStart(d) { const x = new Date(d); x.setHours(0, 0, 0, 0); return x; }
function addDays(d, n) { const x = new Date(d); x.setDate(x.getDate() + n); return x; }
function absences(m) {
  const last = lastDelivery(m);
  return [...(m.absences || [])].sort().filter((d) => !last || d > last);
}
function nextDue(m) {
  const abs = absences(m);
  const last = abs.length ? abs[abs.length - 1] : lastDelivery(m);
  return last ? addDays(dayStart(last), CYCLE_DAYS) : null;
}
function daysLeft(m) {
  const n = nextDue(m);
  return n ? Math.round((n - dayStart(new Date())) / 86400000) : null;
}
function fmtDay(d) { return new Date(d).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' }); }
function fmtTime(d) { return new Date(d).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }); }
function isActive(m) { const d = daysLeft(m); return d !== null && d > 0; }
function isDone(m) { return isActive(m) && !absences(m).length; }
function isAbsent(m) { return isActive(m) && absences(m).length > 0; }
function isPending(m) { return !isActive(m); }
function idleSince(m) { return lastDelivery(m) || absences(m)[0] || null; }
function idleDays(m) {
  const since = idleSince(m);
  return since ? Math.round((dayStart(new Date()) - dayStart(since)) / 86400000) : 0;
}
function shouldRemove(m) {
  return !isDone(m) && (absences(m).length >= IDLE_CYCLES || idleDays(m) >= IDLE_DAYS);
}
function isSoon(m) { return isDone(m) && daysLeft(m) <= SOON_DAYS; }
function plural(n, one, many) { return `${n} ${n === 1 ? one : many}`; }

const FILTERS = {
  all: { label: 'Todos', test: () => true },
  pending: { label: 'Pendentes', test: isPending },
  soon: { label: `Vencem em ${SOON_DAYS} dias`, test: isSoon },
  done: { label: 'Em dia', test: isDone },
  absent: { label: 'Não trabalhou', test: (m) => absences(m).length > 0 },
  remove: { label: 'A retirar', test: shouldRemove },
};

function renderSync() {
  const el = $('#syncState');
  let text = 'Sincronizado';
  if (saving) text = 'Salvando no GitHub…';
  else if (lsGet(LS.dirty) && autoTimer) text = 'Salvando em instantes…';
  else if (lsGet(LS.dirty)) text = 'Não salvo no GitHub';
  el.textContent = text;
  el.classList.toggle('dirty', saving || Boolean(lsGet(LS.dirty)));
}

function renderHero(inTab) {
  const today = dayStart(new Date());
  const byDay = {};
  for (const m of inTab) {
    const left = daysLeft(m);
    if (left !== null && left >= 0 && left <= CYCLE_DAYS) byDay[left] = (byDay[left] || 0) + 1;
  }
  $('#agenda').innerHTML = Array.from({ length: CYCLE_DAYS + 1 }, (_, i) => {
    const d = addDays(today, i);
    const n = byDay[i] || 0;
    const week = i === 0 ? 'hoje' : d.toLocaleDateString('pt-BR', { weekday: 'short' }).slice(0, 3);
    return `<button type="button" class="day ${n ? 'has' : ''}" data-day="${i}" aria-pressed="${dayFilter === i}" ${n ? '' : 'disabled'}
      aria-label="${fmtDay(d)}: ${n ? plural(n, 'membro vence', 'membros vencem') : 'ninguém vence'}">
      <small>${week}</small><b>${d.getDate()}</b><i>${n || ''}</i></button>`;
  }).join('');
}

function render() {
  const team = currentCat === 'team';
  if (currentCat === 'history' && !can('history')) currentCat = 'betas';
  const history = currentCat === 'history';
  if (!team && !history && !CATS[currentCat]) currentCat = 'betas';
  document.querySelector('.tab[data-cat="history"]').hidden = !can('history');
  $('#saveGh').hidden = !can('save');
  $('#addBtn').hidden = team || history || !can('add');
  $('#viewMembers').hidden = team || history;
  $('#viewHistory').hidden = !history;
  $('#viewTeam').hidden = !team;
  $('#agenda').hidden = team || history;
  applyScene();
  document.querySelectorAll('.tab').forEach((t) => {
    t.classList.toggle('active', t.dataset.cat === currentCat);
    t.setAttribute('aria-pressed', t.dataset.cat === currentCat);
  });
  for (const cat of Object.keys(CATS)) {
    const ms = state.members.filter((m) => m.cat === cat);
    $(`#count-${cat}`).textContent = `${ms.filter(isDone).length}/${ms.length}`;
  }

  renderSync();
  if (history) { renderHistory(); return; }
  if (team) { renderTeam(); return; }

  const inTab = state.members.filter((m) => m.cat === currentCat);
  if (dayFilter !== null && !inTab.some((m) => daysLeft(m) === dayFilter)) dayFilter = null;
  renderHero(inTab);

  $('#chips').innerHTML = Object.entries(FILTERS).map(([k, f]) => {
    const n = inTab.filter(f.test).length;
    return `<button type="button" class="chip ${k}" data-filter="${k}" aria-pressed="${dayFilter === null && filter === k}">${k === 'all' ? icon('funnel') : ''}${f.label} <b>${n}</b></button>`;
  }).join('');

  const q = $('#search').value.trim().toLowerCase();
  const plat = $('#platFilter').value;
  const sort = $('#sort').value;
  shown = inTab.filter((m) => {
    if (q && !`${m.name || ''} ${m.discord} ${m.email} ${m.note || ''}`.toLowerCase().includes(q)) return false;
    if (dayFilter !== null ? daysLeft(m) !== dayFilter : !FILTERS[filter].test(m)) return false;
    if (plat === 'none') return !platsOf(m).length;
    return plat === 'all' || platsOf(m).includes(plat);
  });
  if (sort === 'urgent') shown.sort((a, b) => (daysLeft(a) ?? 0) - (daysLeft(b) ?? 0));
  if (sort === 'name') shown.sort((a, b) => (a.name || '~').localeCompare(b.name || '~', 'pt-BR'));

  $('#list').innerHTML = shown.map(cardHtml).join('');
  $('#empty').hidden = shown.length > 0;
  const mentions = shown.filter((m) => m.discord).length;
  $('#report').hidden = !can('report');
  $('#mentions').hidden = !mentions || !can('report');
  $('#mentions b').textContent = mentions;
}

function cardState(m) {
  if (shouldRemove(m)) return 'remove';
  if (isAbsent(m)) return 'absent';
  if (isSoon(m)) return 'soon';
  return isDone(m) ? 'ok' : 'pending';
}

function fieldHtml(m, label, val, kind) {
  const on = lastCopied.uid === m.uid && lastCopied.kind === kind ? 'last-field' : '';
  const text = `${icon(kind === 'id' ? 'discord' : 'mail')}<span class="field-text"><small>${label}</small><span class="val">${val ? esc(val) : 'vazio'}</span></span>`;
  if (!val) return `<div class="field empty">${text}</div>`;
  return `<button type="button" class="field f-${kind} ${on}" data-act="copy" data-kind="${kind}" data-uid="${m.uid}" title="${esc(val)}">
    ${text}<span class="cp">${icon('copy')}<span>Copiar</span></span></button>`;
}

function cardHtml(m) {
  const plats = platsOf(m);
  const btn = (act, cls, html, title = '') =>
    `<button type="button" class="btn ${cls}" data-act="${act}" data-uid="${m.uid}" ${title ? `title="${title}" aria-label="${title}"` : ''}>${html}</button>`;
  const deliver = can('deliver');
  let actions = '';
  if (isDone(m)) actions = deliver ? btn('undo', 'quiet', `${icon('undo')}Desfazer entrega`) : '';
  else {
    if (deliver) actions += `<div class="split">${btn('deliver', 'ok', `${icon('check')}Marcar entregue`)}${btn('date', 'ok', icon('calendar'), 'Entreguei em outro dia')}</div>`;
    if (can('absent')) actions += isAbsent(m) ? btn('undo-absent', 'quiet', `${icon('undo')}Desfazer falta`) : btn('absent', '', 'Não trabalhou');
  }
  return `
    <li class="item p-${plats[0] || 'none'} st-${cardState(m)} ${lastCopied.uid === m.uid ? 'last' : ''}" data-uid="${m.uid}">
      <div class="body">
        <div class="who">
          <div class="avatar">${esc(initials(m.name))}</div>
          <div class="who-text">
            <div class="name ${m.name ? '' : 'empty'}">${m.name ? esc(m.name) : 'sem nome'}${isDone(m) ? icon('crown') : ''}</div>
            <div class="tags">${plats.length ? plats.map(platTag).join('') : platTag('')}<span class="last-badge">Último copiado</span></div>
          </div>
          ${can('edit') ? btn('edit', 'quiet edit', `${icon('pencil')}<span>Editar</span>`) : ''}
        </div>
        <div class="fields">${fieldHtml(m, 'Discord', m.discord, 'id')}${fieldHtml(m, 'E-mail', m.email, 'email')}</div>
        <div class="acts">${actions}</div>
        ${idleHtml(m)}
        ${m.note ? `<p class="note">${esc(m.note)}</p>` : ''}
      </div>
      <div class="stub">
        ${deliver ? `<button type="button" class="col" data-act="date" data-uid="${m.uid}" title="${isDone(m) ? 'Mudar a data da entrega' : 'Registrar entrega em outro dia'}">${statusHtml(m)}</button>` : `<div class="col">${statusHtml(m)}</div>`}
        <div class="col">${nextHtml(m)}</div>
        ${meterHtml(m)}${isDone(m) ? `<span class="seal">${icon('check')}</span>` : ''}
      </div>
    </li>`;
}

function statusHtml(m) {
  const last = lastDelivery(m);
  const col = (label, main, small) => `<small>${icon('calendar')}${label}${can('deliver') ? icon('pencil') : ''}</small><strong>${main}</strong><span>${small}</span>`;
  if (isDone(m)) return col('Entregue', fmtDay(last), `às ${fmtTime(last)}`);
  if (isAbsent(m)) return col('Não trabalhou', fmtDay(absences(m).pop()), last ? `último VIP ${fmtDay(last)}` : 'nunca recebeu');
  return col('Pendente', last ? fmtDay(last) : '—', last ? 'última entrega' : 'nunca recebeu');
}

function nextHtml(m) {
  const left = daysLeft(m);
  if (left === null) return `<small>${icon('clock')}Próxima</small><strong>—</strong><span>sem data</span>`;
  const date = `<strong>${fmtDay(nextDue(m))}</strong>`;
  if (left <= 0) return `<small>${icon('clock')}Venceu em</small>${date}<span>${left === 0 ? 'hoje' : `há ${plural(-left, 'dia', 'dias')}`}</span>`;
  return `<small>${icon('clock')}${isAbsent(m) ? 'Reavaliar' : 'Próxima'}</small>${date}<span>${left === 1 ? 'amanhã' : `faltam ${left} dias`}</span>`;
}

function meterHtml(m) {
  const left = daysLeft(m);
  const pct = left === null ? 0 : Math.min(100, Math.max(0, Math.round(((CYCLE_DAYS - left) / CYCLE_DAYS) * 100)));
  return `<div class="meter" aria-hidden="true"><i style="width:${pct}%"></i></div>`;
}

function idleHtml(m) {
  const n = absences(m).length;
  const remove = shouldRemove(m);
  if (isDone(m) || (!n && !remove)) return '';
  const days = idleDays(m);
  const parts = [];
  if (days > 0) parts.push(`<b>${n ? 'Sem trabalhar' : 'Sem receber VIP'} há ${plural(days, 'dia', 'dias')}</b> (desde ${fmtDay(idleSince(m))})`);
  if (n) parts.push(`não trabalhou em ${plural(n, 'ciclo', 'ciclos seguidos')}`);
  if (remove) parts.push('sugestão: retirar da equipe');
  return `
    <div class="idle ${remove ? 'remove' : ''}">
      <span>${parts.join(' · ')}</span>
      ${remove && can('remove') ? `<button type="button" class="btn danger" data-act="remove" data-uid="${m.uid}">Retirar da equipe</button>` : ''}
    </div>`;
}

let modalDirty = false;

function closeModal() {
  if (modalDirty && !confirm('Fechar sem salvar o que você mudou?')) return;
  $('#modal').close();
}

function openModal(title, bodyHtml, actions) {
  modalDirty = false;
  $('#modalTitle').textContent = title;
  $('#modalBody').innerHTML = bodyHtml;
  const box = $('#modalActions');
  box.innerHTML = '';
  for (const a of actions) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'btn ' + (a.cls || '');
    b.textContent = a.label;
    b.addEventListener('click', async () => {
      if (a.onClick && (await a.onClick()) === false) return;
      $('#modal').close();
    });
    box.appendChild(b);
  }
  if (!$('#modal').open) $('#modal').showModal();
  $('#modalBody').scrollTop = 0;
  $('#modalTitle').focus();
  const first = $('#modalBody input:not([type=checkbox]):not([type=datetime-local])');
  if (first && matchMedia('(hover: hover)').matches) first.focus();
}

function markLastCopied(memberUid, kind) {
  lastCopied = { uid: memberUid, kind };
  lsSet(LS.last, JSON.stringify(lastCopied));
  document.querySelectorAll('.item.last').forEach((el) => el.classList.remove('last'));
  document.querySelectorAll('.field.last-field').forEach((el) => el.classList.remove('last-field'));
  const li = document.querySelector(`.item[data-uid="${memberUid}"]`);
  if (!li) return;
  void li.offsetWidth;
  li.classList.add('last');
  li.querySelector(`.f-${kind}`)?.classList.add('last-field');
}

async function onCopy(m, kind, btn) {
  const text = kind === 'email' ? m.email : `<@${m.discord}>`;
  await copyText(text);
  toast(`Copiado: ${text}`);
  markLastCopied(m.uid, kind);
  const cp = btn.querySelector('.cp');
  btn.classList.remove('copied');
  void btn.offsetWidth;
  btn.classList.add('copied');
  cp.innerHTML = `${icon('check')}<span>Copiado!</span>`;
  clearTimeout(btn._t);
  btn._t = setTimeout(() => { btn.classList.remove('copied'); cp.innerHTML = `${icon('copy')}<span>Copiar</span>`; }, 1600);
}

async function copyMentions() {
  if (!need('report')) return;
  const ids = shown.filter((m) => m.discord).map((m) => `<@${m.discord}>`);
  await copyText(ids.join(' '));
  toast(`${plural(ids.length, 'menção copiada', 'menções copiadas')}`);
}

async function change(text, fn, extra = []) {
  const before = JSON.stringify(state.members);
  await fn();
  await commit(text);
  toast(text, [...extra, {
    label: 'Desfazer', onClick: async () => {
      state.members = JSON.parse(before);
      await commit(`Desfez: ${text}`);
      toast('Alteração desfeita');
    },
  }]);
}

const who = (m) => m.name || m.email || m.discord;

async function markDelivered(m) {
  if (!need('deliver')) return;
  await change(`VIP de ${who(m)} marcado como entregue`, () => setDeliveries(m, [...deliveries(m), new Date().toISOString()]),
    [{ label: 'Mudar data', onClick: () => openDeliveryDate(m) }]);
  flash(m.uid);
}

function undoDelivery(m) {
  if (!need('deliver')) return;
  const h = deliveries(m);
  const gone = h.pop();
  return change(`${who(m)}: entrega de ${fmtDate(gone)} apagada`, () => setDeliveries(m, h));
}

function setAbsent(m, on) {
  if (!need('absent')) return;
  const list = [...(m.absences || [])].sort();
  if (on) list.push(new Date().toISOString());
  else list.pop();
  return change(on ? `${who(m)}: não trabalhou neste ciclo` : `${who(m)}: falta apagada`, () => { m.absences = list; });
}

function onRemove(m) {
  if (!need('remove')) return;
  openModal('Retirar da equipe?', `
    <p>Retirar <b>${esc(who(m))}</b> da aba <b>${CATS[m.cat]}</b>?</p>
    <p class="muted">O cadastro e o histórico de entregas são apagados do painel.</p>`, [
    { label: 'Cancelar' },
    {
      label: 'Retirar', cls: 'danger', onClick: () => change(`${who(m)} saiu da equipe`, () => {
        state.members = state.members.filter((x) => x.uid !== m.uid);
      }),
    },
  ]);
}

function parseWhen(value) {
  const d = new Date(value);
  if (!value || Number.isNaN(d.getTime())) { toast('Escolha a data e a hora'); return null; }
  if (d.getTime() > Date.now() + 60000) { toast('Essa data ainda não chegou'); return null; }
  return d.toISOString();
}

function openDeliveryDate(m) {
  if (!need('deliver')) return;
  const editing = isDone(m);
  const current = editing ? lastDelivery(m) : new Date().toISOString();
  const quick = [['Agora', 0], ['Ontem', 1], ['Anteontem', 2], ['Há 1 semana', 7]];
  openModal(editing ? 'Mudar a data da entrega' : 'Quando foi entregue?', `
    <p class="muted">${esc(who(m))}. O VIP vale ${CYCLE_DAYS} dias a partir dessa data.</p>
    <div class="quick">${quick.map(([l, n]) => `<button type="button" class="btn" data-ago="${n}">${l}</button>`).join('')}</div>
    <label>Dia e hora <input id="fWhen" type="datetime-local" value="${toLocalInput(current)}" max="${toLocalInput(new Date().toISOString())}"></label>
    <p id="fWhenNext" class="result"></p>`, [
    { label: 'Cancelar' },
    {
      label: editing ? 'Salvar data' : 'Marcar entregue', cls: 'primary', onClick: async () => {
        const iso = parseWhen($('#fWhen').value);
        if (!iso) return false;
        const h = deliveries(m);
        if (editing) h.pop();
        if (h.some((x) => fmtDate(x) === fmtDate(iso))) { toast('Já existe uma entrega nessa data e hora'); return false; }
        await change(`${who(m)}: entrega registrada em ${fmtDate(iso)}`, () => setDeliveries(m, [...h, iso]));
      },
    },
  ]);
  const preview = () => {
    const v = $('#fWhen').value;
    $('#fWhenNext').textContent = v ? `Próxima entrega: ${fmtDay(addDays(new Date(v), CYCLE_DAYS))}` : '';
  };
  $('#fWhen').addEventListener('input', preview);
  $('#modalBody').querySelectorAll('[data-ago]').forEach((b) => b.addEventListener('click', () => {
    $('#fWhen').value = toLocalInput(addDays(new Date(), -Number(b.dataset.ago)).toISOString());
    preview();
  }));
  preview();
}

function dateRow(iso) {
  const v = toLocalInput(iso);
  return `<div class="drow"><input type="datetime-local" aria-label="Data" value="${v}" data-was="${v}" data-iso="${iso}">
    <button type="button" class="btn quiet" data-drop title="Apagar esta data" aria-label="Apagar esta data">${icon('trash')}</button></div>`;
}

function dateGroup(id, title, list, add) {
  return `<div class="dates ${id}">
    <div class="dates-head"><strong>${title}</strong><button type="button" class="btn" data-add="${id}">${add}</button></div>
    <div id="${id}">${[...list].reverse().map(dateRow).join('')}</div></div>`;
}

function readDates(id) {
  const out = [];
  for (const el of document.querySelectorAll(`#${id} input`)) {
    const iso = el.value && el.value === el.dataset.was ? el.dataset.iso : parseWhen(el.value);
    if (!iso) { el.focus(); return null; }
    out.push(iso);
  }
  return out.sort();
}

function openEdit(m) {
  const isNew = !m;
  if (!need(isNew ? 'add' : 'edit')) return;
  const opts = Object.entries(CATS).map(([k, v]) =>
    `<option value="${k}" ${(m ? m.cat : currentCat) === k ? 'selected' : ''}>${v}</option>`).join('');
  const cur = m ? platsOf(m) : [];
  const platOpts = Object.entries(PLATFORMS).map(([k, v]) => `
    <label class="pchk ${k}"><input type="checkbox" name="fPlat" value="${k}" ${cur.includes(k) ? 'checked' : ''}>
      <span class="ptag ${k}">${icon(k)}${v.label}</span></label>`).join('');
  const actions = [];
  if (!isNew && can('remove')) {
    actions.push({
      label: 'Excluir', cls: 'danger left', onClick: async () => {
        if (!confirm('Excluir este membro?')) return false;
        await change(`${who(m)} excluído do painel`, () => { state.members = state.members.filter((x) => x.uid !== m.uid); });
      },
    });
  }
  actions.push({ label: 'Cancelar' });
  actions.push({
    label: 'Salvar', cls: 'primary', onClick: async () => {
      const cat = $('#fCat').value;
      const discord = cleanDiscord($('#fDiscord').value);
      const email = $('#fEmail').value.trim();
      if (!discord && !email) { toast('Preencha o ID ou o e-mail'); return false; }
      const twin = discord && state.members.find((x) => x !== m && x.cat === cat && x.discord === discord);
      if (twin && !confirm(`${who(twin)} já usa esse ID em ${CATS[cat]}. Salvar mesmo assim?`)) return false;
      const got = can('deliver') ? readDates('fHist') : (m ? deliveries(m) : []);
      const missed = got && (can('absent') ? readDates('fAbs') : (m?.absences || []));
      if (!got || !missed) return false;
      await change(`${$('#fName').value.trim() || email || discord} ${isNew ? 'adicionado' : 'editado'}`, () => {
        const target = m || { uid: uid() };
        target.cat = cat;
        target.name = $('#fName').value.trim();
        target.discord = discord;
        target.email = email;
        target.note = $('#fNote').value.trim();
        target.platforms = [...document.querySelectorAll('input[name="fPlat"]:checked')].map((x) => x.value);
        delete target.platform;
        if (isNew || can('deliver')) setDeliveries(target, got);
        if (isNew || can('absent')) target.absences = missed;
        if (isNew) state.members.push(target);
      });
    },
  });
  openModal(isNew ? 'Adicionar membro' : 'Editar membro', `
    <label>Nome <input id="fName" value="${esc(m ? m.name : '')}" placeholder="Nome ou apelido" autocomplete="off"></label>
    <label>ID do Discord <input id="fDiscord" value="${esc(m ? m.discord : '')}" placeholder="123456789012345678 ou <@123…>" autocomplete="off"></label>
    <label>E-mail ou usuário <input id="fEmail" value="${esc(m ? m.email : '')}" placeholder="email@exemplo.com" inputmode="email" autocapitalize="none" autocomplete="off"></label>
    <label>Categoria <select id="fCat">${opts}</select></label>
    <div class="pgroup"><span>Plataformas (marque uma ou mais)</span><div class="pchks">${platOpts}</div></div>
    ${can('deliver') ? dateGroup('fHist', 'VIP entregue em', m ? deliveries(m) : [], 'Adicionar entrega') : ''}
    ${can('absent') ? dateGroup('fAbs', 'Não trabalhou em', m ? [...(m.absences || [])].sort() : [], 'Adicionar falta') : ''}
    <label>Observação <input id="fNote" value="${esc(m ? m.note : '')}" placeholder="Opcional"></label>`, actions);
  $('#modalBody').querySelectorAll('[data-add]').forEach((b) => b.addEventListener('click', () => {
    $(`#${b.dataset.add}`).insertAdjacentHTML('afterbegin', dateRow(new Date().toISOString()));
  }));
  $('#modalBody').querySelectorAll('.dates').forEach((box) => box.addEventListener('click', (e) => {
    e.target.closest('[data-drop]')?.parentElement.remove();
  }));
}

function openTokenModal(thenSave) {
  openModal('Token do GitHub', `
    <p>Para salvar direto no repositório, cole um <b>fine-grained token</b> com acesso só ao repo
      <code>${REPO}</code> e permissão <b>Contents: Read and write</b>.</p>
    <p class="muted">Crie em github.com → Settings → Developer settings → Personal access tokens → Fine-grained tokens.
      Ele fica salvo só neste navegador.</p>
    <label>Token <input id="fToken" type="password" placeholder="github_pat_…" value="${esc(lsGet(LS.token) || '')}"></label>`, [
    { label: 'Remover token', cls: 'danger left', onClick: () => { lsDel(LS.token); toast('Token removido'); } },
    { label: 'Cancelar' },
    {
      label: 'Salvar', cls: 'primary', onClick: () => {
        const v = $('#fToken').value.trim();
        if (!v) return false;
        lsSet(LS.token, v);
        toast('Token salvo');
        if (thenSave) setTimeout(() => saveToGitHub(), 0);
      },
    },
  ]);
}

const LOG_MAX = 300;
const BACKUP_URL = `https://raw.githubusercontent.com/${REPO}/backups/`;
let committed = '[]';
let backups = null;
let backupError = false;

const same = (a, b) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);

function diffMembers(before, after) {
  const changes = [];
  const next = new Map(after.map((m) => [m.uid, m]));
  const prev = new Map(before.map((m) => [m.uid, m]));
  before.forEach((m, i) => {
    const now = next.get(m.uid);
    if (!now) { changes.push({ uid: m.uid, name: who(m), type: 'del', at: i, old: m }); return; }
    const old = {};
    const neu = {};
    for (const k of new Set([...Object.keys(m), ...Object.keys(now)])) {
      if (!same(m[k], now[k])) { old[k] = m[k] ?? null; neu[k] = now[k] ?? null; }
    }
    if (Object.keys(neu).length) changes.push({ uid: m.uid, name: who(now), type: 'edit', old, new: neu });
  });
  after.forEach((m) => { if (!prev.has(m.uid)) changes.push({ uid: m.uid, name: who(m), type: 'add', new: m }); });
  return JSON.parse(JSON.stringify(changes));
}

function addLog(text, changes) {
  if (!text && !changes.length) return;
  const entry = { id: uid(), at: new Date().toISOString(), by: mySlot()?.label || 'Desconhecido', text: text || 'Alteração', changes };
  state.log = [...(state.log || []), entry].slice(-LOG_MAX);
}

function mergeLogs(a = [], b = []) {
  const all = new Map([...a, ...b].map((x) => [x.id, x]));
  return [...all.values()].sort((x, y) => x.at.localeCompare(y.at)).slice(-LOG_MAX);
}

function changeState(c) {
  const m = state.members.find((x) => x.uid === c.uid);
  if (c.type === 'add') return m ? (Object.keys(c.new).every((k) => same(m[k], c.new[k])) ? 'ready' : 'moved') : 'reverted';
  if (c.type === 'del') return m ? 'reverted' : 'ready';
  if (!m) return 'gone';
  if (Object.keys(c.old).every((k) => same(m[k], c.old[k]))) return 'reverted';
  return Object.keys(c.new).every((k) => same(m[k], c.new[k])) ? 'ready' : 'moved';
}

function revertChange(c) {
  if (c.type === 'add') { state.members = state.members.filter((x) => x.uid !== c.uid); return; }
  const m = state.members.find((x) => x.uid === c.uid);
  if (c.type === 'del') {
    if (!m) state.members.splice(Math.min(c.at, state.members.length), 0, JSON.parse(JSON.stringify(c.old)));
    return;
  }
  if (!m) return;
  for (const [k, v] of Object.entries(c.old)) {
    if (v === null) delete m[k];
    else m[k] = JSON.parse(JSON.stringify(v));
  }
}

function changeLines(c) {
  if (c.type === 'add') return ['adicionado ao painel'];
  if (c.type === 'del') return ['retirado do painel'];
  const lines = [];
  const text = (v) => (v ? String(v) : 'vazio');
  const names = { name: 'Nome', discord: 'ID', email: 'E-mail', note: 'Observação' };
  for (const [k, label] of Object.entries(names)) {
    if (k in c.new) lines.push(`${label}: ${text(c.old[k])} → ${text(c.new[k])}`);
  }
  if ('cat' in c.new) lines.push(`Categoria: ${CATS[c.old.cat] || 'nenhuma'} → ${CATS[c.new.cat] || 'nenhuma'}`);
  if ('platforms' in c.new) {
    const plats = (l) => (l || []).map((k) => PLATFORMS[k]?.label || k).join(', ') || 'nenhuma';
    lines.push(`Plataformas: ${plats(c.old.platforms)} → ${plats(c.new.platforms)}`);
  }
  const dates = (label, a, b) => {
    const x = a || [];
    const y = b || [];
    const added = y.filter((d) => !x.includes(d)).map(fmtDate);
    const gone = x.filter((d) => !y.includes(d)).map(fmtDate);
    if (added.length) lines.push(`${label} registrado: ${added.join(', ')}`);
    if (gone.length) lines.push(`${label} apagado: ${gone.join(', ')}`);
  };
  const history = (o) => o.history || Object.values(o.delivered || {});
  if ('history' in c.new || 'delivered' in c.new) dates('VIP', history(c.old), history(c.new));
  if ('absences' in c.new) dates('Não trabalhou', c.old.absences, c.new.absences);
  return lines;
}

function fmtFull(iso) {
  const days = Math.round((dayStart(new Date()) - dayStart(iso)) / 86400000);
  const day = days === 0 ? 'hoje' : (days === 1 ? 'ontem' : fmtDay(iso));
  return `${day} às ${fmtTime(iso)}`;
}

async function loadBackups() {
  try {
    const r = await fetch(`${BACKUP_URL}index.json?t=${Date.now()}`, { cache: 'no-store' });
    if (!r.ok) throw new Error(r.status);
    backups = await r.json();
    backupError = false;
  } catch { backupError = true; }
  renderBackup();
}

function renderBackup() {
  if (currentCat === 'history') renderHistory();
  const el = $('#backup');
  const late = backups && Date.now() - new Date(backups.last).getTime() > 26 * 3600000;
  el.classList.toggle('late', Boolean(late || (backupError && !backups)));
  if (backups) el.textContent = `Último backup: ${fmtFull(backups.last)}${late ? ' (atrasado)' : ''}`;
  else el.textContent = backupError ? 'Último backup: não consegui consultar' : 'Último backup: consultando…';
}

let histTab = 'log';
let permRole = 'moderador';
let permDraft = null;

const roleTag = (role) => `<span class="role r-${ROLES[role] ? role : 'moderador'}">${icon('shield')}${(ROLES[role] || ROLES.moderador).label}</span>`;
const roleOf = (label) => slots.find((x) => x.label === label)?.role;
const rank = (role) => ROLES[role]?.rank ?? 1;

function canManage(sl) {
  if (sl.id === mySlotId) return false;
  return isAdmin() || (can('access') && rank(sl.role) < rank(mySlot().role));
}
function canReset(sl) {
  return sl.id !== mySlotId && can('reset') && (isAdmin() || rank(sl.role) < rank(mySlot().role));
}
function rolesICanGive() {
  return Object.keys(ROLES).filter((r) => rank(r) <= rank(mySlot().role));
}

async function pullLatest() {
  if (!state || lsGet(LS.dirty) || saving || $('#modal').open) return;
  try {
    const blob = await loadRemote();
    const o = await openBlob(blob, password, bySlot(mySlotId));
    if (lsGet(LS.dirty) || saving || $('#modal').open || !(o.data.updatedAt > state.updatedAt)) return;
    applyOpened(o);
    remoteBlob = blob;
    baseUpdatedAt = o.data.updatedAt;
    lsSet(LS.local, JSON.stringify(blob));
    render();
  } catch {}
}

function adoptAccess(remote) {
  const mine = remote.slots?.find((x) => x.id === mySlotId);
  if (!mine || mine.role === 'admin') return;
  const role = ROLES[mine.role] ? mine.role : 'moderador';
  const local = mySlot();
  state.perms = remote.data.perms;
  if (permsOf(role).access) {
    const bosses = remote.slots.filter((x) => rank(x.role) >= rank(role) && x.id !== mySlotId);
    slots = [...bosses, ...slots.filter((x) => x.id !== mySlotId && !bosses.some((b) => b.id === x.id) && rank(x.role) <= rank(role)), { ...local, role }];
  } else if (permsOf(role).invite || permsOf(role).reset) {
    const fresh = permsOf(role).invite ? slots.filter((x) => !remote.slots.some((y) => y.id === x.id) && rank(x.role) <= rank(role)) : [];
    const before = slots;
    slots = [...remote.slots.map((x) => {
      if (x.id === mySlotId) return { ...local, role };
      const own = before.find((y) => y.id === x.id);
      const newer = permsOf(role).reset && rank(x.role) < rank(role) && (own?.pwAt || '') > (x.pwAt || '');
      return newer ? { ...own, role: x.role, label: x.label } : x;
    }), ...fresh];
  } else {
    slots = remote.slots.map((x) => (x.id === mySlotId ? { ...local, role } : x));
  }
}

function renderHistory() {
  const canBackup = can('backup');
  if (histTab === 'bk' && !canBackup) histTab = 'log';
  $('#histTabs').innerHTML = [['log', 'Alterações'], ...(canBackup ? [['bk', 'Backups']] : [])].map(([k, l]) =>
    `<button type="button" class="chip" data-hist="${k}" aria-pressed="${histTab === k}">${l}</button>`).join('');
  $('#histTools').hidden = histTab !== 'log';
  const log = [...(state.log || [])].reverse();
  const sel = $('#histWho');
  const person = sel.value;
  const people = [...new Set(log.map((x) => x.by))];
  sel.innerHTML = `<option value="">Todas as pessoas</option>${people.map((p) => `<option value="${esc(p)}">${esc(p)}</option>`).join('')}`;
  sel.value = people.includes(person) ? person : '';

  if (histTab === 'bk') {
    const saved = [...(backups?.items || [])].sort((a, b) => b.at.localeCompare(a.at) || a.kind.localeCompare(b.kind));
    $('#histList').innerHTML = saved.map((x) => `<li class="log"><span class="log-ic">${icon('box')}</span><div><strong>${x.kind === 'mes' ? 'Backup do mês' : 'Backup'}</strong>
      <small>${fmtDay(x.at)} às ${fmtTime(x.at)}</small></div>
      <button type="button" class="btn" data-restore="${esc(x.file)}">Restaurar</button></li>`).join('');
    $('#histInfo').textContent = saved.length
      ? 'Salvo a cada 12 horas. Ficam os dos últimos 3 dias e um por mês dos últimos 2 meses. Restaurar troca só os membros; senhas e cargos continuam os de agora.'
      : 'Não encontrei backups agora.';
    return;
  }

  const q = $('#histSearch').value.trim().toLowerCase();
  const canRevert = can('revert');
  const contact = (id) => { const m = state.members.find((x) => x.uid === id); return m ? `${m.discord} ${m.email}` : ''; };
  const rows = log.filter((x) => {
    if (sel.value && x.by !== sel.value) return false;
    return !q || `${x.text} ${x.by} ${fmtFull(x.at)} ${x.changes.map((c) =>
      `${c.name} ${contact(c.uid)} ${changeLines(c).join(' ')} ${JSON.stringify([c.old, c.new])}`).join(' ')}`.toLowerCase().includes(q);
  });
  $('#histList').innerHTML = rows.map((x) => {
    const states = x.changes.map(changeState);
    const open = states.some((s) => s === 'ready' || s === 'moved');
    const done = states.length && states.every((s) => s === 'reverted');
    const some = x.changes.slice(0, 6).map((c) => `<li><b>${esc(c.name)}</b> ${changeLines(c).map(esc).join('<br>')}</li>`).join('');
    const more = x.changes.length > 6 ? `<li>e mais ${plural(x.changes.length - 6, 'membro', 'membros')}</li>` : '';
    const role = roleOf(x.by);
    return `<li class="log ${done ? 'off' : ''}"><span class="log-ic">${icon(x.changes.length ? 'pencil' : 'shield')}</span>
      <div><strong>${esc(x.text)}</strong><small>${esc(x.by)} ${role ? roleTag(role) : ''} ${fmtFull(x.at)}</small>
      ${x.changes.length ? `<ul>${some}${more}</ul>` : ''}</div>
      ${open && canRevert ? `<button type="button" class="btn" data-revert="${esc(x.id)}">${icon('undo')}Reverter</button>` : (done ? '<span class="tagline">Revertida</span>' : '')}</li>`;
  }).join('');
  if (rows.length) $('#histInfo').textContent = plural(rows.length, 'alteração', 'alterações');
  else $('#histInfo').textContent = log.length ? 'Nada encontrado nessa busca.' : 'Nenhuma alteração registrada ainda. As próximas aparecem aqui.';
}

async function revertEntry(id) {
  if (!need('revert')) return;
  const x = (state.log || []).find((e) => e.id === id);
  if (!x) return;
  const todo = x.changes.filter((c) => ['ready', 'moved'].includes(changeState(c)));
  const moved = todo.some((c) => changeState(c) === 'moved');
  const warn = moved ? '\n\nAtenção: isso foi alterado de novo depois. Reverter também desfaz a alteração mais nova nesses mesmos campos.' : '';
  if (!todo.length || !confirm(`Reverter "${x.text}", de ${x.by}?${warn}`)) return;
  todo.forEach(revertChange);
  await commit(`Reverteu: ${x.text}`);
  toast('Alteração revertida');
}

function renderTeam() {
  const gives = rolesICanGive();
  const order = [...slots].sort((a, b) => rank(b.role) - rank(a.role));
  $('#addPerson').hidden = !can('invite');
  $('#teamList').innerHTML = order.map((sl) => {
    const manage = canManage(sl);
    return `<li class="person r-${sl.role}"><div class="avatar">${esc(initials(sl.label))}</div>
      <div class="person-text"><strong>${esc(sl.label)}${sl.id === mySlotId ? ' <em>você</em>' : ''}</strong>${roleTag(sl.role)}</div>
      <div class="person-acts">${manage ? `<select data-role="${esc(sl.id)}" aria-label="Cargo de ${esc(sl.label)}">${gives.map((r) =>
        `<option value="${r}" ${sl.role === r ? 'selected' : ''}>${ROLES[r].label}</option>`).join('')}</select>
      <button type="button" class="btn quiet" data-rename="${esc(sl.id)}">Renomear</button>` : ''}
      ${canReset(sl) ? `<button type="button" class="btn" data-reset="${esc(sl.id)}">Trocar senha</button>` : ''}
      ${manage ? `<button type="button" class="btn danger" data-kick="${esc(sl.id)}">Remover</button>` : ''}</div></li>`;
  }).join('');

  $('#perms').hidden = !isAdmin();
  if (!isAdmin()) return;
  permDraft ||= Object.fromEntries(Object.keys(ROLES).map((r) => [r, { ...permsOf(r) }]));
  const gm = permRole === 'admin';
  $('#permRoles').innerHTML = Object.keys(ROLES).map((r) =>
    `<button type="button" class="role big r-${r}" data-perm-role="${r}" aria-pressed="${permRole === r}">${icon('shield')}${ROLES[r].label}</button>`).join('');
  $('#permList').innerHTML = Object.entries(PERMS).map(([k, p]) => `<label class="perm">
    <input type="checkbox" data-perm="${k}" ${permDraft[permRole][k] ? 'checked' : ''} ${gm ? 'disabled' : ''}>
    <span><b>${p[0]}</b><small>${p[1]}</small></span></label>`).join('');
  $('#permInfo').textContent = gm ? 'GM tem acesso a tudo e não pode ser alterado.' : `O que ${ROLES[permRole].label} pode fazer:`;
  $('#permSave').disabled = !permsChanged();
}

function permsChanged() {
  return Object.keys(ROLES).some((r) => r !== 'admin' && Object.keys(PERMS).some((k) => Boolean(permDraft[r][k]) !== Boolean(permsOf(r)[k])));
}

async function savePerms() {
  if (!isAdmin()) return;
  const names = Object.keys(ROLES).filter((r) => r !== 'admin' && Object.keys(PERMS).some((k) => Boolean(permDraft[r][k]) !== Boolean(permsOf(r)[k])));
  if (!names.length) return;
  state.perms = Object.fromEntries(Object.keys(ROLES).filter((r) => r !== 'admin').map((r) =>
    [r, Object.fromEntries(Object.keys(PERMS).map((k) => [k, Boolean(permDraft[r][k])]))]));
  permDraft = null;
  await commit(`Permissões alteradas: ${names.map((r) => ROLES[r].label).join(', ')}`);
  toast('Permissões salvas');
}

async function setRole(id, role) {
  const sl = slots.find((x) => x.id === id);
  if (!sl || !canManage(sl) || !rolesICanGive().includes(role)) return;
  if (role === 'admin' && !confirm(`Dar o cargo GM para ${sl.label}?\n\nGM tem acesso a tudo, inclusive senhas e permissões.`)) { renderTeam(); return; }
  slots = slots.map((x) => (x.id === id ? { ...x, role } : x));
  await commit(`${sl.label} agora é ${ROLES[role].label}`);
  toast(`${sl.label} agora é ${ROLES[role].label}`);
}

async function renamePerson(id) {
  const sl = slots.find((x) => x.id === id);
  if (!sl || !canManage(sl)) return;
  const name = prompt(`Novo usuário de ${sl.label} (é o nome usado para entrar):`, sl.label)?.trim();
  if (!name) return;
  if (slots.some((x) => x.id !== id && userKey(x.label) === userKey(name))) { toast('Já existe alguém com esse usuário'); return; }
  slots = slots.map((x) => (x.id === id ? { ...x, label: name } : x));
  await commit(`Acesso de ${sl.label} renomeado para ${name}`);
}

function openResetPw(id) {
  const sl = slots.find((x) => x.id === id);
  if (!sl || !canReset(sl)) return;
  openModal(`Trocar a senha de ${sl.label}`, `
    <p class="muted">A senha atual para de funcionar assim que a mudança for salva no GitHub. Combine a nova com a pessoa.</p>
    <label>Nova senha <input id="fPw1" type="password" autocomplete="new-password"></label>
    <label>Repita a nova senha <input id="fPw2" type="password" autocomplete="new-password"></label>`, [
    { label: 'Cancelar' },
    {
      label: 'Trocar senha', cls: 'primary', onClick: async () => {
        const now = slots.find((x) => x.id === id);
        if (!now || !canReset(now)) { toast('Seu cargo não tem permissão para isso'); return false; }
        if (!pwValid($('#fPw1').value, $('#fPw2').value)) return false;
        const fresh = { ...await makeSlot(now.label, $('#fPw1').value, id, now.role), pwAt: new Date().toISOString() };
        slots = slots.map((x) => (x.id === id ? fresh : x));
        await commit(`Senha de ${now.label} trocada`);
        toast(`Senha de ${now.label} trocada`);
      },
    },
  ]);
}

async function kickPerson(id) {
  const sl = slots.find((x) => x.id === id);
  if (!sl || !canManage(sl) || !confirm(`Remover o acesso de ${sl.label}?`)) return;
  slots = slots.filter((x) => x.id !== id);
  await commit(`Acesso de ${sl.label} removido`);
  toast(`Acesso de ${sl.label} removido`);
}

function openAddPerson() {
  if (!need('invite')) return;
  const gives = rolesICanGive();
  openModal('Adicionar pessoa', `
    <p class="muted">A pessoa entra com esse usuário e essa senha, e vê o que o cargo dela permite.</p>
    <label>Usuário <input id="fLabel" placeholder="Ex.: João" autocomplete="off"></label>
    <label>Cargo <select id="fRole">${gives.map((r) => `<option value="${r}" ${r === 'moderador' ? 'selected' : ''}>${ROLES[r].label}</option>`).join('')}</select></label>
    <div class="row2">
      <label>Senha <input id="fPw1" type="password" autocomplete="new-password"></label>
      <label>Repita <input id="fPw2" type="password" autocomplete="new-password"></label>
    </div>`, [
    { label: 'Cancelar' },
    {
      label: 'Adicionar', cls: 'primary', onClick: async () => {
        const label = $('#fLabel').value.trim();
        const role = $('#fRole').value;
        if (!need('invite') || !rolesICanGive().includes(role)) return false;
        if (!label) { toast('Coloque o usuário da pessoa'); return false; }
        if (slots.some((x) => userKey(x.label) === userKey(label))) { toast('Já existe alguém com esse usuário'); return false; }
        if (!pwValid($('#fPw1').value, $('#fPw2').value)) return false;
        slots = [...slots, await makeSlot(label, $('#fPw1').value, uid(), role)];
        await commit(`Acesso de ${label} criado como ${ROLES[role].label}`);
        toast(`${label} adicionado como ${ROLES[role].label}`);
      },
    },
  ]);
}

const SCENES = {
  manha: { label: 'Manhã', hello: 'Bom dia' },
  tarde: { label: 'Tarde', hello: 'Boa tarde' },
  noite: { label: 'Noite', hello: 'Boa noite' },
  madrugada: { label: 'Madrugada', hello: 'Boa madrugada' },
};

function hourScene() {
  const h = new Date().getHours();
  if (h < 5) return 'madrugada';
  if (h < 12) return 'manha';
  return h < 18 ? 'tarde' : 'noite';
}

function applyScene() {
  const chosen = lsGet(LS.scene);
  document.documentElement.dataset.scene = SCENES[chosen] ? chosen : hourScene();
  const me = mySlot();
  if (state && me) $('#hello').innerHTML = `${SCENES[hourScene()].hello}, <b>${esc(me.label)}</b> ${roleTag(me.role)}`;
}

function spark(x, y, strong) {
  document.querySelectorAll('.fx').forEach((el) => el.remove());
  const fx = document.createElement('div');
  fx.className = `fx ${strong ? 'strong' : ''}`;
  fx.style.left = `${x}px`;
  fx.style.top = `${y}px`;
  fx.innerHTML = Array.from({ length: strong ? 12 : 0 }, (_, i) => `<i style="--a:${i * 30}deg;--d:${34 + (i % 3) * 14}px"></i>`).join('');
  document.body.append(fx);
  setTimeout(() => fx.remove(), strong ? 380 : 200);
}

function flash(memberUid) {
  document.querySelector(`.item[data-uid="${memberUid}"]`)?.classList.add('flash');
}

function enter() {
  const box = $('#views');
  box.classList.remove('enter');
  void box.offsetWidth;
  box.classList.add('enter');
}

async function restoreBackup(file) {
  if (!need('backup')) return;
  let members;
  try {
    const r = await fetch(`${BACKUP_URL}${encodeURIComponent(file)}`, { cache: 'no-store' });
    if (!r.ok) throw new Error(r.status);
    const blob = await r.json();
    const raw = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(blob.iv) }, await dataKey(dekRaw), unb64(blob.data));
    members = JSON.parse(td.decode(raw)).members;
    if (!Array.isArray(members)) throw new Error('formato');
  } catch { toast('Não consegui abrir esse backup'); return; }
  const n = diffMembers(state.members, members).length;
  if (!n) { toast('O painel já está igual a esse backup'); return; }
  const item = backups.items.find((x) => x.file === file);
  const when = `${fmtDay(item.at)} às ${fmtTime(item.at)}`;
  if (!confirm(`Restaurar o backup de ${when}?\n\nEle tem ${plural(members.length, 'membro', 'membros')} e muda ${plural(n, 'cadastro', 'cadastros')}. Dá para reverter depois pelo histórico.`)) return;
  state.members = members;
  await commit(`Restaurou o backup de ${when}`);
  toast('Backup restaurado');
}

const REPORT_ORDER = ['android', 'tablet', 'desktop', 'ios', 'similar'];

function reportText(cat) {
  const groups = new Map([...REPORT_ORDER, 'none'].map((k) => [k, []]));
  for (const m of state.members.filter((x) => x.cat === cat)) {
    const plats = REPORT_ORDER.filter((k) => platsOf(m).includes(k));
    const multi = plats.length > 1 ? ` (${plats.map((k) => PLATFORMS[k].label.replace('Android · ', '')).join('/')})` : '';
    const id = m.discord ? `<@${m.discord}>` : (m.name || 'sem ID');
    groups.get(plats[0] || 'none').push(`${id}${multi}\n${m.email || 'sem e-mail'}`);
  }
  return [...groups].filter(([, l]) => l.length)
    .map(([k, l]) => `${PLATFORMS[k]?.label || 'Sem plataforma'}\n${l.join('\n')}`).join('\n\n');
}

async function copyReport() {
  if (!need('report')) return;
  const n = state.members.filter((m) => m.cat === currentCat).length;
  if (!n) { toast('Nenhum membro nesta aba'); return; }
  await copyText(reportText(currentCat));
  toast(`Relatório de ${CATS[currentCat]} copiado: ${plural(n, 'membro', 'membros')}`);
}

function openSettings() {
  const me = mySlot();
  const actions = [];
  if (isAdmin()) actions.push({ label: 'Token do GitHub', onClick: () => { setTimeout(() => openTokenModal(false), 0); } });
  actions.push({ label: 'Trocar minha senha', onClick: () => { setTimeout(openChangePw, 0); } });
  if (can('export')) actions.push({ label: 'Exportar backup', onClick: exportBackup });
  actions.push({ label: 'Sair', cls: 'danger', onClick: () => { lsDel(LS.pw); location.reload(); } });
  actions.push({ label: 'Fechar', cls: 'primary' });
  const chosen = lsGet(LS.scene) || '';
  openModal('Configurações', `
    <p>Você entrou como <b>${esc(me ? me.label : '')}</b> ${me ? roleTag(me.role) : ''}</p>
    <label>Fundo do painel <select id="fScene"><option value="">Automático, pela hora do dia</option>${Object.entries(SCENES).map(([k, v]) =>
      `<option value="${k}" ${chosen === k ? 'selected' : ''}>${v.label}</option>`).join('')}</select></label>`, actions);
  $('#fScene').addEventListener('change', () => {
    if ($('#fScene').value) lsSet(LS.scene, $('#fScene').value);
    else lsDel(LS.scene);
    applyScene();
  });
}

function pwValid(a, b) {
  if (a.length < 6) { toast('Use pelo menos 6 caracteres'); return false; }
  if (a !== b) { toast('As senhas não conferem'); return false; }
  return true;
}

function openChangePw() {
  openModal('Trocar minha senha', `
    <label>Nova senha <input id="fPw1" type="password" autocomplete="new-password"></label>
    <label>Repita a nova senha <input id="fPw2" type="password" autocomplete="new-password"></label>
    <p class="muted">Só a sua senha muda; as outras pessoas continuam com as delas.
      Depois clique em “Salvar no GitHub” para valer no site publicado.</p>`, [
    { label: 'Cancelar' },
    {
      label: 'Trocar', cls: 'primary', onClick: async () => {
        const a = $('#fPw1').value;
        if (!pwValid(a, $('#fPw2').value)) return false;
        const me = slots.find((x) => x.id === mySlotId);
        const fresh = await makeSlot(me ? me.label : 'Principal', a, mySlotId, me ? me.role : 'moderador');
        slots = slots.map((x) => (x.id === mySlotId ? fresh : x));
        password = a;
        if (lsGet(LS.pw)) lsSet(LS.pw, a);
        await commit('Trocou a própria senha');
        toast('Senha trocada — salve no GitHub');
      },
    },
  ]);
}

function exportBackup() {
  if (!need('export')) return;
  const blob = new Blob([JSON.stringify({ ...state, log: undefined }, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `vip-backup-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(a.href);
}

$('#list').addEventListener('click', (e) => {
  const b = e.target.closest('button[data-act]');
  if (!b) return;
  const m = state.members.find((x) => x.uid === b.dataset.uid);
  if (!m) return;
  if (b.dataset.act === 'copy') onCopy(m, b.dataset.kind, b);
  if (b.dataset.act === 'deliver') markDelivered(m);
  if (b.dataset.act === 'date') openDeliveryDate(m);
  if (b.dataset.act === 'undo') undoDelivery(m);
  if (b.dataset.act === 'absent') setAbsent(m, true);
  if (b.dataset.act === 'undo-absent') setAbsent(m, false);
  if (b.dataset.act === 'remove') onRemove(m);
  if (b.dataset.act === 'edit') openEdit(m);
});

document.querySelectorAll('.tab').forEach((t) => t.addEventListener('click', async () => {
  currentCat = t.dataset.cat;
  lsSet(LS.tab, currentCat);
  dayFilter = null;
  render();
  enter();
  if (currentCat === 'history' || currentCat === 'team') await pullLatest();
  if (currentCat === 'history') loadBackups();
}));
$('#histTabs').addEventListener('click', (e) => {
  const b = e.target.closest('[data-hist]');
  if (!b) return;
  histTab = b.dataset.hist;
  renderHistory();
  enter();
});
$('#histSearch').addEventListener('input', renderHistory);
$('#histWho').addEventListener('change', renderHistory);
$('#histList').addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (b?.dataset.revert) revertEntry(b.dataset.revert);
  if (b?.dataset.restore) restoreBackup(b.dataset.restore);
});
$('#addPerson').addEventListener('click', openAddPerson);
$('#teamList').addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (b?.dataset.rename) renamePerson(b.dataset.rename);
  if (b?.dataset.reset) openResetPw(b.dataset.reset);
  if (b?.dataset.kick) kickPerson(b.dataset.kick);
});
$('#teamList').addEventListener('change', (e) => { if (e.target.dataset.role) setRole(e.target.dataset.role, e.target.value); });
$('#permRoles').addEventListener('click', (e) => {
  const b = e.target.closest('[data-perm-role]');
  if (!b) return;
  permRole = b.dataset.permRole;
  renderTeam();
});
$('#permList').addEventListener('change', (e) => {
  if (!e.target.dataset.perm || permRole === 'admin') return;
  permDraft[permRole][e.target.dataset.perm] = e.target.checked;
  $('#permSave').disabled = !permsChanged();
});
$('#permSave').addEventListener('click', savePerms);
document.addEventListener('pointerdown', (e) => {
  const b = e.target.closest?.('button, .pchk, .perm');
  if (b && !b.disabled && !b.closest('dialog')) spark(e.clientX, e.clientY, b.matches('.field, .btn.ok, #mentions, #report'));
});
if (matchMedia('(hover: hover)').matches) {
  document.addEventListener('pointermove', (e) => {
    const card = e.target.closest?.('.item, .log, .person');
    if (!card) return;
    const box = card.getBoundingClientRect();
    card.style.setProperty('--mx', `${e.clientX - box.left}px`);
    card.style.setProperty('--my', `${e.clientY - box.top}px`);
  }, { passive: true });
}
document.addEventListener('visibilitychange', () => { if (!document.hidden) { applyScene(); pullLatest(); } });
setInterval(applyScene, 60000);
$('#stars').innerHTML = Array.from({ length: 34 }, (_, i) => {
  const at = (n) => ((i * n + 13) % 97) + 1;
  return `<i style="left:${at(37)}%;top:${at(61)}%;--s:${1 + (i % 3)}px;animation-delay:-${(i % 9) * 0.7}s;animation-duration:${4 + (i % 5)}s"></i>`;
}).join('');
applyScene();
$('#modalClose').addEventListener('click', closeModal);
$('#modal').addEventListener('cancel', (e) => { e.preventDefault(); closeModal(); });
$('#modalBody').addEventListener('input', (e) => { if (e.target.id !== 'fScene') modalDirty = true; });
$('#modalBody').addEventListener('click', (e) => { if (e.target.closest('[data-drop], [data-add], [data-ago]')) modalDirty = true; });
let pressedOutside = false;
const outsideModal = (e) => {
  const box = $('#modal').getBoundingClientRect();
  return e.target === $('#modal') && (e.clientX < box.left || e.clientX > box.right || e.clientY < box.top || e.clientY > box.bottom);
};
$('#modal').addEventListener('pointerdown', (e) => { pressedOutside = outsideModal(e); });
$('#modal').addEventListener('click', (e) => { if (pressedOutside && outsideModal(e)) closeModal(); });
$('#modalForm').addEventListener('submit', (e) => {
  e.preventDefault();
  $('#modalActions .primary')?.click();
});
$('#search').addEventListener('input', render);
$('#chips').addEventListener('click', (e) => {
  const b = e.target.closest('[data-filter]');
  if (!b) return;
  filter = b.dataset.filter;
  dayFilter = null;
  render();
  enter();
});
$('#agenda').addEventListener('click', (e) => {
  const b = e.target.closest('[data-day]');
  if (!b) return;
  const day = Number(b.dataset.day);
  dayFilter = dayFilter === day ? null : day;
  render();
  enter();
});
$('#sort').value = lsGet(LS.sort) || 'list';
$('#sort').addEventListener('change', () => { lsSet(LS.sort, $('#sort').value); render(); });
$('#mentions').addEventListener('click', copyMentions);
$('#report').addEventListener('click', copyReport);
$('#platFilter').addEventListener('change', render);
$('#addBtn').addEventListener('click', () => openEdit(null));
$('#saveGh').addEventListener('click', () => saveToGitHub());
$('#settingsBtn').addEventListener('click', openSettings);
window.addEventListener('beforeunload', (e) => {
  if (state && lsGet(LS.dirty)) { e.preventDefault(); e.returnValue = ''; }
});

(async () => {
  $('#lockUser').value = lsGet(LS.user) || '';
  const saved = lsGet(LS.pw);
  if (!saved) return;
  const slot = lsGet(LS.slot);
  try { await unlock(saved, true, slot ? bySlot(slot) : undefined); } catch (e) { if (e.name === 'OperationError') lsDel(LS.pw); }
})();
