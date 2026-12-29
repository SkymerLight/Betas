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

async function makeSlot(label, pw, id = uid(), role = 'member') {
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

async function openBlob(blob, pw) {
  if (blob.v !== 2) {
    const key = await pwKey(pw, unb64(blob.salt), blob.iter);
    const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(blob.iv) }, key, unb64(blob.data));
    return { data: JSON.parse(td.decode(pt)), dek: null, slots: null, slotId: null };
  }
  for (const sl of blob.slots) {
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
  if (!lsGet(LS.token)) return;
  autoTimer = setTimeout(() => { autoTimer = null; saveToGitHub({ auto: true }); }, AUTOSAVE_MS);
  renderSync();
}

async function saveToGitHub({ force = false, auto = false } = {}) {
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
      try { remote = await openBlob(current.blob, password); } catch {
        throw new Error('sua senha não abre mais a versão do GitHub (foi removida ou trocada).');
      }
      if (remote.data.updatedAt > baseUpdatedAt && remote.data.updatedAt !== state.updatedAt) {
        openConflict(remote, current.blob);
        return;
      }
    }
    if (current && force) {
      try {
        const lost = await openBlob(current.blob, password);
        state.log = mergeLogs(lost.data.log, state.log);
        addLog(`Sobrescreveu a versão de ${lost.data.updatedBy || 'outra pessoa'}`, diffMembers(lost.data.members, state.members));
      } catch {}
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
  state = o.data;
  committed = JSON.stringify(state.members);
  if (o.dek) {
    dekRaw = o.dek;
    slots = o.slots.map((x, i) => (x.role ? x : { ...x, role: i === 0 ? 'admin' : 'member' }));
    mySlotId = o.slotId;
  }
}

function mySlot() { return slots.find((x) => x.id === mySlotId); }
function isAdmin() { const me = mySlot(); return Boolean(me && me.role === 'admin'); }

async function unlock(pw, remember) {
  if (!remoteBlob) remoteBlob = await loadRemote();
  const remote = await openBlob(remoteBlob, pw);

  let local = null;
  const raw = lsGet(LS.local);
  if (raw) { try { local = await openBlob(JSON.parse(raw), pw); } catch {} }

  const useLocal = local && local.data.updatedAt > remote.data.updatedAt;
  applyOpened(useLocal ? local : remote);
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
  if (remember) lsSet(LS.pw, pw);

  $('#lock').hidden = true;
  $('#app').hidden = false;
  render();
  renderBackup();
  loadBackups();
  if (lsGet(LS.dirty)) scheduleAutoSave();
}

$('#lockForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const err = $('#lockErr');
  err.hidden = true;
  try {
    await unlock($('#lockPw').value, $('#lockRemember').checked);
  } catch (ex) {
    err.textContent = ex instanceof DOMException || ex.name === 'OperationError'
      ? 'Senha incorreta.' : ex.message;
    err.hidden = false;
  }
});

function platsOf(m) {
  const list = Array.isArray(m.platforms) ? m.platforms : (m.platform ? [m.platform] : []);
  const valid = list.filter((k) => PLATFORMS[k]);
  if (!valid.length && m.cat === 'similar' && !Array.isArray(m.platforms)) return ['similar'];
  return valid;
}

