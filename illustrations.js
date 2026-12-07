// FORMA — ilustrações de movimento (vista lateral, posições inicial e final).
// Cada exercício descreve duas poses do boneco anatômico, o equipamento e uma seta.
import { figure, solve, localPoint, SEGMENT_SCALE as K } from './pose.js';
import { COLORS } from './anatomy.js';

const G = 418; // linha do chão
const EQ = { line: '#655747', fill: '#D9CFBF', metal: '#8C8273' };
const f2 = (n) => Math.round(n * 10) / 10;
const rot = (x, y, a) => { const r = (a * Math.PI) / 180; return [x * Math.cos(r) - y * Math.sin(r), x * Math.sin(r) + y * Math.cos(r)]; };
const add = (p, v) => [p[0] + v[0], p[1] + v[1]];
const T = (J, p) => localPoint('torso', J.hip, J.a.torso, p); // ponto no tronco

// ---------- equipamento ----------
const P = {
  floor: (x1, x2, y = G) => ({ svg: `<line x1="${x1}" y1="${y}" x2="${x2}" y2="${y}" stroke="${EQ.line}" stroke-width=".8" stroke-opacity=".45"/>`, pts: [[x1, y], [x2, y]] }),
  bench: (x1, x2, top, legs = true) => ({
    svg: `<rect x="${x1}" y="${top}" width="${x2 - x1}" height="9" rx="3" fill="${EQ.fill}" stroke="${EQ.line}" stroke-width=".9"/>` +
      (legs ? `<path d="M${x1 + 12},${top + 9} L${x1 + 12},${G} M${x2 - 12},${top + 9} L${x2 - 12},${G}" stroke="${EQ.line}" stroke-width="3" stroke-linecap="round"/>` : ''),
    pts: [[x1, top], [x2, G]],
  }),
  pad: (a, b, w = 9) => { // almofada inclinada de a até b
    const dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy), ang = (Math.atan2(dy, dx) * 180) / Math.PI;
    return { svg: `<rect x="0" y="0" width="${f2(len)}" height="${w}" rx="3" fill="${EQ.fill}" stroke="${EQ.line}" stroke-width=".9" transform="translate(${f2(a[0])},${f2(a[1])}) rotate(${f2(ang)})"/>`, pts: [a, b] };
  },
  post: (x, y1, y2 = G) => ({ svg: `<path d="M${f2(x)},${f2(y1)} L${f2(x)},${f2(y2)}" stroke="${EQ.line}" stroke-width="3" stroke-linecap="round"/>`, pts: [[x, y1], [x, y2]] }),
  rod: (a, b, w = 3, op = 1) => ({ svg: `<path d="M${f2(a[0])},${f2(a[1])} L${f2(b[0])},${f2(b[1])}" stroke="${EQ.line}" stroke-width="${w}" stroke-linecap="round" stroke-opacity="${op}"/>`, pts: [a, b] }),
  roller: (c, r = 7) => ({ svg: `<circle cx="${f2(c[0])}" cy="${f2(c[1])}" r="${r}" fill="${EQ.fill}" stroke="${EQ.line}" stroke-width=".9"/>`, pts: [[c[0] - r, c[1] - r], [c[0] + r, c[1] + r]] }),
  block: (x, y, w, h) => ({ svg: `<rect x="${f2(x)}" y="${f2(y)}" width="${w}" height="${h}" rx="2" fill="${EQ.fill}" stroke="${EQ.line}" stroke-width=".9"/>`, pts: [[x, y], [x + w, y + h]] }),
  plate: (c, r = 24) => ({
    svg: `<g><circle cx="${f2(c[0])}" cy="${f2(c[1])}" r="${r}" fill="${EQ.fill}" fill-opacity=".45" stroke="${EQ.line}" stroke-width="1"/>` +
      `<circle cx="${f2(c[0])}" cy="${f2(c[1])}" r="${f2(r * 0.7)}" fill="none" stroke="${EQ.line}" stroke-width=".5" stroke-opacity=".6"/>` +
      `<circle cx="${f2(c[0])}" cy="${f2(c[1])}" r="3" fill="${EQ.metal}" stroke="${EQ.line}" stroke-width=".6"/></g>`,
    pts: [[c[0] - r, c[1] - r], [c[0] + r, c[1] + r]],
  }),
  dumbbell: (c, r = 10) => ({
    svg: `<g><circle cx="${f2(c[0])}" cy="${f2(c[1])}" r="${r}" fill="${EQ.fill}" stroke="${EQ.line}" stroke-width=".9"/>` +
      `<circle cx="${f2(c[0])}" cy="${f2(c[1])}" r="${f2(r * 0.55)}" fill="none" stroke="${EQ.line}" stroke-width=".5" stroke-opacity=".6"/>` +
      `<circle cx="${f2(c[0])}" cy="${f2(c[1])}" r="2.2" fill="${EQ.metal}"/></g>`,
    pts: [[c[0] - r, c[1] - r], [c[0] + r, c[1] + r]],
  }),
  grip: (c) => ({ svg: `<circle cx="${f2(c[0])}" cy="${f2(c[1])}" r="3.4" fill="${EQ.metal}" stroke="${EQ.line}" stroke-width=".7"/>`, pts: [c] }),
  cable: (from, pulley) => ({
    svg: `<line x1="${f2(from[0])}" y1="${f2(from[1])}" x2="${f2(pulley[0])}" y2="${f2(pulley[1])}" stroke="${EQ.line}" stroke-width=".8"/>` +
      `<circle cx="${f2(pulley[0])}" cy="${f2(pulley[1])}" r="6" fill="${EQ.fill}" stroke="${EQ.line}" stroke-width=".9"/>`,
    pts: [from, pulley],
  }),
};

