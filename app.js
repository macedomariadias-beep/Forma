// FORMA — aplicativo pessoal de musculação
import { db, uid, requestPersistence } from './db.js';
import { EXERCISES, BY_ID, GROUP_FILTERS, GROUP_NAME, EQUIPMENT } from './library.js';
import { mapsHTML, thumbHTML, framesHTML, hasFrames } from './figures.js';
import { esc, icon, toast, sheet, confirmSheet, kg, num, fmtDate, fmtShort, fmtLong, fmtDay, daysAgo, startOfWeek, startOfDay, plural, relDays, DIAS, DIAS_CURTO } from './ui.js';
import * as timer from './timer.js';
import { history, summary, shortLine, PERIODS, inPeriod } from './stats.js';
import { lineChart } from './charts.js';
import { suggest } from './splits.js';
import { exportJSON, exportCSV, readBackup, applyBackup, restorePreImport } from './backup.js';

const app = document.getElementById('app');
// Fora do endereço definitivo (GitHub Pages), o app roda só como prévia.
const PREVIEW = !/(\.github\.io|^localhost|^127\.0\.0\.1)$/.test(location.hostname);
const previewNote = () => (PREVIEW ? `<div class="note">${icon.info(20, '#655747')}<p><strong>Versão de prévia.</strong> Aqui você pode ver e testar o FORMA, mas os registros não ficam guardados com segurança, e não é possível instalar o app nem exportar backup. Para usar de verdade, abra o endereço do GitHub Pages.</p></div>` : '');
const DEFAULT_PROFILE = { nome: '', objetivo: '', diasSemana: 4, descanso: 90, lembreteBackup: true };
const MEASURES = [['peso', 'Peso', 'kg'], ['cintura', 'Cintura', 'cm'], ['quadril', 'Quadril', 'cm'], ['bracos', 'Braços', 'cm'], ['coxas', 'Coxas', 'cm'], ['panturrilhas', 'Panturrilhas', 'cm']];
const ui = { libGroup: null, libEquip: null, libQuery: '', evoEx: null, evoPeriod: '3m', measure: 'peso', cmpA: null, cmpB: null, treinosTab: 'treinos' };

const profile = async () => ({ ...DEFAULT_PROFILE, ...(await db.meta('profile', {})) });
const workoutsSorted = async () => (await db.all('workouts')).sort((a, b) => (a.ordem ?? 0) - (b.ordem ?? 0));
const doneSessions = async () => (await db.all('sessions')).filter((s) => s.fim).sort((a, b) => b.inicio - a.inicio);
const activeSession = async () => { const id = await db.meta('activeSession'); return id ? db.get('sessions', id) : null; };
const groupsOf = (w) => [...new Set(w.exercicios.flatMap((e) => (BY_ID[e.exId]?.groups || [])))].map((g) => GROUP_NAME[g]);
const totalSets = (w) => w.exercicios.reduce((a, e) => a + (e.series || 0), 0);
const back = (href, label) => `<a class="link back" href="${href}">${icon.back(18)}${esc(label)}</a>`;
const chev = icon.chev(16, '#655747', 1.8);