const icon = (name) => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${ICONS[name]}</svg>`;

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
  const pending = inTab.filter(isPending).length;
  const done = inTab.filter(isDone).length;
  $('#headline').textContent = pending
    ? `${plural(pending, 'membro', 'membros')} para resolver`
    : (inTab.length ? 'Tudo resolvido por aqui' : 'Nenhum membro ainda');
  $('#today').textContent = `${today.toLocaleDateString('pt-BR', { day: 'numeric', month: 'long', year: 'numeric' })} · ${done} de ${inTab.length} em dia`;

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
  document.querySelectorAll('.tab').forEach((t) => {
    t.classList.toggle('active', t.dataset.cat === currentCat);
    t.setAttribute('aria-pressed', t.dataset.cat === currentCat);
  });
  for (const cat of Object.keys(CATS)) {
    const ms = state.members.filter((m) => m.cat === cat);
    $(`#count-${cat}`).textContent = `${ms.filter(isDone).length}/${ms.length}`;
  }

  const inTab = state.members.filter((m) => m.cat === currentCat);
  if (dayFilter !== null && !inTab.some((m) => daysLeft(m) === dayFilter)) dayFilter = null;
  renderHero(inTab);

  $('#chips').innerHTML = Object.entries(FILTERS).map(([k, f]) => {
    const n = inTab.filter(f.test).length;
    return `<button type="button" class="chip ${k}" data-filter="${k}" aria-pressed="${dayFilter === null && filter === k}">${f.label} <b>${n}</b></button>`;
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
  $('#historyBtn').hidden = !isAdmin();
  $('#mentions').hidden = !mentions;
  $('#mentions b').textContent = mentions;
  renderSync();
}

function cardState(m) {
  if (shouldRemove(m)) return 'remove';
  if (isAbsent(m)) return 'absent';
  if (isSoon(m)) return 'soon';
  return isDone(m) ? 'ok' : 'pending';
}

function fieldHtml(m, label, val, kind) {
  const on = lastCopied.uid === m.uid && lastCopied.kind === kind ? 'last-field' : '';
  const text = `<span class="field-text"><small>${label}</small><span class="val">${val ? esc(val) : 'vazio'}</span></span>`;
  if (!val) return `<div class="field empty">${text}</div>`;
  return `<button type="button" class="field f-${kind} ${on}" data-act="copy" data-kind="${kind}" data-uid="${m.uid}" title="${esc(val)}">
    ${text}<span class="cp">${icon('copy')}<span>Copiar</span></span></button>`;
}

function cardHtml(m) {
  const plats = platsOf(m);
  const btn = (act, cls, html, title = '') =>
    `<button type="button" class="btn ${cls}" data-act="${act}" data-uid="${m.uid}" ${title ? `title="${title}" aria-label="${title}"` : ''}>${html}</button>`;
  const actions = isDone(m)
    ? btn('undo', 'quiet', 'Desfazer entrega')
    : `<div class="split">${btn('deliver', 'ok', `${icon('check')}Marcar entregue`)}${btn('date', 'ok', icon('calendar'), 'Entreguei em outro dia')}</div>
       ${isAbsent(m) ? btn('undo-absent', 'quiet', 'Desfazer falta') : btn('absent', '', 'Não trabalhou')}`;
  return `
    <li class="item p-${plats[0] || 'none'} st-${cardState(m)} ${lastCopied.uid === m.uid ? 'last' : ''}" data-uid="${m.uid}">
      <div class="body">
        <div class="who">
          <div class="avatar">${esc(initials(m.name))}</div>
          <div class="who-text">
            <div class="name ${m.name ? '' : 'empty'}">${m.name ? esc(m.name) : 'sem nome'}</div>
            <div class="tags">${plats.length ? plats.map(platTag).join('') : platTag('')}<span class="last-badge">Último copiado</span></div>
          </div>
          ${btn('edit', 'quiet edit', `${icon('pencil')}<span>Editar</span>`)}
        </div>
        <div class="fields">${fieldHtml(m, 'Discord', m.discord, 'id')}${fieldHtml(m, 'E-mail', m.email, 'email')}</div>
        <div class="acts">${actions}</div>
        ${idleHtml(m)}
        ${m.note ? `<p class="note">${esc(m.note)}</p>` : ''}
      </div>
      <div class="stub">
        <button type="button" class="col" data-act="date" data-uid="${m.uid}" title="${isDone(m) ? 'Mudar a data da entrega' : 'Registrar entrega em outro dia'}">${statusHtml(m)}</button>
        <div class="col">${nextHtml(m)}</div>
        ${meterHtml(m)}
      </div>
    </li>`;
}

function statusHtml(m) {
  const last = lastDelivery(m);
  const col = (label, main, small) => `<small>${label}${icon('pencil')}</small><strong>${main}</strong><span>${small}</span>`;
  if (isDone(m)) return col('Entregue', fmtDay(last), `às ${fmtTime(last)}`);
  if (isAbsent(m)) return col('Não trabalhou', fmtDay(absences(m).pop()), last ? `último VIP ${fmtDay(last)}` : 'nunca recebeu');
  return col('Pendente', last ? fmtDay(last) : '—', last ? 'última entrega' : 'nunca recebeu');
}

function nextHtml(m) {
  const left = daysLeft(m);
  if (left === null) return '<small>Próxima</small><strong>—</strong><span>sem data</span>';
  const date = `<strong>${fmtDay(nextDue(m))}</strong>`;
  if (left <= 0) return `<small>Venceu em</small>${date}<span>${left === 0 ? 'hoje' : `há ${plural(-left, 'dia', 'dias')}`}</span>`;
  return `<small>${isAbsent(m) ? 'Reavaliar' : 'Próxima'}</small>${date}<span>${left === 1 ? 'amanhã' : `faltam ${left} dias`}</span>`;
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
      ${remove ? `<button type="button" class="btn danger" data-act="remove" data-uid="${m.uid}">Retirar da equipe</button>` : ''}
    </div>`;
}

function openModal(title, bodyHtml, actions) {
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
  const label = btn.querySelector('.cp span');
  btn.classList.add('copied');
  label.textContent = 'Copiado';
  setTimeout(() => { btn.classList.remove('copied'); label.textContent = 'Copiar'; }, 1400);
}

async function copyMentions() {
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

function markDelivered(m) {
  return change(`VIP de ${who(m)} marcado como entregue`, () => setDeliveries(m, [...deliveries(m), new Date().toISOString()]),
    [{ label: 'Mudar data', onClick: () => openDeliveryDate(m) }]);
}

function undoDelivery(m) {
  const h = deliveries(m);
  const gone = h.pop();
  return change(`${who(m)}: entrega de ${fmtDate(gone)} apagada`, () => setDeliveries(m, h));
}

function setAbsent(m, on) {
  const list = [...(m.absences || [])].sort();
  if (on) list.push(new Date().toISOString());
  else list.pop();
  return change(on ? `${who(m)}: não trabalhou neste ciclo` : `${who(m)}: falta apagada`, () => { m.absences = list; });
}

function onRemove(m) {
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
  const opts = Object.entries(CATS).map(([k, v]) =>
    `<option value="${k}" ${(m ? m.cat : currentCat) === k ? 'selected' : ''}>${v}</option>`).join('');
  const cur = m ? platsOf(m) : [];
  const platOpts = Object.entries(PLATFORMS).map(([k, v]) => `
    <label class="pchk ${k}"><input type="checkbox" name="fPlat" value="${k}" ${cur.includes(k) ? 'checked' : ''}>
      <span class="ptag ${k}">${icon(k)}${v.label}</span></label>`).join('');
  const actions = [];
  if (!isNew) {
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
      const got = readDates('fHist');
      const missed = got && readDates('fAbs');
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
        setDeliveries(target, got);
        target.absences = missed;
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
    ${dateGroup('fHist', 'VIP entregue em', m ? deliveries(m) : [], 'Adicionar entrega')}
    ${dateGroup('fAbs', 'Não trabalhou em', m ? [...(m.absences || [])].sort() : [], 'Adicionar falta')}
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
  const el = $('#backup');
  const late = backups && Date.now() - new Date(backups.last).getTime() > 26 * 3600000;
  el.classList.toggle('late', Boolean(late || (backupError && !backups)));
  if (backups) el.textContent = `Último backup: ${fmtFull(backups.last)}${late ? ' (atrasado)' : ''}`;
  else el.textContent = backupError ? 'Último backup: não consegui consultar' : 'Último backup: consultando…';
}

async function pullLatest() {
  if (lsGet(LS.dirty) || saving) return;
  try {
    const blob = await loadRemote();
    const o = await openBlob(blob, password);
    if (lsGet(LS.dirty) || saving || !(o.data.updatedAt > state.updatedAt)) return;
    applyOpened(o);
    remoteBlob = blob;
    baseUpdatedAt = o.data.updatedAt;
    lsSet(LS.local, JSON.stringify(blob));
    render();
  } catch {}
}

async function openHistory(tab = 'log', person = '') {
  if (!isAdmin()) return;
  await pullLatest();
  if (!isAdmin()) return;
  const log = [...(state.log || [])].reverse();
  const people = [...new Set(log.map((x) => x.by))];
  const rows = log.filter((x) => !person || x.by === person).map((x) => {
    const states = x.changes.map(changeState);
    const can = states.some((s) => s === 'ready' || s === 'moved');
    const done = states.length && states.every((s) => s === 'reverted');
    const some = x.changes.slice(0, 6).map((c) => `<li><b>${esc(c.name)}</b> ${changeLines(c).map(esc).join('<br>')}</li>`).join('');
    const more = x.changes.length > 6 ? `<li>e mais ${plural(x.changes.length - 6, 'membro', 'membros')}</li>` : '';
    return `<li class="log">
      <div><strong>${esc(x.text)}</strong><small>${esc(x.by)} · ${fmtFull(x.at)}</small>
      ${x.changes.length ? `<ul>${some}${more}</ul>` : ''}</div>
      ${can ? `<button type="button" class="btn" data-revert="${esc(x.id)}">Reverter</button>` : (done ? '<span class="tagline">Revertida</span>' : '')}</li>`;
  }).join('');
  const filterHtml = people.length > 1 ? `<label>Quem alterou <select id="fWho"><option value="">Todos</option>${people.map((p) =>
    `<option ${p === person ? 'selected' : ''}>${esc(p)}</option>`).join('')}</select></label>` : '';
  const saved = [...(backups?.items || [])].sort((a, b) => b.at.localeCompare(a.at) || a.kind.localeCompare(b.kind));
  const bk = saved.map((x) => `<li class="log"><div><strong>${x.kind === 'mes' ? 'Backup do mês' : 'Backup'}</strong>
    <small>${fmtDay(x.at)} às ${fmtTime(x.at)}</small></div>
    <button type="button" class="btn" data-restore="${esc(x.file)}">Restaurar</button></li>`).join('');
  openModal('Histórico', `
    <div class="seg"><button type="button" class="chip" data-tab="log" aria-pressed="${tab === 'log'}">Alterações</button>
      <button type="button" class="chip" data-tab="bk" aria-pressed="${tab === 'bk'}">Backups</button></div>
    ${tab === 'log'
      ? `${filterHtml}${rows ? `<ul class="logs">${rows}</ul>` : '<p class="muted">Nenhuma alteração registrada ainda. As próximas aparecem aqui.</p>'}`
      : `<p class="muted">Salvo a cada 12 horas. Ficam os dos últimos 3 dias e um por mês dos últimos 2 meses. Restaurar troca só os membros; as senhas continuam as de agora.</p>
         ${bk ? `<ul class="logs">${bk}</ul>` : '<p class="muted">Não encontrei backups agora.</p>'}`}`, [{ label: 'Fechar' }]);
  const body = $('#modalBody');
  body.querySelectorAll('[data-tab]').forEach((b) => b.addEventListener('click', () => openHistory(b.dataset.tab)));
  $('#fWho')?.addEventListener('change', () => openHistory('log', $('#fWho').value));
  body.querySelectorAll('[data-revert]').forEach((b) => b.addEventListener('click', () => revertEntry(b.dataset.revert, person)));
  body.querySelectorAll('[data-restore]').forEach((b) => b.addEventListener('click', () => restoreBackup(b.dataset.restore)));
}

async function revertEntry(id, person) {
  if (!isAdmin()) return;
  const x = (state.log || []).find((e) => e.id === id);
  if (!x) return;
  const todo = x.changes.filter((c) => ['ready', 'moved'].includes(changeState(c)));
  const moved = todo.some((c) => changeState(c) === 'moved');
  const warn = moved ? '\n\nAtenção: isso foi alterado de novo depois. Reverter também desfaz a alteração mais nova nesses mesmos campos.' : '';
  if (!todo.length || !confirm(`Reverter "${x.text}", de ${x.by}?${warn}`)) return;
  todo.forEach(revertChange);
  await commit(`Reverteu: ${x.text}`);
  await openHistory('log', person);
  toast('Alteração revertida');
}

async function restoreBackup(file) {
  if (!isAdmin()) return;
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
  $('#modal').close();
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
  const n = state.members.filter((m) => m.cat === currentCat).length;
  if (!n) { toast('Nenhum membro nesta aba'); return; }
  await copyText(reportText(currentCat));
  toast(`Relatório de ${CATS[currentCat]} copiado: ${plural(n, 'membro', 'membros')}`);
}

function openSettings() {
  const me = mySlot();
  const admin = isAdmin();
  const actions = [];
  if (admin) {
    actions.push({ label: 'Histórico e backups', onClick: () => { setTimeout(openHistory, 0); } });
    actions.push({ label: 'Senhas de acesso', onClick: () => { setTimeout(openPasswords, 0); } });
    actions.push({ label: 'Token do GitHub', onClick: () => { setTimeout(() => openTokenModal(false), 0); } });
  }
  actions.push({ label: 'Trocar minha senha', onClick: () => { setTimeout(openChangePw, 0); } });
  actions.push({ label: 'Exportar backup', onClick: exportBackup });
  actions.push({ label: 'Sair', cls: 'danger', onClick: () => { lsDel(LS.pw); location.reload(); } });
  openModal('Configurações', `
    <p class="muted">Você entrou como <b>${esc(me ? me.label : '—')}</b>${admin ? ' <span class="you gold">principal</span>' : ''}.
      Edições ficam salvas neste navegador na hora; use “Salvar no GitHub” para gravar no repositório
      (e aparecer para os outros).</p>`, actions);
}

function pwValid(a, b) {
  if (a.length < 6) { toast('Use pelo menos 6 caracteres'); return false; }
  if (a !== b) { toast('As senhas não conferem'); return false; }
  return true;
}

function openPasswords() {
  if (!isAdmin()) return;
  const list = slots.map((sl) => `
    <div class="slot">
      <div class="slot-ic">${esc(initials(sl.label))}</div>
      <div class="slot-name">${esc(sl.label)}${sl.id === mySlotId ? ' <span class="you">você</span>' : ''}${sl.role === 'admin' ? ' <span class="you gold">principal</span>' : ''}</div>
      <button type="button" class="btn small ghost" data-rn="${sl.id}">Renomear</button>
      ${sl.id === mySlotId ? '' : `<button type="button" class="btn small danger" data-rm="${sl.id}">Remover</button>`}
    </div>`).join('');
  openModal('Senhas de acesso', `
    <p class="muted">Cada pessoa tem a própria senha e todas abrem o mesmo painel.</p>
    <div class="slots">${list}</div>
    <div class="add-box">
      <strong>Adicionar senha</strong>
      <label>Nome de quem vai usar <input id="fLabel" placeholder="Ex.: João"></label>
      <div class="row2">
        <label>Senha <input id="fPw1" type="password" autocomplete="new-password"></label>
        <label>Repita <input id="fPw2" type="password" autocomplete="new-password"></label>
      </div>
    </div>
    <p class="muted">Depois de adicionar ou remover, clique em “Salvar no GitHub” para valer no site publicado.</p>`, [
    { label: 'Fechar' },
    {
      label: 'Adicionar', cls: 'primary', onClick: async () => {
        const label = $('#fLabel').value.trim();
        if (!label) { toast('Coloque o nome de quem vai usar'); return false; }
        if (!pwValid($('#fPw1').value, $('#fPw2').value)) return false;
        slots = [...slots, await makeSlot(label, $('#fPw1').value, uid(), 'member')];
        await commit(`Senha de ${label} adicionada`);
        toast(`Senha de ${label} adicionada — salve no GitHub`);
        setTimeout(openPasswords, 0);
      },
    },
  ]);
  $('#modalBody').querySelectorAll('[data-rm]').forEach((b) => b.addEventListener('click', async () => {
    const sl = slots.find((x) => x.id === b.dataset.rm);
    if (!sl || !confirm(`Remover a senha de ${sl.label}?`)) return;
    slots = slots.filter((x) => x.id !== sl.id);
    await commit(`Senha de ${sl.label} removida`);
    toast(`Senha de ${sl.label} removida — salve no GitHub`);
    openPasswords();
  }));
  $('#modalBody').querySelectorAll('[data-rn]').forEach((b) => b.addEventListener('click', async () => {
    const sl = slots.find((x) => x.id === b.dataset.rn);
    const name = sl && prompt('Novo nome:', sl.label);
    if (!name || !name.trim()) return;
    slots = slots.map((x) => (x.id === sl.id ? { ...x, label: name.trim() } : x));
    await commit(`Senha de ${sl.label} renomeada para ${name.trim()}`);
    openPasswords();
  }));
  const label = $('#fLabel');
  if (label) label.focus();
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
        const fresh = await makeSlot(me ? me.label : 'Principal', a, mySlotId, me ? me.role : 'member');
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

document.querySelectorAll('.tab').forEach((t) => t.addEventListener('click', () => {
  currentCat = t.dataset.cat;
  lsSet(LS.tab, currentCat);
  dayFilter = null;
  render();
}));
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
});
$('#agenda').addEventListener('click', (e) => {
  const b = e.target.closest('[data-day]');
  if (!b) return;
  const day = Number(b.dataset.day);
  dayFilter = dayFilter === day ? null : day;
  render();
});
$('#sort').value = lsGet(LS.sort) || 'list';
$('#sort').addEventListener('change', () => { lsSet(LS.sort, $('#sort').value); render(); });
$('#mentions').addEventListener('click', copyMentions);
$('#report').addEventListener('click', copyReport);
$('#historyBtn').addEventListener('click', () => openHistory());
$('#platFilter').addEventListener('change', render);
$('#addBtn').addEventListener('click', () => openEdit(null));
$('#saveGh').addEventListener('click', () => saveToGitHub());
$('#settingsBtn').addEventListener('click', openSettings);
window.addEventListener('beforeunload', (e) => {
  if (state && lsGet(LS.dirty)) { e.preventDefault(); e.returnValue = ''; }
});

(async () => {
  const saved = lsGet(LS.pw);
  if (!saved) return;
  try { await unlock(saved, true); } catch { lsDel(LS.pw); }
})();