// ---------- setas ----------
const ARROW = COLORS.secondary;
function arrowLine(a, b) {
  return { svg: `<path d="M${f2(a[0])},${f2(a[1])} L${f2(b[0])},${f2(b[1])}" fill="none" stroke="${ARROW}" stroke-width="2.4" stroke-linecap="round" marker-end="url(#fa-head)"/>`, pts: [a, b] };
}
function arrowArc(c, r, a1, a2) { // ângulos em graus (0 = para a direita, sentido horário positivo)
  const p = (a) => [c[0] + r * Math.cos((a * Math.PI) / 180), c[1] + r * Math.sin((a * Math.PI) / 180)];
  const s = p(a1), e = p(a2), large = Math.abs(a2 - a1) > 180 ? 1 : 0, sweep = a2 > a1 ? 1 : 0;
  return { svg: `<path d="M${f2(s[0])},${f2(s[1])} A${r},${r} 0 ${large} ${sweep} ${f2(e[0])},${f2(e[1])}" fill="none" stroke="${ARROW}" stroke-width="2.4" stroke-linecap="round" marker-end="url(#fa-head)"/>`, pts: [s, e, p((a1 + a2) / 2)] };
}
// seta reta em direção (dx,dy) partindo de um ponto deslocado
const arrowDir = (from, dx, dy) => arrowLine(from, [from[0] + dx, from[1] + dy]);

export const ARROW_DEFS =
  `<defs><marker id="fa-head" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="3.6" markerHeight="3.6" orient="auto-start-reverse">` +
  `<path d="M0,0 L10,5 L0,10 Z" fill="${ARROW}"/></marker></defs>`;

// ---------- utilidades de pose ----------
const toAng = (vx, vy) => (Math.atan2(-vx, vy) * 180) / Math.PI;
// Resolve joelho dado quadril e tornozelo (duas circunferências), joelho para cima/frente
function kneeBetween(hip, ankle, up = 1) {
  const dx = ankle[0] - hip[0], dy = ankle[1] - hip[1];
  const d = Math.min(Math.hypot(dx, dy), 96 + 86 - 0.5), a = 96, b = 86;
  const t = (a * a - b * b + d * d) / (2 * d), h = Math.sqrt(Math.max(0, a * a - t * t));
  const dd = Math.hypot(dx, dy);
  const mx = hip[0] + (t * dx) / dd, my = hip[1] + (t * dy) / dd;
  const knee = [mx + (up * h * dy) / dd, my - (up * h * dx) / dd];
  return { thigh: toAng(knee[0] - hip[0], knee[1] - hip[1]), shank: toAng(ankle[0] - knee[0], ankle[1] - knee[1]) };
}
// Costas apoiadas num ponto (banco/chão) e pés fixos: usado em elevação pélvica e ponte
function bridge(torso, ankle, contact, depth = -17) {
  const c = rot(depth * K.torso[0], -94, torso);
  const hip = [contact[0] - c[0], contact[1] - c[1]];
  return { hip, torso, ...kneeBetween(hip, ankle, 1) };
}
const stand = (x, extra = {}) => ({ ankle: [x, G - 11], shank: 0, thigh: 0, torso: 0, foot: 0, uarm: 0, farm: 0, ...extra });