// ===================== roteador =====================
const routes = [
  [/^\/?$/, viewHome, 'inicio'],
  [/^\/treinos$/, viewTreinos, 'treinos'],
  [/^\/treinos\/novo$/, () => viewEditor(null), 'treinos'],
  [/^\/treinos\/sugestoes$/, viewSugestoes, 'treinos'],
  [/^\/treino\/([\w-]+)$/, (id) => viewTreino(id), 'treinos'],
  [/^\/treino\/([\w-]+)\/editar$/, (id) => viewEditor(id), 'treinos'],
  [/^\/sessao$/, viewSessao, 'treinos'],
  [/^\/historico\/([\w-]+)$/, (id) => viewHistorico(id), 'treinos'],
  [/^\/biblioteca$/, viewBiblioteca, 'biblioteca'],
  [/^\/exercicio\/([\w-]+)$/, (id) => viewExercicio(id), 'biblioteca'],
  [/^\/evolucao$/, viewEvolucao, 'evolucao'],
  [/^\/perfil$/, viewPerfil, 'perfil'],
  [/^\/perfil\/backup$/, viewBackup, 'perfil'],
];
let cleanup = [];
async function render() {
  cleanup.forEach((f) => f()); cleanup = [];
  const path = decodeURIComponent(location.hash.replace(/^#/, '')) || '/';
  for (const [re, fn, tab] of routes) {
    const m = path.match(re);
    if (m) {
      setTab(tab);
      try { await fn(...m.slice(1)); } catch (e) { console.error(e); app.innerHTML = `<div class="screen"><h1>Ops</h1><p class="note">${icon.info(20)} Algo deu errado ao abrir esta tela: ${esc(e.message)}</p><a class="btn" href="#/">Voltar ao início</a></div>`; }
      window.scrollTo(0, 0);
      return;
    }
  }
  location.hash = '#/';
}
function setTab(tab) {
  document.querySelectorAll('.tabbar a').forEach((a) => { const on = a.dataset.tab === tab; a.classList.toggle('on', on); a.setAttribute('aria-current', on ? 'page' : 'false'); });
}
const go = (h) => { if (location.hash === h) render(); else location.hash = h; };

// ===================== início =====================
async function viewHome() {
  const [p, ws, ss, act, lastBackup] = [await profile(), await workoutsSorted(), await doneSessions(), await activeSession(), await db.meta('lastBackup')];
  const today = new Date().getDay();
  const todays = ws.filter((w) => (w.dias || []).includes(today));
  const next = todays.length ? null : nextWorkout(ws, today);
  const weekStart = startOfWeek(Date.now());
  const doneDays = new Set(ss.filter((s) => s.inicio >= weekStart).map((s) => (new Date(s.inicio).getDay() + 6) % 7));
  const planned = new Set(ws.flatMap((w) => w.dias || []).map((d) => (d + 6) % 7));
  const todayIdx = (today + 6) % 7;
  const weekCount = ss.filter((s) => s.inicio >= weekStart).length;

  let hero;
  if (act) {
    const done = act.itens.reduce((a, i) => a + i.series.filter((s) => s.feito).length, 0), tot = act.itens.reduce((a, i) => a + i.series.length, 0);
    hero = `<div class="card dark pad stack"><p class="lbl">Treino em andamento</p><h2 style="font-size:30px">${esc(act.nome)}</h2><p class="small" style="color:#DCDFD0">${done} de ${tot} séries concluídas · começou ${relTime(act.inicio)}</p><a class="btn light" style="align-self:flex-start" href="#/sessao">${icon.play(14)}Continuar treino</a></div>`;
  } else if (todays.length) {
    const w = todays[0];
    hero = `<div class="card dark pad stack"><p class="lbl">Treino de hoje</p><h2 style="font-size:30px">${esc(w.nome)}</h2><p class="small" style="color:#DCDFD0">${plural(w.exercicios.length, 'exercício', 'exercícios')} · ${plural(totalSets(w), 'série', 'séries')}${groupsOf(w).length ? ' · ' + esc(groupsOf(w).slice(0, 3).join(', ').toLowerCase()) : ''}</p>
      <div class="row"><button class="btn light" data-start="${w.id}">${icon.play(14)}Iniciar treino</button>${todays.length > 1 ? `<a class="link" style="color:var(--bg)" href="#/treinos">+${todays.length - 1} outro${todays.length > 2 ? 's' : ''}</a>` : ''}</div></div>`;
  } else if (ws.length) {
    hero = `<div class="card pad stack"><p class="lbl">Hoje</p><h2>Dia de descanso</h2><p class="small muted">${next ? `Próximo treino: <strong>${esc(next.w.nome)}</strong>, ${DIAS[next.day].toLowerCase()}.` : 'Nenhum treino tem dias da semana definidos.'}</p>
      <div class="row"><a class="btn soft sm" href="#/treinos">Ver treinos</a>${ws[0] ? `<button class="btn ghost sm" data-start="${(next ? next.w : ws[0]).id}">Treinar mesmo assim</button>` : ''}</div></div>`;
  } else {
    hero = `<div class="card dark pad stack"><p class="lbl">Bem-vinda ao FORMA</p><h2 style="font-size:28px">Monte seu primeiro treino</h2><p class="small" style="color:#DCDFD0">Escolha uma sugestão de divisão pelos dias que você tem ou monte do seu jeito.</p>
      <div class="row" style="flex-wrap:wrap"><a class="btn light" href="#/treinos/sugestoes">Ver sugestões</a><a class="link" style="color:var(--bg)" href="#/treinos/novo">Montar do zero</a></div></div>`;
  }

  const recent = ss.slice(0, 3).map((s) => {
    const prev = ss.find((o) => o.workoutId === s.workoutId && o.inicio < s.inicio);
    const tag = prev ? compareTag(s, prev) : '';
    return `<a class="item" href="#/historico/${s.id}"><div class="grow"><p class="t">${esc(s.nome)}</p><p class="s">${fmtDay(s.inicio)} · ${duration(s)}</p></div>${tag}</a>`;
  }).join('');

  const needBackup = p.lembreteBackup && (ss.length || ws.length) && (!lastBackup || daysAgo(lastBackup) >= 7);
  app.innerHTML = `<div class="screen">
    <div><p class="lbl">${fmtLong(Date.now())}</p><h1>${p.nome ? `Olá, ${esc(p.nome.split(' ')[0])}` : 'Início'}</h1></div>
    ${previewNote()}
    ${hero}
    <div class="card pad stack" style="gap:14px">
      <div class="between"><p class="lbl">Frequência semanal</p><p class="small muted"><strong style="color:var(--ink)">${weekCount}</strong> de ${p.diasSemana} treinos</p></div>
      <div class="week" aria-label="Treinos feitos nesta semana">${[0, 1, 2, 3, 4, 5, 6].map((i) => `<div><span class="d ${doneDays.has(i) ? 'on' : planned.has(i) && i >= todayIdx ? 'plan' : ''} ${i === todayIdx ? 'today' : ''}"></span>${DIAS_CURTO[(i + 1) % 7]}</div>`).join('')}</div>
    </div>
    <div class="stack"><p class="lbl">Últimos registros</p>${recent ? `<div class="card list">${recent}</div>` : `<div class="card empty">Os treinos que você finalizar aparecem aqui.</div>`}</div>
    <div class="stack"><p class="lbl">Acesso rápido</p><div class="grid2">
      ${quick('#/treinos/novo', icon.plus(22, '#3F4936'), 'Novo treino')}${quick('#/biblioteca', icon.book(22, '#3F4936'), 'Biblioteca')}
      ${quick('#/evolucao', icon.chart(22, '#3F4936'), 'Evolução das cargas')}${quick('#/perfil', icon.user(22, '#3F4936'), 'Registrar medidas')}
    </div></div>
    ${needBackup ? `<div class="note" style="align-items:center">${icon.clock(20, '#655747')}<p style="flex:1">${lastBackup ? `Seu último backup foi ${relDays(lastBackup)}.` : 'Você ainda não fez nenhum backup.'}</p><a class="link" href="#/perfil/backup">Exportar</a></div>` : ''}
  </div>`;
  bindStart();
}
const quick = (href, ic, label) => `<a class="card" href="${href}" style="display:flex;flex-direction:column;gap:10px;padding:14px;text-decoration:none;color:var(--ink);font-size:14px;font-weight:500;min-height:44px">${ic}${label}</a>`;
function nextWorkout(ws, today) {
  for (let k = 1; k <= 7; k++) { const d = (today + k) % 7; const w = ws.find((x) => (x.dias || []).includes(d)); if (w) return { w, day: d }; }
  return null;
}
const relTime = (ts) => { const m = Math.round((Date.now() - ts) / 60000); return m < 1 ? 'agora' : m < 60 ? `há ${m} min` : daysAgo(ts) === 0 ? `às ${new Date(ts).toTimeString().slice(0, 5)}` : fmtDate(ts); };
const duration = (s) => `${Math.max(1, Math.round((s.fim - s.inicio) / 60000))} min`;
function compareTag(s, prev) {
  let up = 0, down = 0;
  for (const it of s.itens) {
    const a = best(it), pi = prev.itens.find((x) => x.exId === it.exId), b = pi && best(pi);
    if (a != null && b != null) { if (a > b) up++; else if (a < b) down++; }
  }
  return up ? `<span class="badge ok">${up} carga${up > 1 ? 's' : ''} ↑</span>` : `<span class="badge">${down ? 'abaixo' : 'mantido'}</span>`;
}
const best = (it) => { const v = it.series.filter((x) => x.feito && x.kg != null).map((x) => x.kg); return v.length ? Math.max(...v) : null; };

function bindStart() {
  app.querySelectorAll('[data-start]').forEach((b) => b.addEventListener('click', () => startSession(b.dataset.start)));
}
async function startSession(workoutId) {
  timer.unlockAudio();
  const act = await activeSession();
  if (act) {
    const ok = await confirmSheet('Há um treino em andamento', `"${act.nome}" ainda não foi finalizado. Deseja continuar esse treino?`, 'Continuar treino em andamento');
    if (ok) go('#/sessao');
    return;
  }
  const w = await db.get('workouts', workoutId);
  if (!w || !w.exercicios.length) { toast('Este treino não tem exercícios. Adicione algum antes de começar.', 'err'); return; }
  const ss = await doneSessions();
  const s = {
    id: uid(), workoutId: w.id, nome: w.nome, inicio: Date.now(), fim: null, atual: 0,
    itens: w.exercicios.map((e) => {
      const last = lastFor(ss, e.exId);
      return { exId: e.exId, alvoReps: e.reps, series: Array.from({ length: e.series }, (_, i) => ({ reps: null, kg: null, feito: false, sugKg: last?.series[i]?.kg ?? last?.series.at(-1)?.kg ?? null })) };
    }),
  };
  await db.put('sessions', s);
  await db.setMeta('activeSession', s.id);
  requestPersistence();
  go('#/sessao');
}
function lastFor(ss, exId) {
  for (const s of ss) { const it = s.itens.find((i) => i.exId === exId && i.series.some((x) => x.feito)); if (it) return { ts: s.inicio, series: it.series.filter((x) => x.feito) }; }
  return null;
}

// ===================== treinos =====================
async function viewTreinos() {
  const ws = await workoutsSorted();
  const ss = await doneSessions();
  const tab = ui.treinosTab;
  const byDay = [1, 2, 3, 4, 5, 6, 0].map((d) => ({ d, ws: ws.filter((w) => (w.dias || []).includes(d)) }));
  const list = ws.length ? `<div class="card list">${ws.map((w, i) => `
    <div class="item" style="padding-right:8px">
      <a href="#/treino/${w.id}" class="grow" style="text-decoration:none;color:inherit"><p class="t">${esc(w.nome)}</p><p class="s">${plural(w.exercicios.length, 'exercício', 'exercícios')} · ${(w.dias || []).length ? (w.dias || []).slice().sort((a, b) => ((a + 6) % 7) - ((b + 6) % 7)).map((d) => DIAS[d].slice(0, 3)).join(', ') : 'sem dia fixo'}</p></a>
      <button class="icon-btn" style="border:0;background:none" data-move="${i}:-1" aria-label="Mover ${esc(w.nome)} para cima" ${i === 0 ? 'disabled' : ''}>${icon.up(18)}</button>
      <button class="icon-btn" style="border:0;background:none" data-move="${i}:1" aria-label="Mover ${esc(w.nome)} para baixo" ${i === ws.length - 1 ? 'disabled' : ''}>${icon.down(18)}</button>
    </div>`).join('')}</div>` : `<div class="card empty">Nenhum treino ainda.<br>Use uma sugestão de divisão ou monte do zero.</div>`;
  const hist = ss.length ? groupByMonth(ss).map(([m, items]) => `<p class="lbl" style="margin-top:6px">${m}</p><div class="card list">${items.map((s) => `<a class="item" href="#/historico/${s.id}"><div class="grow"><p class="t">${esc(s.nome)}</p><p class="s">${fmtDay(s.inicio)} · ${duration(s)} · ${plural(s.itens.reduce((a, i) => a + i.series.filter((x) => x.feito).length, 0), 'série', 'séries')}</p></div>${chev}</a>`).join('')}</div>`).join('') : `<div class="card empty">Ainda não há treinos realizados.</div>`;
  app.innerHTML = `<div class="screen">
    <h1>Treinos</h1>
    <div class="seg" role="tablist"><button class="${tab === 'treinos' ? 'on' : ''}" data-tab="treinos" role="tab">Meus treinos</button><button class="${tab === 'semana' ? 'on' : ''}" data-tab="semana" role="tab">Semana</button><button class="${tab === 'historico' ? 'on' : ''}" data-tab="historico" role="tab">Histórico</button></div>
    ${tab === 'treinos' ? `<div class="grid2"><a class="btn" href="#/treinos/novo">${icon.plus(18)}Novo treino</a><a class="btn soft" href="#/treinos/sugestoes">${icon.spark(18)}Sugestões</a></div>${list}` : ''}
    ${tab === 'semana' ? `<div class="card list">${byDay.map(({ d, ws: dw }) => `<div class="item"><div style="width:74px;flex:none" class="${d === new Date().getDay() ? '' : 'muted'}"><strong style="font-weight:${d === new Date().getDay() ? 700 : 500}">${DIAS[d]}</strong></div><div class="grow">${dw.length ? dw.map((w) => `<a href="#/treino/${w.id}" style="display:block;color:var(--ink);text-decoration:none;font-weight:500">${esc(w.nome)}</a>`).join('') : '<span class="muted small">Descanso</span>'}</div></div>`).join('')}</div><p class="xs muted">Defina os dias de cada treino ao editá-lo.</p>` : ''}
    ${tab === 'historico' ? hist : ''}
  </div>`;
  app.querySelectorAll('[data-tab]').forEach((b) => b.addEventListener('click', () => { ui.treinosTab = b.dataset.tab; render(); }));
  app.querySelectorAll('[data-move]').forEach((b) => b.addEventListener('click', async () => {
    const [i, d] = b.dataset.move.split(':').map(Number);
    const j = i + d; if (j < 0 || j >= ws.length) return;
    [ws[i], ws[j]] = [ws[j], ws[i]];
    for (let k = 0; k < ws.length; k++) { ws[k].ordem = k; await db.put('workouts', ws[k]); }
    render();
  }));
}
function groupByMonth(ss) {
  const m = new Map();
  for (const s of ss) { const d = new Date(s.inicio); const k = d.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' }); if (!m.has(k)) m.set(k, []); m.get(k).push(s); }
  return [...m.entries()];
}

async function viewTreino(id) {
  const w = await db.get('workouts', id);
  if (!w) { toast('Treino não encontrado.', 'err'); return go('#/treinos'); }
  app.innerHTML = `<div class="screen">
    ${back('#/treinos', 'Treinos')}
    <div><p class="lbl">${esc(groupsOf(w).slice(0, 4).join(' · ') || 'Treino')}</p><h1>${esc(w.nome)}</h1></div>
    <p class="small muted">${plural(w.exercicios.length, 'exercício', 'exercícios')} · ${plural(totalSets(w), 'série', 'séries')} · ${(w.dias || []).length ? w.dias.slice().sort((a, b) => ((a + 6) % 7) - ((b + 6) % 7)).map((d) => DIAS[d]).join(', ') : 'sem dia fixo'}</p>
    <button class="btn block" data-start="${w.id}">${icon.play(14)}Iniciar treino</button>
    <div class="card list">${w.exercicios.map((e, i) => `<a class="item" href="#/exercicio/${e.exId}">${thumbHTML(e.exId)}<div class="grow"><p class="t">${i + 1}. ${esc(BY_ID[e.exId]?.nome || e.exId)}</p><p class="s">${e.series} × ${e.reps}</p></div>${chev}</a>`).join('') || '<div class="empty">Sem exercícios.</div>'}</div>
    <div class="grid2"><a class="btn soft" href="#/treino/${w.id}/editar">${icon.edit(18)}Editar</a><button class="btn soft" data-dup>${icon.copy(18)}Duplicar</button></div>
    <button class="btn danger block" data-del>${icon.trash(18)}Excluir treino</button>
  </div>`;
  bindStart();
  app.querySelector('[data-dup]').addEventListener('click', async () => {
    const ws = await db.all('workouts');
    const copy = { ...structuredClone(w), id: uid(), nome: `${w.nome} (cópia)`, dias: [], ordem: ws.length, criadoEm: Date.now() };
    await db.put('workouts', copy); toast('Treino duplicado.'); go(`#/treino/${copy.id}/editar`);
  });
  app.querySelector('[data-del]').addEventListener('click', async () => {
    if (!(await confirmSheet('Excluir treino?', `"${w.nome}" será removido. O histórico de treinos já realizados continua salvo.`, 'Excluir', true))) return;
    await db.del('workouts', w.id); toast('Treino excluído.'); go('#/treinos');
  });
}

// ---------- editor ----------
let draft = null;
async function viewEditor(id) {
  if (!draft || draft._for !== (id || 'novo')) {
    const w = id ? await db.get('workouts', id) : null;
    if (id && !w) { toast('Treino não encontrado.', 'err'); return go('#/treinos'); }
    draft = w ? { ...structuredClone(w), _for: id } : { id: uid(), nome: '', dias: [], exercicios: [], criadoEm: Date.now(), _for: 'novo' };
  }
  const d = draft;
  const groups = groupsOf(d);
  app.innerHTML = `<div class="screen">
    <div class="between">${back(id ? `#/treino/${id}` : '#/treinos', 'Cancelar')}<button class="btn sm" data-save>Salvar</button></div>
    <h1>${id ? 'Editar treino' : 'Novo treino'}</h1>
    <label class="field">Nome do treino<input class="input" data-nome maxlength="60" placeholder="Ex.: Treino A · Inferiores" value="${esc(d.nome)}"></label>
    <div class="stack"><p class="lbl">Dias da semana</p><div class="wrap">${[1, 2, 3, 4, 5, 6, 0].map((dd) => `<button class="chip ${d.dias.includes(dd) ? 'on' : ''}" data-day="${dd}" aria-pressed="${d.dias.includes(dd)}">${DIAS[dd].slice(0, 3)}</button>`).join('')}</div></div>
    <div class="stack"><p class="lbl">Grupos musculares</p><p class="small ${groups.length ? '' : 'muted'}">${groups.length ? esc(groups.join(', ')) : 'Definidos automaticamente pelos exercícios escolhidos.'}</p></div>
    <div class="between"><p class="lbl">Exercícios (${d.exercicios.length})</p></div>
    <div class="stack" data-list>${d.exercicios.map((e, i) => `
      <div class="card" style="padding:12px 12px 12px 14px;display:flex;flex-direction:column;gap:10px">
        <div class="row"><span class="step-n">${i + 1}</span><p style="flex:1;font-weight:500;font-size:15px">${esc(BY_ID[e.exId]?.nome || e.exId)}</p>
          <button class="icon-btn" data-up="${i}" aria-label="Mover para cima" ${i === 0 ? 'disabled' : ''}>${icon.up(18)}</button>
          <button class="icon-btn" data-dn="${i}" aria-label="Mover para baixo" ${i === d.exercicios.length - 1 ? 'disabled' : ''}>${icon.down(18)}</button>
          <button class="icon-btn" data-rm="${i}" aria-label="Remover exercício">${icon.x(18)}</button></div>
        <div class="row" style="gap:14px;flex-wrap:wrap">
          <div class="row" style="gap:8px"><span class="small muted">Séries</span><div class="stepper"><button data-st="${i}:series:-1" aria-label="Menos séries">−</button><input inputmode="numeric" data-in="${i}:series" value="${e.series}" aria-label="Séries"><button data-st="${i}:series:1" aria-label="Mais séries">+</button></div></div>
          <div class="row" style="gap:8px"><span class="small muted">Reps</span><div class="stepper"><button data-st="${i}:reps:-1" aria-label="Menos repetições">−</button><input inputmode="numeric" data-in="${i}:reps" value="${e.reps}" aria-label="Repetições"><button data-st="${i}:reps:1" aria-label="Mais repetições">+</button></div></div>
        </div>
      </div>`).join('')}</div>
    <button class="btn ghost block" data-add>${icon.plus(18)}Adicionar exercícios</button>
  </div>`;
  const nome = app.querySelector('[data-nome]');
  nome.addEventListener('input', () => { d.nome = nome.value; });
  app.querySelectorAll('[data-day]').forEach((b) => b.addEventListener('click', () => { const v = +b.dataset.day; d.dias = d.dias.includes(v) ? d.dias.filter((x) => x !== v) : [...d.dias, v]; render(); }));
  app.querySelectorAll('[data-up],[data-dn]').forEach((b) => b.addEventListener('click', () => { const i = +(b.dataset.up ?? b.dataset.dn), j = i + (b.dataset.up != null ? -1 : 1); [d.exercicios[i], d.exercicios[j]] = [d.exercicios[j], d.exercicios[i]]; render(); }));
  app.querySelectorAll('[data-rm]').forEach((b) => b.addEventListener('click', () => { d.exercicios.splice(+b.dataset.rm, 1); render(); }));
  app.querySelectorAll('[data-st]').forEach((b) => b.addEventListener('click', () => { const [i, k, s] = b.dataset.st.split(':'); const e = d.exercicios[+i]; e[k] = clamp(e[k] + +s, k); app.querySelector(`[data-in="${i}:${k}"]`).value = e[k]; }));
  app.querySelectorAll('[data-in]').forEach((inp) => inp.addEventListener('change', () => { const [i, k] = inp.dataset.in.split(':'); d.exercicios[+i][k] = clamp(parseInt(inp.value, 10) || 1, k); inp.value = d.exercicios[+i][k]; }));
  app.querySelector('[data-add]').addEventListener('click', () => pickExercises((ids) => { for (const exId of ids) d.exercicios.push({ exId, series: 3, reps: 10 }); render(); }));
  app.querySelector('[data-save]').addEventListener('click', async () => {
    d.nome = nome.value.trim();
    if (!d.nome) { toast('Dê um nome ao treino.', 'err'); nome.focus(); return; }
    if (!d.exercicios.length) { toast('Adicione pelo menos um exercício.', 'err'); return; }
    const { _for, ...w } = d;
    if (w.ordem == null) w.ordem = (await db.all('workouts')).length;
    w.grupos = [...new Set(w.exercicios.flatMap((e) => BY_ID[e.exId]?.groups || []))];
    await db.put('workouts', w);
    draft = null;
    toast('Treino salvo.');
    go(`#/treino/${w.id}`);
  });
  cleanup.push(() => { if (!location.hash.includes('/editar') && !location.hash.endsWith('/novo')) draft = null; });
}
const clamp = (v, k) => Math.max(1, Math.min(k === 'series' ? 12 : 100, v));

// Folha para escolher exercícios da biblioteca
function pickExercises(onDone) {
  const sel = new Set();
  let q = '', g = null;
  const s = sheet(`<div class="between"><h2>Exercícios</h2><button class="btn sm" data-ok disabled>Adicionar</button></div>
    <label class="search">${icon.search(18, '#655747')}<span class="sr">Pesquisar exercício</span><input type="search" data-q placeholder="Pesquisar exercício" autocomplete="off"></label>
    <div class="chips" data-g>${[['', 'Todos'], ...GROUP_FILTERS].map(([k, n]) => `<button class="chip ${k === '' ? 'on' : ''}" data-gk="${k}">${n}</button>`).join('')}</div>
    <div class="card list" data-res></div>`, {
    onOpen: (el, close) => {
      const res = el.querySelector('[data-res]'), ok = el.querySelector('[data-ok]');
      const draw = () => {
        const items = filterExercises(q, g, null);
        res.innerHTML = items.map((e) => `<button class="item" data-id="${e.id}" aria-pressed="${sel.has(e.id)}">${thumbHTML(e.id)}<div class="grow"><p class="t">${esc(e.nome)}</p><p class="s">${esc(e.principais.join(', '))}</p></div><span class="check ${sel.has(e.id) ? 'on' : ''}">${icon.check(18)}</span></button>`).join('') || '<div class="empty">Nenhum exercício encontrado.</div>';
        ok.disabled = !sel.size; ok.textContent = sel.size ? `Adicionar (${sel.size})` : 'Adicionar';
      };
      res.addEventListener('click', (e) => { const b = e.target.closest('[data-id]'); if (!b) return; sel.has(b.dataset.id) ? sel.delete(b.dataset.id) : sel.add(b.dataset.id); draw(); });
      el.querySelector('[data-q]').addEventListener('input', (e) => { q = e.target.value; draw(); });
      el.querySelector('[data-g]').addEventListener('click', (e) => { const b = e.target.closest('[data-gk]'); if (!b) return; g = b.dataset.gk || null; el.querySelectorAll('[data-gk]').forEach((x) => x.classList.toggle('on', x === b)); draw(); });
      ok.addEventListener('click', () => { onDone([...sel]); close(); });
      draw();
    },
  });
  return s;
}

// ---------- sugestões ----------
async function viewSugestoes() {
  const p = await profile();
  const st = ui.sug || (ui.sug = { dias: p.diasSemana || 4, prio: [] });
  const opts = suggest(st.dias, st.prio);
  app.innerHTML = `<div class="screen">
    ${back('#/treinos', 'Treinos')}
    <h1>Sugestões de divisão</h1>
    <p class="small muted">Escolha quantos dias você tem e, se quiser, os grupos que deseja priorizar. Os grupos priorizados recebem um exercício a mais e 4 séries.</p>
    <div class="between"><p class="lbl">Dias por semana</p><div class="stepper"><button data-d="-1" aria-label="Menos dias">−</button><input readonly value="${st.dias}" aria-label="Dias por semana"><button data-d="1" aria-label="Mais dias">+</button></div></div>
    <div class="stack"><p class="lbl">Priorizar</p><div class="wrap">${GROUP_FILTERS.map(([k, n]) => `<button class="chip ${st.prio.includes(k) ? 'on' : ''}" data-p="${k}" aria-pressed="${st.prio.includes(k)}">${n}</button>`).join('')}</div></div>
    ${opts.map((o, i) => `<div class="card pad stack">
      <div class="between"><h2 style="font-size:24px">${esc(o.nome)}</h2><span class="badge">${plural(o.treinos.length, 'treino', 'treinos')}</span></div>
      <p class="small muted">${esc(o.desc)}</p>
      <div class="stack" style="gap:8px">${o.treinos.map((t) => `<div><p style="font-weight:600;font-size:14px">${esc(t.nome)} <span class="muted" style="font-weight:400">· ${t.dias.map((d) => DIAS[d].slice(0, 3)).join(', ')}</span></p><p class="xs muted">${esc(t.exercicios.map((e) => BY_ID[e.exId].nome).join(' · '))}</p></div>`).join('')}</div>
      <button class="btn ghost" data-use="${i}">Criar estes treinos</button>
    </div>`).join('')}
    <p class="xs muted">As sugestões são um ponto de partida: depois de criadas, você pode editar exercícios, séries, repetições e dias.</p>
  </div>`;
  app.querySelectorAll('[data-d]').forEach((b) => b.addEventListener('click', () => { st.dias = Math.max(2, Math.min(6, st.dias + +b.dataset.d)); render(); }));
  app.querySelectorAll('[data-p]').forEach((b) => b.addEventListener('click', () => { const k = b.dataset.p; st.prio = st.prio.includes(k) ? st.prio.filter((x) => x !== k) : [...st.prio, k]; render(); }));
  app.querySelectorAll('[data-use]').forEach((b) => b.addEventListener('click', async () => {
    const o = opts[+b.dataset.use];
    const existing = await db.all('workouts');
    if (existing.length && !(await confirmSheet('Criar treinos', `Serão criados ${o.treinos.length} novos treinos. Os treinos que você já tem continuam salvos.`, 'Criar treinos'))) return;
    let ordem = existing.length;
    for (const t of o.treinos) await db.put('workouts', { id: uid(), nome: t.nome, dias: t.dias, exercicios: t.exercicios, ordem: ordem++, criadoEm: Date.now(), grupos: [...new Set(t.exercicios.flatMap((e) => BY_ID[e.exId].groups))] });
    const pr = await profile(); await db.setMeta('profile', { ...pr, diasSemana: st.dias });
    toast(`${o.treinos.length} treinos criados.`);
    ui.treinosTab = 'treinos'; go('#/treinos');
  }));
}

// ===================== execução =====================
async function viewSessao() {
  const s = await activeSession();
  if (!s) { app.innerHTML = `<div class="screen">${back('#/treinos', 'Treinos')}<h1>Nenhum treino em andamento</h1><p class="small muted">Escolha um treino para começar.</p><a class="btn" href="#/treinos">Ver treinos</a></div>`; return; }
  timer.keepAwake(true);
  cleanup.push(() => timer.keepAwake(false));
  const p = await profile();
  const ss = await doneSessions();
  const idx = Math.min(s.atual || 0, s.itens.length - 1);
  const it = s.itens[idx];
  const ex = BY_ID[it.exId];
  const last = lastFor(ss, it.exId);
  const totalDone = s.itens.reduce((a, i) => a + i.series.filter((x) => x.feito).length, 0), total = s.itens.reduce((a, i) => a + i.series.length, 0);
  const t = timer.timerState();
  app.innerHTML = `<div class="screen">
    <div class="between"><button class="link back" data-exit>${icon.back(18)}Sair</button><button class="link" data-finish>Finalizar</button></div>
    <div><p class="lbl">${esc(s.nome)} · Exercício ${idx + 1} de ${s.itens.length}</p><h1 style="font-size:32px"><a href="#/exercicio/${ex.id}" style="color:inherit;text-decoration:none">${esc(ex.nome)}</a></h1></div>
    <div class="progress" aria-label="${totalDone} de ${total} séries concluídas"><div style="width:${total ? (totalDone / total) * 100 : 0}%"></div></div>
    <div class="chips">${s.itens.map((x, i) => `<button class="chip ${i === idx ? 'on' : ''}" data-goto="${i}">${x.series.every((y) => y.feito) ? '✓ ' : ''}${i + 1}. ${esc(BY_ID[x.exId].nome.split(' ').slice(0, 2).join(' '))}</button>`).join('')}</div>
    <div class="card pad" style="display:flex;gap:12px;align-items:center">
      ${mapsHTML(ex.id, false).replace('class="maps"', 'class="maps sm"')}
      <div class="stack" style="gap:8px;min-width:0;font-size:13.5px;line-height:1.4">
        <p><span class="muted">Principais</span><br>${esc(ex.principais.join(', '))}</p>
        ${ex.secundarios.length ? `<p><span class="muted">Secundários</span><br>${esc(ex.secundarios.slice(0, 3).join(', '))}</p>` : ''}
        <p><span class="muted">Última vez</span><br>${last ? `${last.series.map((x) => `${x.reps ?? '–'}×${kg(x.kg)}${x.kg != null ? ' kg' : ''}`).join(' · ')} <span class="muted">(${fmtShort(last.ts)})</span>` : 'primeira vez'}</p>
      </div>
    </div>
    ${hasFrames(ex.id) ? `<details class="card pad"><summary class="small" style="cursor:pointer;font-weight:600;color:var(--green)">Ver posições do movimento</summary><div style="margin-top:12px">${framesHTML(ex.id)}</div></details>` : ''}
    <div class="card pad stack">
      <div class="setrow xs muted" style="text-transform:uppercase;letter-spacing:.06em"><span style="text-align:center">Série</span><span style="text-align:center">Reps</span><span style="text-align:center">Carga (kg)</span><span></span></div>
      ${it.series.map((x, i) => `<div class="setrow">
        <span class="n">${i + 1}</span>
        <input inputmode="numeric" data-r="${i}" aria-label="Repetições da série ${i + 1}" placeholder="${it.alvoReps}" value="${x.reps ?? ''}">
        <input inputmode="decimal" data-k="${i}" aria-label="Carga da série ${i + 1} em kg" placeholder="${x.sugKg != null ? kg(x.sugKg) : 'kg'}" value="${x.kg != null ? kg(x.kg) : ''}">
        <button class="check ${x.feito ? 'on' : ''}" data-done="${i}" aria-label="${x.feito ? 'Série concluída; tocar para desfazer' : 'Concluir série ' + (i + 1)}" aria-pressed="${x.feito}">${icon.check(18, 'currentColor', 2.2)}</button>
      </div>`).join('')}
      <div class="row" style="justify-content:space-between"><button class="link" data-addset>${icon.plus(16)}Série</button>${it.series.length > 1 ? `<button class="link" style="color:var(--muted)" data-rmset>Remover última</button>` : ''}</div>
    </div>
    <div class="card pad stack" style="align-items:center;gap:14px" id="rest">
      <p class="lbl" style="align-self:flex-start">Descanso</p>
      <div class="ring"><svg width="150" height="150" viewBox="0 0 150 150" aria-hidden="true"><circle cx="75" cy="75" r="66" fill="none" stroke="#E7DDCE" stroke-width="7"/><circle data-arc cx="75" cy="75" r="66" fill="none" stroke="#3F4936" stroke-width="7" stroke-linecap="round" stroke-dasharray="414.69" stroke-dashoffset="0"/></svg>
        <div class="c"><span class="t" data-clock role="timer">${timer.fmtClock(t.remaining)}</span><span class="xs muted" data-status></span></div></div>
      <div class="row" style="width:100%"><button class="btn" style="flex:1" data-tt>Iniciar</button><button class="btn soft" data-tr>Reiniciar</button></div>
      <div class="wrap" style="justify-content:center">${[60, 90, 120, 180].map((v) => `<button class="chip ${t.dur === v ? 'on' : ''}" data-dur="${v}">${v < 120 ? v + ' s' : v / 60 + ' min'}</button>`).join('')}</div>
      <p class="xs muted" style="text-align:center">Começa sozinho ao concluir uma série. Continua contando com a tela bloqueada; o aviso sonoro toca com o FORMA aberto.</p>
    </div>
    <div class="grid2">
      <button class="btn soft" data-prev ${idx === 0 ? 'disabled' : ''}>Anterior</button>
      ${idx < s.itens.length - 1 ? `<button class="btn ghost" data-next>Próximo</button>` : `<button class="btn" data-finish>Finalizar treino</button>`}
    </div>
    <p class="xs muted" style="text-align:center">Cada série é salva no momento em que você a conclui.</p>
  </div>`;

  // cronômetro na tela
  const arc = app.querySelector('[data-arc]'), clock = app.querySelector('[data-clock]'), status = app.querySelector('[data-status]'), tt = app.querySelector('[data-tt]');
  const paint = (st) => {
    clock.textContent = timer.fmtClock(st.remaining);
    arc.setAttribute('stroke-dashoffset', (414.69 * (1 - (st.dur ? st.remaining / st.dur : 0))).toFixed(1));
    status.textContent = st.running ? 'em andamento' : st.done ? 'descanso concluído' : st.remaining < st.dur ? 'pausado' : 'pronto';
    tt.textContent = st.running ? 'Pausar' : st.remaining > 0 && st.remaining < st.dur ? 'Continuar' : 'Iniciar';
  };
  paint(t);
  cleanup.push(timer.subscribe(paint));
  tt.addEventListener('click', () => timer.toggle());
  app.querySelector('[data-tr]').addEventListener('click', () => timer.reset());
  app.querySelectorAll('[data-dur]').forEach((b) => b.addEventListener('click', () => { timer.setDuration(+b.dataset.dur); app.querySelectorAll('[data-dur]').forEach((x) => x.classList.toggle('on', x === b)); }));

  const save = () => db.put('sessions', s);
  app.querySelectorAll('[data-r]').forEach((inp) => inp.addEventListener('change', () => { const v = parseInt(inp.value, 10); it.series[+inp.dataset.r].reps = Number.isFinite(v) && v >= 0 ? v : null; save(); }));
  app.querySelectorAll('[data-k]').forEach((inp) => inp.addEventListener('change', () => { const v = num(inp.value); it.series[+inp.dataset.k].kg = v != null && v >= 0 ? v : null; if (inp.value && v == null) toast('Use apenas números na carga (ex.: 22,5).', 'err'); save(); }));
  app.querySelectorAll('[data-done]').forEach((b) => b.addEventListener('click', async () => {
    timer.unlockAudio();
    const i = +b.dataset.done, x = it.series[i];
    const r = app.querySelector(`[data-r="${i}"]`), k = app.querySelector(`[data-k="${i}"]`);
    if (!x.feito) {
      const rv = parseInt(r.value, 10); x.reps = Number.isFinite(rv) ? rv : it.alvoReps;
      const kv = num(k.value); x.kg = kv != null ? kv : x.sugKg ?? null;
      x.feito = true;
      await save();
      if (it.series.every((y) => y.feito) && idx < s.itens.length - 1) toast('Exercício concluído. Toque em Próximo quando estiver pronta.');
      timer.start(timer.timerState().dur || p.descanso);
    } else { x.feito = false; await save(); }
    render();
  }));
  app.querySelector('[data-addset]').addEventListener('click', async () => { const l = it.series.at(-1); it.series.push({ reps: null, kg: null, feito: false, sugKg: l?.kg ?? l?.sugKg ?? null }); await save(); render(); });
  app.querySelector('[data-rmset]')?.addEventListener('click', async () => { if (it.series.at(-1).feito && !(await confirmSheet('Remover série concluída?', 'A última série já foi registrada.', 'Remover', true))) return; it.series.pop(); await save(); render(); });
  app.querySelectorAll('[data-goto]').forEach((b) => b.addEventListener('click', async () => { s.atual = +b.dataset.goto; await save(); render(); }));
  app.querySelector('[data-prev]').addEventListener('click', async () => { s.atual = Math.max(0, idx - 1); await save(); render(); });
  app.querySelector('[data-next]')?.addEventListener('click', async () => { s.atual = idx + 1; await save(); render(); });
  app.querySelectorAll('[data-finish]').forEach((b) => b.addEventListener('click', () => finishSession(s)));
  app.querySelector('[data-exit]').addEventListener('click', () => {
    sheet(`<h2>Sair do treino</h2><p class="small muted">O treino fica salvo como em andamento e você pode continuar depois pela tela Início.</p>
      <a class="btn block" href="#/" data-close>Sair e continuar depois</a>
      <button class="btn danger block" data-discard>Descartar este treino</button>
      <button class="btn soft block" data-close>Voltar ao treino</button>`, {
      onOpen: (el, close) => el.querySelector('[data-discard]').addEventListener('click', async () => {
        close();
        if (!(await confirmSheet('Descartar treino?', 'As séries registradas nesta sessão serão apagadas.', 'Descartar', true))) return;
        await db.del('sessions', s.id); await db.setMeta('activeSession', null); timer.reset(); toast('Treino descartado.'); go('#/');
      }),
    });
  });
}
async function finishSession(s) {
  const done = s.itens.reduce((a, i) => a + i.series.filter((x) => x.feito).length, 0);
  if (!done) { if (await confirmSheet('Nenhuma série concluída', 'Marque ao menos uma série como concluída ou descarte o treino pela opção Sair.', 'Entendi')) return; return; }
  const pending = s.itens.reduce((a, i) => a + i.series.filter((x) => !x.feito).length, 0);
  if (pending && !(await confirmSheet('Finalizar treino?', `${plural(pending, 'série ainda não foi concluída e não será registrada', 'séries ainda não foram concluídas e não serão registradas')}.`, 'Finalizar'))) return;
  s.fim = Date.now();
  for (const it of s.itens) it.series = it.series.filter((x) => x.feito);
  s.itens = s.itens.filter((it) => it.series.length);
  await db.put('sessions', s);
  await db.setMeta('activeSession', null);
  timer.reset();
  toast('Treino finalizado e salvo.');
  go(`#/historico/${s.id}`);
}

async function viewHistorico(id) {
  const s = await db.get('sessions', id);
  if (!s || !s.fim) { toast('Registro não encontrado.', 'err'); return go('#/treinos'); }
  const ss = (await doneSessions()).filter((x) => x.inicio < s.inicio);
  app.innerHTML = `<div class="screen">
    ${back('#/treinos', 'Treinos')}
    <div><p class="lbl">${fmtDay(s.inicio)} · ${duration(s)}</p><h1>${esc(s.nome)}</h1></div>
    ${s.itens.map((it) => {
      const ex = BY_ID[it.exId]; const prev = lastFor(ss, it.exId); const b = best(it), pb = prev ? Math.max(...prev.series.map((x) => x.kg ?? -1)) : null;
      const diff = b != null && pb != null && pb >= 0 ? b - pb : null;
      return `<div class="card pad stack" style="gap:8px">
        <div class="between"><a href="#/exercicio/${it.exId}" style="color:var(--ink);text-decoration:none;font-weight:600;font-size:15px">${esc(ex?.nome || it.exId)}</a>${diff == null ? '' : diff > 0 ? `<span class="badge ok">+${kg(diff)} kg</span>` : diff < 0 ? `<span class="badge">−${kg(-diff)} kg</span>` : '<span class="badge">mantido</span>'}</div>
        <p class="small">${it.series.map((x, i) => `<span class="num">${i + 1}ª: ${x.reps ?? '–'} reps${x.kg != null ? ` · ${kg(x.kg)} kg` : ''}</span>`).join('<br>')}</p>
        ${prev ? `<p class="xs muted">Anterior (${fmtShort(prev.ts)}): ${prev.series.map((x) => `${x.reps ?? '–'}×${kg(x.kg)}`).join(' · ')}</p>` : '<p class="xs muted">Primeiro registro deste exercício.</p>'}
      </div>`;
    }).join('')}
    <button class="btn danger block" data-del>${icon.trash(18)}Excluir este registro</button>
  </div>`;
  app.querySelector('[data-del]').addEventListener('click', async () => {
    if (!(await confirmSheet('Excluir registro?', 'Este treino realizado sairá do histórico e da evolução das cargas.', 'Excluir', true))) return;
    await db.del('sessions', s.id); toast('Registro excluído.'); go('#/treinos');
  });
}

// ===================== biblioteca =====================
function filterExercises(q, g, eq) {
  const norm = (t) => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  const nq = norm(q.trim());
  return EXERCISES.filter((e) => (!g || e.groups.includes(g)) && (!eq || e.equip.includes(eq)) && (!nq || norm(e.nome + ' ' + e.principais.join(' ') + ' ' + e.secundarios.join(' ')).includes(nq)));
}
async function viewBiblioteca() {
  app.innerHTML = `<div class="screen">
    <h1>Biblioteca</h1>
    <label class="search">${icon.search(18, '#655747')}<span class="sr">Pesquisar exercício</span><input type="search" data-q placeholder="Pesquisar exercício" value="${esc(ui.libQuery)}" autocomplete="off"></label>
    <div class="stack" style="gap:8px"><p class="lbl">Grupo muscular</p><div class="chips" data-gs>${[['', 'Todos'], ...GROUP_FILTERS].map(([k, n]) => `<button class="chip ${(ui.libGroup || '') === k ? 'on' : ''}" data-g="${k}">${n}</button>`).join('')}</div></div>
    <div class="stack" style="gap:8px"><p class="lbl">Equipamento</p><div class="chips" data-es>${['', ...EQUIPMENT].map((k) => `<button class="chip ${(ui.libEquip || '') === k ? 'on' : ''}" data-e="${k}">${k || 'Todos'}</button>`).join('')}</div></div>
    <p class="small muted" data-count></p>
    <div class="card list" data-res></div>
  </div>`;
  const res = app.querySelector('[data-res]'), count = app.querySelector('[data-count]');
  const draw = () => {
    const items = filterExercises(ui.libQuery, ui.libGroup, ui.libEquip);
    count.textContent = plural(items.length, 'exercício', 'exercícios');
    res.innerHTML = items.map((e) => `<a class="item" href="#/exercicio/${e.id}">${thumbHTML(e.id)}<div class="grow"><p class="t">${esc(e.nome)}</p><p class="s">${esc(e.principais.join(', '))} · ${esc(e.equip.join(', '))}</p></div>${chev}</a>`).join('') || '<div class="empty">Nenhum exercício com esses filtros.</div>';
  };
  app.querySelector('[data-q]').addEventListener('input', (e) => { ui.libQuery = e.target.value; draw(); });
  app.querySelector('[data-gs]').addEventListener('click', (e) => { const b = e.target.closest('[data-g]'); if (!b) return; ui.libGroup = b.dataset.g || null; app.querySelectorAll('[data-g]').forEach((x) => x.classList.toggle('on', x === b)); draw(); });
  app.querySelector('[data-es]').addEventListener('click', (e) => { const b = e.target.closest('[data-e]'); if (!b) return; ui.libEquip = b.dataset.e || null; app.querySelectorAll('[data-e]').forEach((x) => x.classList.toggle('on', x === b)); draw(); });
  draw();
}
async function viewExercicio(id) {
  const e = BY_ID[id];
  if (!e) { toast('Exercício não encontrado.', 'err'); return go('#/biblioteca'); }
  const hist = history(await doneSessions(), id);
  app.innerHTML = `<div class="screen">
    <button class="link back" data-back>${icon.back(18)}Voltar</button>
    <div><p class="lbl">${esc(e.groups.map((g) => GROUP_NAME[g]).join(' · '))}</p><h1 style="font-size:34px">${esc(e.nome)}</h1></div>
    ${hasFrames(id) ? `<section class="card" style="padding:16px 12px 14px"><p class="lbl" style="padding-left:4px;margin-bottom:10px">Movimento · vista lateral</p>${framesHTML(id)}</section>` : ''}
    <section class="card pad" style="display:flex;gap:14px;align-items:center">
      ${mapsHTML(id)}
      <div class="stack" style="gap:16px;min-width:0">
        <div class="stack" style="gap:8px"><p class="lbl">Principais</p><ul class="plain">${e.principais.map((m) => `<li class="row" style="gap:10px;font-size:14px"><span class="dot" style="background:#3F4936"></span>${esc(m)}</li>`).join('')}</ul></div>
        ${e.secundarios.length ? `<div class="stack" style="gap:8px"><p class="lbl">Secundários</p><ul class="plain">${e.secundarios.map((m) => `<li class="row" style="gap:10px;font-size:14px"><span class="dot" style="background:#97A07F"></span>${esc(m)}</li>`).join('')}</ul></div>` : ''}
      </div>
    </section>
    ${e.highlight.gluteo_minimo ? '<p class="xs muted">O glúteo mínimo fica sob o glúteo médio; aparece tracejado por ser um músculo profundo.</p>' : ''}
    <section class="stack"><p class="lbl">Equipamentos</p><div class="wrap">${e.equip.map((q) => `<span class="badge" style="background:var(--card);border:1px solid var(--line);color:var(--ink);font-size:13px;padding:6px 12px">${esc(q)}</span>`).join('')}</div></section>
    <section class="stack"><p class="lbl">Execução</p><ol class="plain steps">${e.passos.map((s, i) => `<li><span class="step-n">${i + 1}</span><span>${esc(s)}</span></li>`).join('')}</ol></section>
    ${hist.length ? `<a class="btn soft block" href="#/evolucao" data-evo>${icon.chart(18)}Ver evolução da carga</a>` : ''}
    <button class="btn block" data-add>Adicionar a um treino</button>
  </div>`;
  app.querySelector('[data-back]').addEventListener('click', () => (history_length() > 1 ? window.history.back() : go('#/biblioteca')));
  app.querySelector('[data-evo]')?.addEventListener('click', () => { ui.evoEx = id; });
  app.querySelector('[data-add]').addEventListener('click', async () => {
    const ws = await workoutsSorted();
    sheet(`<h2>Adicionar a um treino</h2>
      ${ws.length ? `<div class="card list">${ws.map((w) => `<button class="item" data-w="${w.id}"><div class="grow"><p class="t">${esc(w.nome)}</p><p class="s">${plural(w.exercicios.length, 'exercício', 'exercícios')}</p></div>${icon.plus(18, '#3F4936')}</button>`).join('')}</div>` : '<p class="small muted">Você ainda não tem treinos.</p>'}
      <button class="btn ghost block" data-new>Criar treino novo com este exercício</button>`, {
      onOpen: (el, close) => {
        el.querySelectorAll('[data-w]').forEach((b) => b.addEventListener('click', async () => {
          const w = await db.get('workouts', b.dataset.w);
          if (w.exercicios.some((x) => x.exId === id) && !(await confirmSheet('Exercício já está no treino', 'Adicionar de novo mesmo assim?', 'Adicionar'))) return;
          w.exercicios.push({ exId: id, series: 3, reps: 10 }); await db.put('workouts', w); close(); toast(`Adicionado a "${w.nome}".`);
        }));
        el.querySelector('[data-new]').addEventListener('click', () => { draft = { id: uid(), nome: '', dias: [], exercicios: [{ exId: id, series: 3, reps: 10 }], criadoEm: Date.now(), _for: 'novo' }; close(); go('#/treinos/novo'); });
      },
    });
  });
}
const history_length = () => window.history.length;

// ===================== evolução =====================
async function viewEvolucao() {
  const ss = (await doneSessions()).slice().reverse();
  const withHist = EXERCISES.filter((e) => ss.some((s) => s.itens.some((i) => i.exId === e.id && i.series.some((x) => x.feito && x.kg != null))));
  if (!withHist.length) {
    app.innerHTML = `<div class="screen"><div><p class="lbl">Progressão de carga</p><h1>Evolução</h1></div>
      <div class="card empty">${icon.chart(28, '#97A07F')}<p style="margin-top:10px">Quando você finalizar treinos registrando as cargas, a evolução de cada exercício aparece aqui, em gráfico e por escrito.</p></div>
      <a class="btn" href="#/treinos">Ir para os treinos</a></div>`;
    return;
  }
  if (!ui.evoEx || !withHist.find((e) => e.id === ui.evoEx)) {
    // padrão: exercício treinado mais recentemente
    const lastS = ss[ss.length - 1]; ui.evoEx = lastS.itens.find((i) => withHist.some((e) => e.id === i.exId))?.exId || withHist[0].id;
  }
  const per = PERIODS.find((x) => x[0] === ui.evoPeriod) || PERIODS[1];
  const full = history(ss, ui.evoEx);
  const h = inPeriod(full, per[2]);
  const sm = summary(h, per[1]);
  const others = withHist.map((e) => ({ e, h: inPeriod(history(ss, e.id), per[2]) })).filter((x) => x.h.length).sort((a, b) => (b.h.at(-1).kg - b.h[0].kg) - (a.h.at(-1).kg - a.h[0].kg));
  app.innerHTML = `<div class="screen">
    <div><p class="lbl">Progressão de carga</p><h1>Evolução</h1></div>
    <label class="field"><span class="sr">Exercício</span><select class="input" data-ex style="font-weight:500">${withHist.map((e) => `<option value="${e.id}" ${e.id === ui.evoEx ? 'selected' : ''}>${esc(e.nome)}</option>`).join('')}</select></label>
    <div class="seg" role="tablist">${PERIODS.map(([k, n]) => `<button class="${k === per[0] ? 'on' : ''}" data-per="${k}" role="tab">${n}</button>`).join('')}</div>
    ${sm ? `<div class="card pad stack" style="gap:12px">
      <div class="between" style="align-items:flex-end"><div><span class="serif" style="font-size:42px;line-height:1;color:var(--green)">${sm.delta > 0 ? '+' : sm.delta < 0 ? '−' : ''}${kg(Math.abs(sm.delta))} kg</span><p class="xs muted" style="margin-top:4px">carga máxima · ${per[1].toLowerCase()}</p></div><span class="badge ${sm.status === 'progresso' && sm.delta > 0 ? 'ok' : ''}">${esc(sm.badge)}</span></div>
      <p style="font-size:14.5px;line-height:1.55">${sm.text}</p>
    </div>
    <div class="card" style="padding:16px 12px 10px"><p class="lbl" style="padding-left:4px;margin-bottom:6px">Carga máxima por sessão (kg)</p>${lineChart(h.map((x) => ({ ts: x.ts, v: x.kg })), { label: BY_ID[ui.evoEx].nome })}</div>`
    : `<div class="card empty">Sem registros deste exercício em ${per[1].toLowerCase()}. Escolha um período maior.</div>`}
    <div class="stack"><p class="lbl">Todos os exercícios · ${per[1].toLowerCase()}</p>
      <div class="card list">${others.map(({ e, h: hh }) => { const d = hh.at(-1).kg - hh[0].kg; return `<button class="item" data-pick="${e.id}" style="align-items:flex-start"><div class="grow"><p class="t">${esc(e.nome)}</p><p class="s">${esc(shortLine(hh))}</p></div><span style="font-weight:600;font-size:14px;color:${d > 0 ? 'var(--green)' : 'var(--muted)'};white-space:nowrap">${hh.length < 2 ? '—' : `${d > 0 ? '+' : d < 0 ? '−' : '+'}${kg(Math.abs(d))} kg`}</span></button>`; }).join('') || '<div class="empty">Nenhum registro no período.</div>'}</div>
    </div>
    <p class="xs muted">A carga máxima de cada sessão é a maior carga entre as séries concluídas daquele exercício.</p>
  </div>`;
  app.querySelector('[data-ex]').addEventListener('change', (e) => { ui.evoEx = e.target.value; render(); });
  app.querySelectorAll('[data-per]').forEach((b) => b.addEventListener('click', () => { ui.evoPeriod = b.dataset.per; render(); }));
  app.querySelectorAll('[data-pick]').forEach((b) => b.addEventListener('click', () => { ui.evoEx = b.dataset.pick; render(); }));
}

// ===================== perfil =====================
async function viewPerfil() {
  const p = await profile();
  const ms = (await db.all('measurements')).sort((a, b) => a.data - b.data);
  const lastBackup = await db.meta('lastBackup');
  const [mk, mname, munit] = MEASURES.find((m) => m[0] === ui.measure);
  const series = ms.filter((m) => m[mk] != null).map((m) => ({ ts: m.data, v: m[mk] }));
  const ids = ms.map((m) => m.id);
  if (!ids.includes(ui.cmpA)) ui.cmpA = ids[0] || null;
  if (!ids.includes(ui.cmpB)) ui.cmpB = ids.at(-1) || null;
  const A = ms.find((m) => m.id === ui.cmpA), B = ms.find((m) => m.id === ui.cmpB);
  app.innerHTML = `<div class="screen">
    <h1>Perfil</h1>
    <div class="card list">
      ${prow('Nome', p.nome ? esc(p.nome) : '<span class="muted">Toque para preencher</span>')}
      ${prow('Objetivo', p.objetivo ? esc(p.objetivo) : '<span class="muted">Toque para preencher</span>')}
      ${prow('Dias de treino', `${p.diasSemana} por semana`)}
      ${prow('Descanso padrão', `${p.descanso} s`)}
    </div>
    <div class="between" style="margin-top:4px"><h2>Medidas corporais</h2><button class="btn sm" data-newm>${icon.plus(14, 'currentColor', 2.2)}Registrar</button></div>
    ${ms.length ? `
      <div class="card" style="padding:14px 12px 10px"><div class="chips" style="margin:0 -12px 8px;padding:0 12px">${MEASURES.map(([k, n]) => `<button class="chip ${k === mk ? 'on' : ''}" data-m="${k}">${n}</button>`).join('')}</div>
        ${series.length ? lineChart(series, { unit: munit, label: mname }) : `<div class="empty">Nenhum registro de ${mname.toLowerCase()}.</div>`}</div>
      ${ms.length > 1 ? `<div class="stack"><p class="lbl">Comparação</p>
        <div class="grid2"><label class="field">De<select class="input" data-ca>${ms.map((m) => `<option value="${m.id}" ${m.id === ui.cmpA ? 'selected' : ''}>${fmtShort(m.data)} ${new Date(m.data).getFullYear()}</option>`).join('')}</select></label>
        <label class="field">Para<select class="input" data-cb>${ms.map((m) => `<option value="${m.id}" ${m.id === ui.cmpB ? 'selected' : ''}>${fmtShort(m.data)} ${new Date(m.data).getFullYear()}</option>`).join('')}</select></label></div>
        <div class="card list">${MEASURES.filter(([k]) => A?.[k] != null || B?.[k] != null).map(([k, n, u]) => { const a = A?.[k], b = B?.[k]; const d = a != null && b != null ? b - a : null; return `<div class="item"><p class="grow" style="font-size:14.5px;font-weight:500">${n}</p><span class="small muted num">${a != null ? kg(a) : '—'} → <strong style="color:var(--ink)">${b != null ? kg(b) + ' ' + u : '—'}</strong></span><span class="badge ${d ? 'ok' : ''}" style="min-width:52px;text-align:center">${d == null ? '—' : (d > 0 ? '+' : d < 0 ? '−' : '') + kg(Math.abs(d))}</span></div>`; }).join('')}</div></div>` : ''}
      <details class="card"><summary class="item" style="cursor:pointer"><span class="grow t">Todos os registros (${ms.length})</span>${icon.down(16, '#655747')}</summary>
        <div class="list">${ms.slice().reverse().map((m) => `<div class="item"><div class="grow"><p class="t">${fmtDate(m.data)} ${new Date(m.data).getFullYear()}</p><p class="s">${MEASURES.filter(([k]) => m[k] != null).map(([k, n, u]) => `${n} ${kg(m[k])} ${u}`).join(' · ')}</p></div><button class="icon-btn" data-editm="${m.id}" aria-label="Editar registro">${icon.edit(16)}</button></div>`).join('')}</div></details>`
    : `<div class="card empty">Registre peso, cintura, quadril, braços, coxas e panturrilhas para acompanhar a evolução em gráfico e comparar datas.</div>`}
    <div class="card list" style="margin-top:4px">
      <a class="item" href="#/perfil/backup"><div class="grow"><p class="t">Backup e exportação</p><p class="s">${lastBackup ? `Último backup ${relDays(lastBackup)}` : 'Nenhum backup feito ainda'}</p></div>${chev}</a>
      <button class="item" data-about><div class="grow"><p class="t">Sobre os seus dados</p><p class="s">Onde ficam e como não perder</p></div>${chev}</button>
    </div>
    <p class="xs muted" style="text-align:center">FORMA · versão 1.0 · uso pessoal</p>
  </div>`;
  app.querySelectorAll('[data-prof]').forEach((b) => b.addEventListener('click', () => editProfile(p)));
  app.querySelector('[data-newm]').addEventListener('click', () => editMeasure(null, ms));
  app.querySelectorAll('[data-editm]').forEach((b) => b.addEventListener('click', () => editMeasure(ms.find((m) => m.id === b.dataset.editm), ms)));
  app.querySelectorAll('[data-m]').forEach((b) => b.addEventListener('click', () => { ui.measure = b.dataset.m; render(); }));
  app.querySelector('[data-ca]')?.addEventListener('change', (e) => { ui.cmpA = e.target.value; render(); });
  app.querySelector('[data-cb]')?.addEventListener('change', (e) => { ui.cmpB = e.target.value; render(); });
  app.querySelector('[data-about]').addEventListener('click', aboutData);
}
const prow = (label, html) => `<button class="item" data-prof><span class="muted" style="font-size:14px;flex:none">${label}</span><span class="grow" style="text-align:right;font-weight:500;font-size:14px">${html}</span></button>`;

function editProfile(p) {
  sheet(`<h2>Seus dados</h2>
    <label class="field">Nome<input class="input" data-f="nome" maxlength="40" value="${esc(p.nome)}" autocomplete="given-name"></label>
    <label class="field">Objetivo<input class="input" data-f="objetivo" maxlength="80" value="${esc(p.objetivo)}" placeholder="Ex.: ganhar força nos glúteos"></label>
    <div class="grid2"><label class="field">Dias de treino por semana<select class="input" data-f="diasSemana">${[1, 2, 3, 4, 5, 6, 7].map((n) => `<option ${n === p.diasSemana ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
    <label class="field">Descanso padrão<select class="input" data-f="descanso">${[45, 60, 90, 120, 150, 180].map((n) => `<option value="${n}" ${n === p.descanso ? 'selected' : ''}>${n < 120 ? n + ' s' : n / 60 + ' min'}</option>`).join('')}</select></label></div>
    <button class="btn block" data-ok>Salvar</button><button class="btn soft block" data-close>Cancelar</button>`, {
    onOpen: (el, close) => el.querySelector('[data-ok]').addEventListener('click', async () => {
      const v = (k) => el.querySelector(`[data-f="${k}"]`).value;
      await db.setMeta('profile', { ...p, nome: v('nome').trim(), objetivo: v('objetivo').trim(), diasSemana: +v('diasSemana'), descanso: +v('descanso') });
      if (!timer.timerState().running) timer.setDuration(+v('descanso'));
      close(); toast('Dados salvos.'); render();
    }),
  });
}

function editMeasure(m, all) {
  const isNew = !m;
  const today = new Date(); const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const lastM = all.at(-1);
  sheet(`<h2>${isNew ? 'Registrar medidas' : 'Editar medidas'}</h2>
    <label class="field">Data<input class="input" type="date" data-date value="${iso(m ? new Date(m.data) : today)}" max="${iso(today)}"></label>
    <div class="grid2">${MEASURES.map(([k, n, u]) => `<label class="field">${n} (${u})<input class="input" inputmode="decimal" data-v="${k}" value="${m?.[k] != null ? kg(m[k]) : ''}" placeholder="${lastM?.[k] != null ? kg(lastM[k]) : ''}"></label>`).join('')}</div>
    <p class="xs muted">Preencha só o que mediu. Os campos vazios ficam sem registro nesta data.</p>
    <button class="btn block" data-ok>Salvar</button>
    ${isNew ? '' : '<button class="btn danger block" data-del>Excluir registro</button>'}
    <button class="btn soft block" data-close>Cancelar</button>`, {
    onOpen: (el, close) => {
      el.querySelector('[data-ok]').addEventListener('click', async () => {
        const dv = el.querySelector('[data-date]').value;
        if (!dv) { toast('Informe a data.', 'err'); return; }
        const [y, mo, d] = dv.split('-').map(Number);
        const rec = { id: m?.id || uid(), data: new Date(y, mo - 1, d, 12).getTime() };
        let any = false, bad = false;
        for (const [k] of MEASURES) { const raw = el.querySelector(`[data-v="${k}"]`).value.trim(); const v = num(raw); if (raw && (v == null || v <= 0)) bad = true; rec[k] = raw && v > 0 ? v : null; if (rec[k] != null) any = true; }
        if (bad) { toast('Use apenas números positivos (ex.: 62,5).', 'err'); return; }
        if (!any) { toast('Preencha pelo menos uma medida.', 'err'); return; }
        await db.put('measurements', rec); close(); toast('Medidas salvas.'); ui.cmpB = null; render();
      });
      el.querySelector('[data-del]')?.addEventListener('click', async () => {
        close();
        if (!(await confirmSheet('Excluir registro?', `As medidas de ${fmtDate(m.data)} serão apagadas.`, 'Excluir', true))) return;
        await db.del('measurements', m.id); toast('Registro excluído.'); render();
      });
    },
  });
}

function aboutData() {
  sheet(`<h2>Sobre os seus dados</h2>
    <p class="small">Tudo o que você registra no FORMA fica salvo apenas neste iPhone, no armazenamento do próprio app. Nada é enviado para servidores.</p>
    <div class="note" style="flex-direction:column;gap:8px"><p class="lbl">Para não perder seus dados</p>
      <p class="small">1. Abra o FORMA sempre pelo ícone da tela inicial.</p>
      <p class="small">2. Antes de apagar o ícone ou limpar os dados do Safari, exporte um backup.</p>
      <p class="small">3. Faça um backup por semana e guarde o arquivo no iCloud Drive.</p>
      <p class="small">4. Ao trocar de iPhone, instale o FORMA e importe o último arquivo.</p></div>
    <button class="btn soft block" data-close>Fechar</button>`);
}

// ---------- backup ----------
async function viewBackup() {
  const p = await profile();
  const [ws, ss, ms, lastBackup, pre] = [await db.all('workouts'), await doneSessions(), await db.all('measurements'), await db.meta('lastBackup'), await db.meta('preImport')];
  const persisted = navigator.storage && navigator.storage.persisted ? await navigator.storage.persisted().catch(() => false) : false;
  app.innerHTML = `<div class="screen">
    ${back('#/perfil', 'Perfil')}
    <h1>Backup</h1>
    ${previewNote()}
    <div class="card pad stack" style="gap:12px">
      <div class="row"><span style="width:40px;height:40px;border-radius:12px;background:var(--beige);display:flex;align-items:center;justify-content:center;flex:none">${icon.phone(20, '#3F4936')}</span>
        <div><p style="font-weight:500">Dados salvos neste iPhone</p><p class="xs muted">${plural(ss.length, 'treino realizado', 'treinos realizados')} · ${plural(ws.length, 'treino montado', 'treinos montados')} · ${plural(ms.length, 'medição', 'medições')}</p></div></div>
      <div class="between small" style="padding-top:12px;border-top:1px solid var(--line)"><span class="muted">Último backup</span><span style="font-weight:500">${lastBackup ? `${fmtDate(lastBackup)} · ${relDays(lastBackup)}` : 'nunca'}</span></div>
      ${persisted ? '' : '<p class="xs muted">Dica: use o FORMA instalado na tela inicial para o iPhone manter os dados guardados com mais segurança.</p>'}
    </div>
    <div class="stack" style="gap:8px"><button class="btn block" data-exp>${icon.upload(18)}Exportar backup</button><p class="xs muted" style="padding:0 6px">Cria um arquivo .json com todos os seus dados. Na folha de compartilhamento, escolha "Salvar em Arquivos" e guarde no iCloud Drive.</p></div>
    <div class="stack" style="gap:8px"><label class="btn ghost block" style="cursor:pointer">${icon.download(18)}Importar backup<input type="file" accept=".json,application/json" data-imp class="sr"></label><p class="xs muted" style="padding:0 6px">O FORMA confere o arquivo e mostra o que ele contém antes de substituir. Uma cópia dos dados atuais é guardada antes da troca.</p></div>
    <div class="card list">
      <label class="item" style="cursor:pointer"><span class="grow" style="font-size:14.5px">Lembrar de exportar a cada 7 dias</span><span class="toggle"><input type="checkbox" data-rem ${p.lembreteBackup ? 'checked' : ''} aria-label="Lembrar de exportar a cada 7 dias"><span></span></span></label>
      <button class="item" data-csv><span class="grow" style="font-size:14.5px">Exportar planilha (CSV)</span>${chev}</button>
      ${pre ? `<button class="item" data-undo><div class="grow"><p class="t">Desfazer última importação</p><p class="s">Volta aos dados de ${fmtDate(pre.em)}</p></div>${chev}</button>` : ''}
    </div>
    <div class="note" style="flex-direction:column;gap:8px"><p class="lbl">Para não perder seus dados</p>
      <p class="small">1. Abra o FORMA sempre pelo ícone da tela inicial.</p>
      <p class="small">2. Antes de apagar o ícone ou limpar o Safari, exporte um backup.</p>
      <p class="small">3. Ao trocar de iPhone, instale o FORMA e importe o último arquivo.</p></div>
  </div>`;
  app.querySelector('[data-exp]').addEventListener('click', async (e) => {
    e.currentTarget.disabled = true;
    try { const r = await exportJSON(); if (r !== 'cancelled') toast('Backup exportado. Guarde o arquivo em um lugar seguro.'); else toast('Exportação cancelada.'); } catch (err) { toast('Não foi possível exportar: ' + err.message, 'err', 4000); }
    render();
  });
  app.querySelector('[data-csv]').addEventListener('click', async () => { try { const r = await exportCSV(); if (r !== 'cancelled') toast('Planilha exportada.'); } catch (err) { toast('Não foi possível exportar: ' + err.message, 'err'); } });
  app.querySelector('[data-rem]').addEventListener('change', async (e) => { await db.setMeta('profile', { ...p, lembreteBackup: e.target.checked }); toast(e.target.checked ? 'Lembrete ativado.' : 'Lembrete desativado.'); });
  app.querySelector('[data-imp]').addEventListener('change', async (e) => {
    const file = e.target.files[0]; e.target.value = '';
    let parsed;
    try { parsed = await readBackup(file); } catch (err) { toast(err.message, 'err', 4500); return; }
    const r = parsed.resumo;
    const ok = await confirmSheet('Importar este backup?', `Arquivo de ${r.exportadoEm ? fmtDate(Date.parse(r.exportadoEm)) + ' de ' + new Date(r.exportadoEm).getFullYear() : 'data desconhecida'}: ${plural(r.sessoes, 'treino realizado', 'treinos realizados')}, ${plural(r.treinos, 'treino montado', 'treinos montados')} e ${plural(r.medidas, 'medição', 'medições')}. Os dados atuais deste iPhone serão substituídos (uma cópia fica guardada para desfazer).`, 'Importar e substituir');
    if (!ok) return;
    try { await applyBackup(parsed.data); toast('Backup importado com sucesso.'); timer.reset(); go('#/'); } catch (err) { toast('A importação falhou e nada foi alterado: ' + err.message, 'err', 5000); }
  });
  app.querySelector('[data-undo]')?.addEventListener('click', async () => {
    if (!(await confirmSheet('Desfazer importação?', 'Os dados voltam a ser os que existiam antes da última importação.', 'Desfazer'))) return;
    try { await restorePreImport(); toast('Dados anteriores restaurados.'); go('#/'); } catch (err) { toast(err.message, 'err'); }
  });
}

// ===================== barra do descanso (fora da tela de treino) =====================
function restPill() {
  const bar = document.getElementById('restbar');
  const paint = (st) => {
    const show = st.running && !location.hash.startsWith('#/sessao');
    bar.hidden = !show;
    if (show) bar.querySelector('span').textContent = timer.fmtClock(st.remaining);
  };
  timer.subscribe(paint);
  window.addEventListener('hashchange', () => paint(timer.timerState()));
  paint(timer.timerState());
  document.addEventListener('rest-done', () => { if (!location.hash.startsWith('#/sessao')) toast('Descanso concluído.'); });
}

// ===================== início do app =====================
async function boot() {
  try {
    const p = await profile();
    await timer.initTimer(p.descanso);
  } catch (e) {
    app.innerHTML = `<div class="screen"><h1>FORMA</h1><div class="note">${icon.info(20)}<p>Não foi possível abrir o armazenamento do app (${esc(e.message)}). Se estiver em uma aba privada do Safari, abra em uma aba normal ou pelo ícone da tela inicial.</p></div></div>`;
    return;
  }
  restPill();
  window.addEventListener('hashchange', render);
  document.addEventListener('pointerdown', () => { timer.unlockAudio(); requestPersistence(); }, { once: true });
  render();
  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  }
}
boot();
