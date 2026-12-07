// FORMA — utilidades de interface
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const I = (d, extra = '') => (size = 22, color = 'currentColor', sw = 1.7) =>
  `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" ${extra}>${d}</svg>`;
export const icon = {
  home: I('<path d="M3 10.5 12 4l9 6.5V20h-6v-6H9v6H3z"/>'),
  dumbbell: I('<path d="M6.5 7v10M17.5 7v10M3.5 9.5v5M20.5 9.5v5M6.5 12h11"/>'),
  book: I('<path d="M4 19.5V5a2 2 0 0 1 2-2h14v15H6a2 2 0 0 0-2 2zM4 19.5A1.5 1.5 0 0 0 5.5 21H20"/>'),
  chart: I('<path d="M4 20V11M10 20V5M16 20v-6M2 20h20"/>'),
  user: I('<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>'),
  plus: I('<path d="M12 5v14M5 12h14"/>'),
  back: I('<path d="M15 5l-7 7 7 7"/>'),
  chev: I('<path d="M9 5l7 7-7 7"/>'),
  down: I('<path d="M6 9l6 6 6-6"/>'),
  check: I('<path d="M5 12.5l4.5 4.5L19 7.5"/>'),
  play: I('<path d="M7 4l13 8-13 8z" fill="currentColor"/>'),
  upload: I('<path d="M12 15V3M7 8l5-5 5 5M4 15v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4"/>'),
  download: I('<path d="M12 3v12M7 10l5 5 5-5M4 15v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4"/>'),
  search: I('<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/>'),
  clock: I('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>'),
  info: I('<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/>'),
  trash: I('<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>'),
  copy: I('<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/>'),
  edit: I('<path d="M4 20h4L19 9l-4-4L4 16z"/>'),
  up: I('<path d="M6 15l6-6 6 6"/>'),
  phone: I('<rect x="6" y="2.5" width="12" height="19" rx="2.5"/><path d="M10.5 18.5h3"/>'),
  x: I('<path d="M6 6l12 12M18 6 6 18"/>'),
  spark: I('<path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M6 18l2.5-2.5M15.5 8.5 18 6"/>'),
};

export function toast(msg, type = 'ok', ms = 2600) {
  document.querySelectorAll('.toast').forEach((t) => t.remove());
  const t = document.createElement('div');
  t.className = 'toast' + (type === 'err' ? ' err' : '');
  t.setAttribute('role', type === 'err' ? 'alert' : 'status');
  t.textContent = msg;
  document.body.appendChild(t);
  setTimeout(() => t.remove(), ms);
}

// Folha inferior genérica. Retorna o elemento; fecha com close().
export function sheet(html, { onOpen } = {}) {
  const bg = document.createElement('div');
  bg.className = 'sheet-bg';
  bg.innerHTML = `<div class="sheet" role="dialog" aria-modal="true"><div class="grab"></div>${html}</div>`;
  const close = () => bg.remove();
  bg.addEventListener('click', (e) => { if (e.target === bg || e.target.closest('[data-close]')) close(); });
  document.body.appendChild(bg);
  onOpen && onOpen(bg.querySelector('.sheet'), close);
  return { el: bg.querySelector('.sheet'), close };
}

export function confirmSheet(title, text, okLabel = 'Confirmar', danger = false) {
  return new Promise((resolve) => {
    const s = sheet(`<h2>${esc(title)}</h2><p class="small muted">${esc(text)}</p>
      <button class="btn block ${danger ? 'danger' : ''}" data-ok>${esc(okLabel)}</button>
      <button class="btn soft block" data-close>Cancelar</button>`, {
      onOpen: (el, close) => el.querySelector('[data-ok]').addEventListener('click', () => { close(); resolve(true); }),
    });
    s.el.parentElement.addEventListener('click', (e) => { if (e.target === s.el.parentElement || e.target.closest('[data-close]')) resolve(false); });
  });
}

// ---------- formatação ----------
export const kg = (n) => (n == null || n === '' ? '—' : String(Math.round(n * 100) / 100).replace('.', ','));
export const num = (s) => { const v = parseFloat(String(s).replace(',', '.')); return Number.isFinite(v) ? v : null; };
const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
const MES3 = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
export const DIAS = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
export const DIAS_CURTO = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'];
export const fmtDate = (ts) => { const d = new Date(ts); return `${d.getDate()} de ${MESES[d.getMonth()]}`; };
export const fmtShort = (ts) => { const d = new Date(ts); return `${d.getDate()} ${MES3[d.getMonth()]}`; };
export const fmtLong = (ts) => { const d = new Date(ts); return `${DIAS[d.getDay()]}-feira, ${d.getDate()} de ${MESES[d.getMonth()]}`.replace('Sábado-feira', 'Sábado').replace('Domingo-feira', 'Domingo'); };
export const fmtDay = (ts) => { const d = new Date(ts); return `${DIAS[d.getDay()]}, ${d.getDate()} de ${MESES[d.getMonth()]}`; };
export const daysAgo = (ts) => Math.floor((startOfDay(Date.now()) - startOfDay(ts)) / 86400000);
export const startOfDay = (ts) => { const d = new Date(ts); d.setHours(0, 0, 0, 0); return d.getTime(); };
export const startOfWeek = (ts) => { const d = new Date(startOfDay(ts)); const wd = (d.getDay() + 6) % 7; d.setDate(d.getDate() - wd); return d.getTime(); }; // segunda-feira
export const isoDate = (ts) => { const d = new Date(ts); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
export const plural = (n, s, p) => `${n} ${n === 1 ? s : p}`;
export const relDays = (ts) => { const n = daysAgo(ts); return n === 0 ? 'hoje' : n === 1 ? 'ontem' : `há ${n} dias`; };