// ---------- especificação de cada exercício ----------
// Cada frame: { pose, props: J => [...], arrow: J => item }
export const SPECS = {
  agachamento: {
    frames: [
      { pose: stand(150, { torso: 5, uarm: 33, farm: 191 }), props: (J) => [P.floor(80, 230), P.plate([J.wrist[0] - 2, J.wrist[1] + 3], 22)], behindArm: true, arrow: (J) => arrowDir([J.hip[0] - 50, J.hip[1] - 22], 0, 48) },
      { pose: { ankle: [150, G - 11], shank: 32, thigh: -80, torso: 42, head: 18, foot: 0, uarm: 70, farm: 228 }, props: (J) => [P.floor(80, 230), P.plate([J.wrist[0] - 2, J.wrist[1] + 3], 22)], behindArm: true, arrow: (J) => arrowDir([J.hip[0] - 50, J.hip[1] + 24], 0, -48) },
    ],
  },
  elevacao_pelvica: {
    frames: ['ini', 'fim'].map((k) => ({
      pose: { ...bridge(k === 'ini' ? -58 : -86, [300, G - 11], [146, 346]), head: k === 'ini' ? -30 : -58, foot: 0 },
      hand: (J) => [T(J, [27, -4])[0] - 2, T(J, [27, -4])[1] + 4],
      props: (J) => [P.bench(72, 146, 344), P.floor(60, 330), P.plate(T(J, [27, -4]), 28)],
      arrow: (J) => (k === 'ini' ? arrowDir([J.hip[0] + 6, J.hip[1] + 56], 0, -34) : arrowDir([J.hip[0] + 6, J.hip[1] + 26], 0, 32)),
    })),
  },
  ponte_gluteo: {
    frames: ['ini', 'fim'].map((k) => ({
      pose: { ...bridge(k === 'ini' ? -93 : -116, [262, G - 11], [118, G - 2]), head: k === 'ini' ? -94 : -100, foot: 0 },
      hand: (J) => [J.shoulder[0] + 104, G - 5],
      props: () => [P.floor(40, 300)],
      arrow: (J) => (k === 'ini' ? arrowDir([J.hip[0], J.hip[1] - 34], 0, -30) : arrowDir([J.hip[0], J.hip[1] - 52], 0, 30)),
    })),
  },
  stiff: {
    frames: [
      { pose: stand(160, { uarm: 0, farm: 0 }), props: (J) => [P.floor(70, 250), P.plate(J.wrist, 24)], arrow: (J) => arrowArc(J.hip, 60, -100, -40) },
      { pose: { ankle: [160, G - 11], shank: 6, thigh: -12, torso: 78, head: 62, foot: 0, uarm: 0, farm: 0 }, props: (J) => [P.floor(70, 250), P.plate(J.wrist, 24)], arrow: (J) => arrowArc(J.hip, 70, -10, -70) },
    ],
  },
  levantamento_terra: {
    frames: [
      { pose: { ankle: [160, G - 11], shank: 32, thigh: -80, torso: 48, head: 22, foot: 0, uarm: 0, farm: 0 }, props: (J) => [P.floor(60, 260), P.plate([J.wrist[0], G - 40], 40)], arrow: (J) => arrowDir([J.hip[0] - 40, J.hip[1] + 10], 0, -46) },
      { pose: stand(160, { torso: -3, uarm: 2, farm: 2 }), props: (J) => [P.floor(60, 260), P.plate([J.wrist[0], J.wrist[1] + 8], 40)], arrow: (J) => arrowDir([J.hip[0] - 44, J.hip[1] - 26], 0, 46) },
    ],
  },
  afundo: {
    frames: [
      { pose: { ankle: [196, G - 11], shank: 4, thigh: -24, torso: 2, foot: 0, uarm: 0, farm: 0, leg2: { thigh: 26, shank: 30, foot: 52 } }, props: (J) => [P.floor(60, 260), P.dumbbell(J.wrist)], arrow: (J) => arrowDir([J.hip[0] - 46, J.hip[1] - 14], 0, 44) },
      { pose: { ankle: [196, G - 11], shank: 14, thigh: -84, torso: 4, foot: 0, uarm: 0, farm: 0, leg2: { thigh: 4, shank: 96, foot: 60 } }, props: (J) => [P.floor(60, 260), P.dumbbell(J.wrist)], arrow: (J) => arrowDir([J.hip[0] - 46, J.hip[1] + 30], 0, -44) },
    ],
  },
  agachamento_bulgaro: {
    frames: [
      { pose: { ankle: [206, G - 11], shank: 6, thigh: -22, torso: 8, foot: 0, uarm: 0, farm: 0, leg2: { thigh: 30, shank: 88, foot: 160 } }, props: (J) => [P.floor(40, 270), P.bench(40, 104, 322), P.dumbbell(J.wrist)], arrow: (J) => arrowDir([J.hip[0] + 30, J.hip[1] - 14], 0, 44) },
      { pose: { ankle: [206, G - 11], shank: 18, thigh: -82, torso: 14, foot: 0, uarm: 0, farm: 0, leg2: { thigh: -4, shank: 100, foot: 175 } }, props: (J) => [P.floor(40, 270), P.bench(40, 104, 322), P.dumbbell(J.wrist)], arrow: (J) => arrowDir([J.hip[0] + 34, J.hip[1] + 30], 0, -44) },
    ],
  },
  coice_polia: {
    frames: ['ini', 'fim'].map((k) => ({
      pose: { hip: [170, 228], torso: 34, head: 24, thigh: k === 'ini' ? -14 : 42, shank: k === 'ini' ? 8 : 56, foot: k === 'ini' ? 0 : 50, leg2: { thigh: 2, shank: 0, foot: 0 }, uarm: -66, farm: -78 },
      props: (J) => [P.floor(40, 300), P.post(282, 90), P.rod([J.wrist[0], J.wrist[1]], [282, J.wrist[1]], 3), P.cable([J.ankle[0], J.ankle[1] + 4], [276, G - 22])],
      arrow: (J) => (k === 'ini' ? arrowArc(J.hip, 120, 112, 145) : arrowArc(J.hip, 120, 150, 115)),
    })),
  },
  leg_press: {
    frames: ['ini', 'fim'].map((k) => {
      const hip = [120, 330];
      const ext = k === 'ini' ? 150 : 92; // distância do quadril ao tornozelo ao longo do trilho
      const dir = [Math.cos((-40 * Math.PI) / 180), Math.sin((-40 * Math.PI) / 180)];
      const ankle = [hip[0] + 18 + dir[0] * ext, hip[1] - 22 + dir[1] * ext];
      return {
        pose: { hip, torso: -62, head: -40, ...kneeBetween(hip, ankle, 1), foot: -128, uarm: -30, farm: -70 },
        props: (J) => [P.floor(30, 330), P.pad([hip[0] - 30, hip[1] + 18], [hip[0] + 24, hip[1] + 14]), P.pad(T(J, [-26, -6]), T(J, [-26, -130])), P.post(hip[0] - 4, hip[1] + 26),
          P.pad([J.ankle[0] + 8 + 26 * dir[1], J.ankle[1] - 16 - 26 * dir[0] + 6], [J.ankle[0] + 8 - 34 * dir[1], J.ankle[1] - 16 + 34 * dir[0] + 6], 7),
          P.rod([J.ankle[0] + 30 * dir[1] + 20, J.ankle[1] - 30 * dir[0] + 10], [J.ankle[0] + 30 * dir[1] + 20 + dir[0] * 60, J.ankle[1] - 30 * dir[0] + 10 + dir[1] * 60], 3, 0.5)],
        arrow: (J) => (k === 'ini' ? arrowDir([J.knee[0] + 14, J.knee[1] - 36], -dir[0] * 34, -dir[1] * 34) : arrowDir([J.knee[0] + 20, J.knee[1] - 30], dir[0] * 34, dir[1] * 34)),
      };
    }),
  },
  cadeira_extensora: {
    frames: ['ini', 'fim'].map((k) => ({
      pose: { hip: [140, 300], torso: -10, head: -4, thigh: -90, shank: k === 'ini' ? 12 : -80, foot: k === 'ini' ? 0 : -80, uarm: 16, farm: -30 },
      props: (J) => [P.floor(60, 320), P.pad([108, 312], [236, 312]), P.post(150, 321), P.pad(T(J, [-28, -10]), T(J, [-28, -120])), P.roller(localPoint('shank', J.knee, J.a.shank, [10, 70]), 8)],
      arrow: (J) => (k === 'ini' ? arrowArc(J.knee, 58, 100, 30) : arrowArc(J.knee, 58, 20, 90)),
    })),
  },
  agachamento_sumo: {
    frames: [
      { pose: stand(150, { torso: 6, uarm: -2, farm: -2 }), props: (J) => [P.floor(70, 240), P.dumbbell([J.wrist[0], J.wrist[1] + 10], 12)], arrow: (J) => arrowDir([J.hip[0] - 48, J.hip[1] - 20], 0, 46) },
      { pose: { ankle: [150, G - 11], shank: 22, thigh: -70, torso: 22, head: 6, foot: 0, uarm: -6, farm: -6 }, props: (J) => [P.floor(70, 240), P.dumbbell([J.wrist[0], J.wrist[1] + 10], 12)], arrow: (J) => arrowDir([J.hip[0] - 48, J.hip[1] + 24], 0, -46) },
    ],
  },
  mesa_flexora: {
    frames: ['ini', 'fim'].map((k) => ({
      pose: { hip: [160, 300], torso: 92, head: 80, thigh: 88, shank: k === 'ini' ? 90 : 168, foot: k === 'ini' ? 90 : 170, uarm: -40, farm: -10 },
      props: (J) => [P.floor(30, 330), P.pad([40, 312], [300, 312]), P.post(70, 321), P.post(280, 321), P.roller(localPoint('shank', J.knee, J.a.shank, [-11, 74]), 8)],
      arrow: (J) => (k === 'ini' ? arrowArc(J.knee, 62, 200, 260) : arrowArc(J.knee, 62, 270, 205)),
    })),
  },
  cadeira_flexora: {
    frames: ['ini', 'fim'].map((k) => ({
      pose: { hip: [140, 300], torso: -12, head: -4, thigh: -90, shank: k === 'ini' ? -78 : 14, foot: k === 'ini' ? -78 : 0, uarm: 18, farm: -30 },
      props: (J) => [P.floor(60, 320), P.pad([108, 312], [236, 312]), P.post(150, 321), P.pad(T(J, [-28, -10]), T(J, [-28, -120])), P.roller(localPoint('shank', J.knee, J.a.shank, [-12, 70]), 8), P.roller(localPoint('thigh', J.hip, J.a.thigh, [21, 80]), 7)],
      arrow: (J) => (k === 'ini' ? arrowArc(J.knee, 60, 20, 90) : arrowArc(J.knee, 60, 100, 30)),
    })),
  },
  panturrilha_em_pe: {
    frames: ['ini', 'fim'].map((k) => ({
      pose: { ballAt: [176, G - 22], foot: k === 'ini' ? -18 : 28, shank: 0, thigh: 0, torso: 0, uarm: 0, farm: 0 },
      props: (J) => [P.floor(60, 260), P.block(150, G - 22, 60, 22), P.dumbbell(J.wrist)],
      arrow: (J) => (k === 'ini' ? arrowDir([J.hip[0] - 46, J.hip[1] + 20], 0, -34) : arrowDir([J.hip[0] - 46, J.hip[1] - 14], 0, 34)),
    })),
  },
  panturrilha_sentado: {
    frames: ['ini', 'fim'].map((k) => ({
      pose: { ballAt: [214, G - 22], foot: k === 'ini' ? -16 : 26, shank: -4, thigh: -92, torso: 4, head: 4, uarm: -20, farm: -70 },
      props: (J) => [P.floor(60, 300), P.block(190, G - 22, 50, 22), P.pad([J.hip[0] - 30, J.hip[1] + 16], [J.hip[0] + 30, J.hip[1] + 16]), P.post(J.hip[0], J.hip[1] + 25), P.pad([J.knee[0] - 28, J.knee[1] - 22], [J.knee[0] + 14, J.knee[1] - 22], 8)],
      arrow: (J) => (k === 'ini' ? arrowDir([J.knee[0] + 30, J.knee[1] + 10], 0, -30) : arrowDir([J.knee[0] + 30, J.knee[1] - 20], 0, 30)),
    })),
  },
  puxada_frontal: {
    frames: ['ini', 'fim'].map((k) => ({
      pose: k === 'ini' ? { hip: [170, 290], torso: -10, thigh: -88, shank: 2, head: -6, uarm: -166, farm: -174 } : { hip: [170, 290], torso: -14, thigh: -88, shank: 2, head: -10, uarm: 16, farm: -142 },
      props: (J) => [P.floor(80, 320), P.pad([J.hip[0] - 36, J.hip[1] + 22], [J.hip[0] + 26, J.hip[1] + 22]), P.post(J.hip[0] - 6, J.hip[1] + 31), P.pad([J.knee[0] - 22, J.knee[1] - 28], [J.knee[0] + 8, J.knee[1] - 28], 10),
        P.rod([J.knee[0] + 8, J.knee[1] - 23], [J.knee[0] + 40, J.knee[1] - 23]), P.post(J.knee[0] + 40, 40, G), P.rod([J.knee[0] + 40, 40], [J.wrist[0], 40], 3, 0.55), P.cable([J.wrist[0], J.wrist[1] + 4], [J.wrist[0], 46]), P.grip([J.wrist[0] + 1, J.wrist[1] + 4])],
      arrow: (J) => (k === 'ini' ? arrowArc(J.shoulder, 76, 215, 160) : arrowArc(J.shoulder, 76, 150, 215)),
    })),
  },
  remada_curvada: {
    frames: ['ini', 'fim'].map((k) => ({
      pose: { ankle: [176, G - 11], shank: 16, thigh: -22, torso: 62, head: 40, foot: 0, ...(k === 'ini' ? { uarm: -2, farm: -2 } : { uarm: 52, farm: -40 }) },
      props: (J) => [P.floor(60, 270), P.plate(J.wrist, 24)],
      arrow: (J) => (k === 'ini' ? arrowDir([J.wrist[0] + 38, J.wrist[1]], 0, -40) : arrowDir([J.wrist[0] + 38, J.wrist[1] - 34], 0, 40)),
    })),
  },
  remada_baixa: {
    frames: ['ini', 'fim'].map((k) => {
      const hip = [110, 352];
      const torso = k === 'ini' ? 22 : -4;
      return {
        pose: { hip, torso, head: torso * 0.6, ...kneeBetween(hip, [hip[0] + 168, hip[1] + 36], 1), foot: -70, ...(k === 'ini' ? { uarm: -88, farm: -90 } : { uarm: 42, farm: -88 }) },
        props: (J) => [P.floor(30, 330), P.pad([hip[0] - 40, hip[1] + 20], [hip[0] + 40, hip[1] + 20]), P.post(hip[0], hip[1] + 29), P.block(J.ankle[0] + 10, J.ankle[1] - 40, 10, 66), P.post(312, 200), P.cable([J.wrist[0] + 3, J.wrist[1] + 3], [306, J.wrist[1] + 3]), P.grip([J.wrist[0] + 3, J.wrist[1] + 3])],
        arrow: (J) => (k === 'ini' ? arrowDir([J.wrist[0] - 4, J.wrist[1] - 26], -46, 0) : arrowDir([J.wrist[0] - 10, J.wrist[1] - 26], 46, 0)),
      };
    }),
  },
  remada_unilateral: {
    frames: ['ini', 'fim'].map((k) => ({
      pose: { ankle: [116, G - 11], shank: 8, thigh: -18, torso: 82, head: 72, foot: 0, ...(k === 'ini' ? { uarm: -4, farm: -4 } : { uarm: 70, farm: -20 }) },
      props: (J) => [P.floor(40, 330), P.bench(170, 320, 336), P.dumbbell(J.wrist)],
      arrow: (J) => (k === 'ini' ? arrowDir([J.wrist[0] - 32, J.wrist[1] - 4], 0, -40) : arrowDir([J.wrist[0] - 32, J.wrist[1] - 30], 0, 40)),
    })),
  },
  barra_fixa: {
    frames: ['ini', 'fim'].map((k) => ({
      pose: { hip: [150, k === 'ini' ? 268 : 212], torso: -4, head: k === 'ini' ? -4 : -14, thigh: -24, shank: 58, foot: 40, ...(k === 'ini' ? { uarm: -176, farm: -178 } : { uarm: 22, farm: -168 }) },
      props: (J) => [P.rod([J.wrist[0] - 60, J.wrist[1] - 1], [J.wrist[0] + 60, J.wrist[1] - 1], 1, 0.3), P.grip([J.wrist[0], J.wrist[1] - 1]), P.post(J.wrist[0] + 60, J.wrist[1] - 1, J.wrist[1] + 40)],
      arrow: (J) => (k === 'ini' ? arrowDir([J.hip[0] - 46, J.hip[1] - 10], 0, -46) : arrowDir([J.hip[0] - 46, J.hip[1] - 52], 0, 46)),
    })),
  },
  pulldown_bracos_estendidos: {
    frames: ['ini', 'fim'].map((k) => ({
      pose: { ankle: [150, G - 11], shank: 10, thigh: -16, torso: 26, head: 20, foot: 0, ...(k === 'ini' ? { uarm: -146, farm: -150 } : { uarm: -12, farm: -14 }) },
      props: (J) => [P.floor(60, 300), P.post(290, 20), P.cable([J.wrist[0] + 2, J.wrist[1] + 2], [284, 30]), P.grip([J.wrist[0] + 2, J.wrist[1] + 2])],
      arrow: (J) => (k === 'ini' ? arrowArc(J.shoulder, 140, -40, 20) : arrowArc(J.shoulder, 140, 50, -14)),
    })),
  },
  supino_reto: {
    frames: ['ini', 'fim'].map((k) => ({
      pose: { hip: [180, 314], torso: -90, head: -90, thigh: -66, shank: -8, foot: 0, ...(k === 'ini' ? { uarm: 180, farm: 180 } : { uarm: 74, farm: 188 }) },
      props: (J) => [P.floor(40, 320), P.bench(60, 196, 322), P.plate([J.wrist[0], J.wrist[1] - 2], 24)],
      arrow: (J) => (k === 'ini' ? arrowDir([J.shoulder[0] + 40, J.wrist[1] + 6], 0, 44) : arrowDir([J.shoulder[0] + 40, J.wrist[1] + 10], 0, -44)),
    })),
  },
  supino_inclinado: {
    frames: ['ini', 'fim'].map((k) => ({
      pose: { hip: [190, 320], torso: -58, head: -48, thigh: -78, shank: -6, foot: 0, ...(k === 'ini' ? { uarm: 196, farm: 198 } : { uarm: 76, farm: 172 }) },
      props: (J) => [P.floor(40, 330), P.pad([J.hip[0] - 30, J.hip[1] + 18], [J.hip[0] + 22, J.hip[1] + 14]), P.pad(T(J, [-26, -6]), T(J, [-26, -134])), P.post(J.hip[0] - 4, J.hip[1] + 26), P.dumbbell(J.wrist)],
      arrow: (J) => (k === 'ini' ? arrowDir([J.wrist[0] + 30, J.wrist[1] + 6], 0, 44) : arrowDir([J.wrist[0] + 30, J.wrist[1] + 10], 0, -44)),
    })),
  },
  flexao: {
    frames: ['ini', 'fim'].map((k) => {
      const ang = k === 'ini' ? 74 : 84;
      const base = { ballAt: [70, G], foot: 92, shank: ang, thigh: ang, torso: ang, head: ang - 6 };
      const J0 = solve(base);
      return {
        pose: { ...base, handAt: [J0.shoulder[0] + 2, G - 4], bend: -1 },
        props: () => [P.floor(40, 320)],
        arrow: (J) => (k === 'ini' ? arrowDir([J.shoulder[0] + 36, J.shoulder[1] - 28], 0, 36) : arrowDir([J.shoulder[0] + 36, J.shoulder[1] - 10], 0, -36)),
      };
    }),
  },
  desenvolvimento_halteres: {
    frames: ['ini', 'fim'].map((k) => ({
      pose: { hip: [150, 300], torso: -4, head: 0, thigh: -88, shank: 0, foot: 0, ...(k === 'ini' ? { uarm: -16, farm: -178 } : { uarm: -176, farm: -180 }) },
      props: (J) => [P.floor(60, 300), P.pad([J.hip[0] - 34, J.hip[1] + 20], [J.hip[0] + 26, J.hip[1] + 20]), P.post(J.hip[0] - 6, J.hip[1] + 29), P.pad(T(J, [-27, -8]), T(J, [-27, -124])), P.dumbbell(J.wrist)],
      arrow: (J) => (k === 'ini' ? arrowDir([J.wrist[0] + 30, J.wrist[1]], 0, -44) : arrowDir([J.wrist[0] + 30, J.wrist[1] + 10], 0, 44)),
    })),
  },
  elevacao_frontal: {
    frames: ['ini', 'fim'].map((k) => ({
      pose: stand(150, k === 'ini' ? { uarm: -4, farm: -4 } : { uarm: -88, farm: -90 }),
      props: (J) => [P.floor(60, 300), P.dumbbell(J.wrist)],
      arrow: (J) => (k === 'ini' ? arrowArc(J.shoulder, 96, 80, 20) : arrowArc(J.shoulder, 96, 14, 74)),
    })),
  },
  rosca_direta: {
    frames: ['ini', 'fim'].map((k) => ({
      pose: stand(150, k === 'ini' ? { uarm: 2, farm: -2 } : { uarm: 4, farm: -150 }),
      props: (J) => [P.floor(60, 260), P.plate(J.wrist, 24)],
      arrow: (J) => (k === 'ini' ? arrowArc(J.elbow, 76, 80, 10) : arrowArc(J.elbow, 76, 0, 70)),
    })),
  },
  rosca_halteres: {
    frames: ['ini', 'fim'].map((k) => ({
      pose: stand(150, k === 'ini' ? { uarm: 2, farm: -2 } : { uarm: 4, farm: -150 }),
      props: (J) => [P.floor(60, 260), P.dumbbell(J.wrist)],
      arrow: (J) => (k === 'ini' ? arrowArc(J.elbow, 66, 80, 10) : arrowArc(J.elbow, 66, 0, 70)),
    })),
  },
  triceps_polia: {
    frames: ['ini', 'fim'].map((k) => ({
      pose: stand(150, { torso: 10, head: 6, uarm: 4, farm: k === 'ini' ? -104 : -4 }),
      props: (J) => [P.floor(60, 300), P.post(270, 40), P.cable([J.wrist[0] + 3, J.wrist[1] + 3], [264, 50]), P.grip([J.wrist[0] + 3, J.wrist[1] + 3])],
      arrow: (J) => (k === 'ini' ? arrowArc(J.elbow, 64, -10, 60) : arrowArc(J.elbow, 64, 70, 0)),
    })),
  },
  triceps_frances: {
    frames: ['ini', 'fim'].map((k) => ({
      pose: { hip: [150, 300], torso: -2, head: 0, thigh: -88, shank: 0, foot: 0, uarm: -172, farm: k === 'ini' ? 18 : -178 },
      props: (J) => [P.floor(60, 300), P.pad([J.hip[0] - 34, J.hip[1] + 20], [J.hip[0] + 26, J.hip[1] + 20]), P.post(J.hip[0] - 6, J.hip[1] + 29), P.dumbbell(J.wrist)],
      arrow: (J) => (k === 'ini' ? arrowArc(J.elbow, 58, 120, 250) : arrowArc(J.elbow, 58, 260, 130)),
    })),
  },
  mergulho_banco: {
    frames: ['ini', 'fim'].map((k) => {
      const hip = k === 'ini' ? [120, 300] : [124, 344];
      const ankle = [hip[0] + 170, G - 6];
      const kb = kneeBetween(hip, ankle, 1);
      return {
        pose: { hip, torso: 4, head: 4, ...kb, foot: -86, handAt: [hip[0] - 20, 300], bend: 1 },
        props: () => [P.floor(30, 330), P.bench(30, 104, 302)],
        arrow: (J) => (k === 'ini' ? arrowDir([J.hip[0] + 40, J.hip[1] - 40], 0, 40) : arrowDir([J.hip[0] + 40, J.hip[1] - 30], 0, -40)),
      };
    }),
  },
  rosca_punho: {
    frames: ['ini', 'fim'].map((k) => ({
      pose: { hip: [140, 300], torso: 34, head: 30, thigh: -90, shank: 0, foot: 0, uarm: 4, farm: -88, hand: k === 'ini' ? -20 : -150 },
      props: (J) => [P.floor(60, 300), P.pad([J.hip[0] - 34, J.hip[1] + 20], [J.hip[0] + 24, J.hip[1] + 20]), P.post(J.hip[0] - 6, J.hip[1] + 29), P.dumbbell(localPoint('hand', J.wrist, J.a.hand, [0, 14]), 9)],
      arrow: (J) => (k === 'ini' ? arrowArc(J.wrist, 34, 110, 10) : arrowArc(J.wrist, 34, -40, 80)),
    })),
  },
  abdominal_supra: {
    frames: ['ini', 'fim'].map((k) => {
      const hip = [170, G - 20];
      return {
        pose: { hip, torso: k === 'ini' ? -88 : -60, head: k === 'ini' ? -90 : -48, ...kneeBetween(hip, [hip[0] + 126, G - 11], 1), foot: 0 },
        hand: (J) => T(J, [26, -100]),
        props: () => [P.floor(40, 330)],
        arrow: (J) => (k === 'ini' ? arrowArc(J.hip, 120, 200, 236) : arrowArc(J.hip, 120, 240, 204)),
      };
    }),
  },
  elevacao_pernas: {
    frames: ['ini', 'fim'].map((k) => {
      const a = k === 'ini' ? -98 : -172;
      return {
        pose: { hip: [150, G - 20], torso: -90, head: -90, thigh: a, shank: a, foot: a + 90, uarm: -90, farm: -90 },
        props: () => [P.floor(20, 330)],
        arrow: (J) => (k === 'ini' ? arrowArc(J.hip, 140, -20, -70) : arrowArc(J.hip, 140, -80, -24)),
      };
    }),
  },
  prancha: {
    frames: [{
      pose: (() => { const b = { ballAt: [60, G], foot: 92, shank: 78, thigh: 78, torso: 78, head: 72 }; const J0 = solve(b); return { ...b, uarm: 0, farm: -90, ballAt: [60, G + (G - 6 - (J0.shoulder[1] + 62))] }; })(),
      props: () => [P.floor(30, 330)],
      arrow: null,
      label: 'Posição',
    }],
  },
  extensao_lombar: {
    frames: ['ini', 'fim'].map((k) => ({
      pose: { hip: [170, 260], torso: k === 'ini' ? 140 : 46, head: k === 'ini' ? 130 : 40, thigh: 45, shank: 45, foot: 135 },
      hand: (J) => T(J, [26, -96]),
      props: (J) => [P.floor(20, 330), P.pad(localPoint('thigh', J.hip, 45, [30, -14]), localPoint('thigh', J.hip, 45, [30, 36]), 12), P.roller(localPoint('shank', J.knee, 45, [-14, 74]), 7), P.rod(localPoint('thigh', J.hip, 45, [34, 20]), [J.hip[0] - 60, G], 3), P.rod([J.ankle[0] - 30, J.ankle[1]], [J.ankle[0] - 30, G], 3)],
      arrow: (J) => (k === 'ini' ? arrowArc(J.hip, 136, 36, -30) : arrowArc(J.hip, 136, -30, 36)),
    })),
  },
};

