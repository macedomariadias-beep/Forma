// FORMA — gráfico de linha em SVG (sem bibliotecas externas)
import { fmtShort, kg, esc } from './ui.js';

function niceStep(range) {
  const raw = range / 4;
  const p = Math.pow(10, Math.floor(Math.log10(raw || 1)));
  for (const m of [1, 2, 2.5, 5, 10]) if (m * p >= raw) return m * p;
  return 10 * p;
}

// pts: [{ ts, v }] em ordem. Retorna SVG responsivo.
export function lineChart(pts, { unit = 'kg', label = '' } = {}) {
  const W = 320, H = 190, L = 34, R = 10, Tp = 10, B = 160;
  if (!pts.length) return '';
  const vs = pts.map((p) => p.v);
  let lo = Math.min(...vs), hi = Math.max(...vs);
  if (hi - lo < 1) { lo -= 2; hi += 2; }
  const step = niceStep(hi - lo);
  lo = Math.floor(lo / step) * step; hi = Math.ceil(hi / step) * step;
  const t0 = pts[0].ts, t1 = pts[pts.length - 1].ts;
  // distribui por data; se todas no mesmo dia, espaça igualmente
  const X = (p, i) => (t1 > t0 ? L + ((p.ts - t0) / (t1 - t0)) * (W - L - R - 6) + 3 : pts.length === 1 ? (L + W - R) / 2 : L + 3 + (i * (W - L - R - 6)) / (pts.length - 1));
  const Y = (v) => B - ((v - lo) / (hi - lo)) * (B - Tp);
  const xy = pts.map((p, i) => [X(p, i), Y(p.v)]);
  const line = xy.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
  let grid = '';
  for (let v = lo; v <= hi + 1e-9; v += step) {
    const y = Y(v).toFixed(1);
    grid += `<line x1="${L}" x2="${W - R}" y1="${y}" y2="${y}" stroke="#E7DDCE"/><text x="${L - 6}" y="${(+y + 3.5).toFixed(1)}" text-anchor="end" font-size="10.5" fill="#655747">${kg(v)}</text>`;
  }
  const area = pts.length > 1 ? `<path d="${line} L${xy[xy.length - 1][0].toFixed(1)},${B} L${xy[0][0].toFixed(1)},${B} Z" fill="#7D8569" fill-opacity=".14"/>` : '';
  const dots = xy.map(([x, y]) => `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="3.6" fill="#FBF8F2" stroke="#3F4936" stroke-width="1.8"/>`).join('');
  const labels = pts.length > 1
    ? `<text x="${L}" y="${H - 6}" font-size="10.5" fill="#655747">${fmtShort(t0)}</text><text x="${W - R}" y="${H - 6}" text-anchor="end" font-size="10.5" fill="#655747">${fmtShort(t1)}</text>`
    : `<text x="${(L + W - R) / 2}" y="${H - 6}" text-anchor="middle" font-size="10.5" fill="#655747">${fmtShort(t0)}</text>`;
  const desc = `${label}: de ${kg(pts[0].v)} ${unit} em ${fmtShort(t0)} para ${kg(pts[pts.length - 1].v)} ${unit} em ${fmtShort(t1)}`;
  return `<svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="${esc(desc)}" style="font-family:var(--sans)">${grid}${area}<path d="${line}" fill="none" stroke="#3F4936" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"/>${dots}${labels}</svg>`;
}