// Desenha os quadros de um exercício (todos com a mesma escala/caixa)
export function renderFrames(id, highlight, width = 150) {
  const spec = SPECS[id];
  if (!spec) return null;
  const built = spec.frames.map((fr) => {
    let pose = fr.pose;
    const J0 = solve(pose);
    if (fr.hand) pose = { ...pose, handAt: fr.hand(J0), bend: 1 };
    const J = solve(pose);
    const items = fr.props ? fr.props(J) : [];
    const arrow = fr.arrow ? fr.arrow(J) : null;
    const eq = items.map((i) => i.svg).join('');
    const svg = fr.behindArm
      ? figure(pose, highlight, { behind: items[0] ? items[0].svg : '', between: items.slice(1).map((i) => i.svg).join(''), front: arrow ? arrow.svg : '' })
      : figure(pose, highlight, { behind: eq, front: arrow ? arrow.svg : '' });
    const head = localPoint('head', J.neck, J.a.head ?? J.a.torso, [4, -54]);
    const pts = [J.hip, J.knee, J.ankle, J.shoulder, J.elbow, J.wrist, head, J.neck, ...(J.knee2 ? [J.knee2, J.ankle2] : [])];
    for (const i of items) pts.push(...i.pts);
    if (arrow) pts.push(...arrow.pts);
    return { svg, pts, label: fr.label };
  });
  const xs = built.flatMap((b) => b.pts.map((p) => p[0])), ys = built.flatMap((b) => b.pts.map((p) => p[1]));
  const pad = 26;
  const x0 = Math.min(...xs) - pad, y0 = Math.min(...ys) - pad, w = Math.max(...xs) - x0 + pad, h = Math.max(...ys) - y0 + pad;
  return built.map((b, i) => ({
    label: b.label || (i === 0 ? 'Início' : 'Final'),
    ratio: h / w,
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${f2(x0)} ${f2(y0)} ${f2(w)} ${f2(h)}" width="100%" role="img" aria-label="${b.label || (i === 0 ? 'Posição inicial' : 'Posição final')}">${ARROW_DEFS}${b.svg}</svg>`,
  }));
}
