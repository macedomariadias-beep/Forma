// FORMA — figura anatômica em vista lateral, articulada por segmentos.
// A pessoa olha para +x (direita). Cada segmento é desenhado em coordenadas
// locais e posicionado por cinemática direta (ângulos absolutos em graus).
// Convenção: ângulo 0 = segmento apontando para baixo (+y); para o tronco,
// 0 = ombro diretamente acima do quadril. Ângulo positivo gira no sentido horário.

import { COLORS } from './anatomy.js';

const L = { torso: 118, thigh: 96, shank: 86, uarm: 62, farm: 56 };
// espessura (profundidade) de cada segmento em vista lateral
const K = { torso: [1.38, 1], pelvis: [1.38, 1], thigh: [1.3, 1], shank: [1.32, 1], uarm: [1.18, 1], farm: [1.15, 1], hand: [1.1, 1], head: [1.05, 1], foot: [1.45, 1.15] };

// [id, grupo, path]
const SEG = {
  torso: {
    stroke: 'M-14,4 C-12,-15 -9.5,-35 -9.5,-48 C-12,-64 -18,-80 -17,-96 C-16,-107 -12,-116 -7,-126 L6,-126 C10,-117 18,-108 20,-95 C21,-83 18,-72 16,-62 C15,-45 17,-25 15,-5',
    outline: 'M-14,4 C-12,-15 -9.5,-35 -9.5,-48 C-12,-64 -18,-80 -17,-96 C-16,-107 -12,-116 -7,-126 L6,-126 C10,-117 18,-108 20,-95 C21,-83 18,-72 16,-62 C15,-45 17,-25 15,-5 C13,5 -6,8 -14,4 Z',
    muscles: [
      ['trapezio_lat', 'trapezio', 'M-6.5,-126 C-12,-117 -16,-107 -17,-97 C-12,-101 -6,-107 -2,-114 C-1,-120 -1.5,-124 -1,-126 Z'],
      ['latissimo', 'costas', 'M-16.6,-94 C-17.5,-80 -13.5,-62 -9.6,-49 C-5,-56 -1,-70 1.5,-84 C-4,-92 -10,-96 -16.6,-94 Z'],
      ['eretores', 'lombar', 'M-9.6,-47 C-9.8,-32 -11.6,-16 -13,-4 L-7.4,-3 C-6.4,-18 -5.6,-33 -5.4,-47 C-7,-50 -8.4,-50 -9.6,-47 Z'],
      ['obliquo', 'obliquos', 'M2,-82 C-1,-68 -4.5,-56 -4.6,-44 C-4.4,-28 -3.6,-14 -3,-2 L8.4,-2 C8.8,-24 8.6,-50 10,-74 C7,-77 4.5,-80 2,-82 Z'],
      ['reto_abdominal', 'abdomen', 'M11,-76 C13.5,-74 15.6,-70 16,-62 C15,-45 16.6,-25 14.8,-6 C13.6,0 11.6,2.6 9.6,3 C9.4,-22 9.6,-50 11,-76 Z'],
      ['peitoral', 'peitoral', 'M5.6,-120 C14,-114 20,-104 20,-94 C19.2,-86 15,-81.5 8.5,-83 C6,-94 5,-108 5.6,-120 Z'],
    ],
    details: ['M11,-56 C12.5,-56 14.5,-56 15.6,-56', 'M10,-36 C12,-36 14.5,-36 16.4,-36', 'M9.6,-18 C11.6,-18 14,-18 16,-18'],
  },
  pelvis: {
    outline: '', stroke: '',
    muscles: [
      ['gluteo_medio', 'gluteo_medio', 'M-12.4,-11 C-7,-19 3,-20.5 8.4,-13.5 C4.6,-8 1,-3 -1.6,2 C-5,-2.6 -8.6,-6.4 -12.4,-11 Z'],
      ['gluteo_minimo', 'gluteo_minimo', 'M-7.6,-12 C-4,-16.6 2,-17 5.4,-13 C2.6,-9 0.4,-5 -1.4,-1.6 C-3.6,-5 -5.8,-8.4 -7.6,-12 Z', { deep: true }],
    ],
    details: [],
  },
  thigh: {
    stroke: 'M-15,-6 C-20,18 -17,60 -10.5,95 C-6,99 5,100 9,96 C12,70 18,40 16.5,10',
    outline: 'M-15,-6 C-20,18 -17,60 -10.5,95 C-6,99 5,100 9,96 C12,70 18,40 16.5,10 C15.5,0 10,-7 1,-8 C-6,-9 -11,-8 -15,-6 Z',
    muscles: [
      ['vasto_lateral', 'quadriceps', 'M-4.6,2 C-6.6,32 -6.4,62 -4.4,90 C1,93 4.5,93 7,91 C9.6,70 12,42 10,10 C7,4 2.5,1 -2,2 Z'],
      ['reto_femoral', 'quadriceps', 'M10.4,6 C16.4,26 16.2,56 9,92 L7.2,91 C10.4,62 12,34 8.8,6 Z'],
      ['biceps_femoral', 'posterior_coxa', 'M-15.4,0 C-19.6,26 -16,62 -9.4,92 L-5.6,92.4 C-7.6,64 -8.8,32 -7.4,3 C-10,1 -12.6,0 -15.4,0 Z'],
    ],
    details: ['M2.6,95 C3.6,91.6 7.4,91.6 8,95 C8.2,99 3.4,99.6 2.6,95 Z'],
  },
  shank: {
    stroke: 'M-10.5,-2 C-18.5,14 -15.5,36 -8.5,58 C-6,70 -5,80 -4,86 L4,86 C4,70 6,40 8.5,10',
    outline: 'M-10.5,-2 C-18.5,14 -15.5,36 -8.5,58 C-6,70 -5,80 -4,86 L4,86 C4,70 6,40 8.5,10 C9.5,2 7,-3 3,-4 C-3,-5 -7,-4 -10.5,-2 Z',
    muscles: [
      ['gastrocnemio', 'panturrilhas', 'M-10.4,0 C-18,15 -15.6,34 -8.4,52 C-5.4,46 -3,32 -2.2,14 C-2.4,8 -3,3 -4,1 C-6,0 -8.4,-0.6 -10.4,0 Z'],
      ['soleo', 'panturrilhas', 'M-8.4,53 C-7,62 -6,70 -5.2,78 L-1.2,78 C-0.8,62 -1,44 -2,24 C-3.4,36 -5.4,46 -8.4,53 Z'],
      ['tibial_anterior', null, 'M2.2,4 C7,28 5.6,54 3.4,78 L0.6,78 C1.4,54 1.6,30 -0.4,4 Z'],
    ],
    details: ['M-4.4,80 C-4.2,83 -4.2,85 -4,86'],
  },
  foot: {
    outline: 'M-7,-5 C-10,1 -9,8 -5.5,9.5 L25,9.5 C29,9.5 29,4.5 25,3 C16,0 9,-3 5,-6 C1,-8 -4,-8 -7,-5 Z',
    muscles: [],
    details: [],
  },
  uarm: {
    outline: 'M-10,-2 C-12,20 -9,45 -6,63 C-3,66 3,66 6,63 C8,45 10,20 9,-4 C5,-9 -6,-8 -10,-2 Z',
    muscles: [
      ['triceps', 'triceps', 'M-4.5,18 C-12,32 -10,50 -6,62.5 L-1.6,63 C-2.2,48 -2.4,32 -4.5,18 Z'],
      ['biceps', 'biceps', 'M2.6,20 C9.6,32 8.6,50 4.6,62 L0.6,62.6 C1.4,48 1,34 2.6,20 Z'],
      ['deltoide', 'ombros', 'M-11.4,-7 C-14.6,7 -10.4,20 -3.6,30 C0.6,23 6.6,12 10.4,-2 C6.4,-11 -5.6,-13 -11.4,-7 Z'],
    ],
    details: [],
  },
  farm: {
    stroke: 'M-6.5,-1 C-8.5,18 -5.5,38 -3.2,56 L3.2,56 C5,38 7.5,18 6.5,-1',
    outline: 'M-6.5,-1 C-8.5,18 -5.5,38 -3.2,56 L3.2,56 C5,38 7.5,18 6.5,-1 C3,-5 -3,-5 -6.5,-1 Z',
    muscles: [
      ['antebraco', 'antebracos', 'M-6.4,1 C-8.2,15 -6.4,28 -4.4,40 L4.4,40 C5.6,28 7.4,15 6.4,1 C3,-3 -3,-3 -6.4,1 Z'],
    ],
    details: [],
  },
  hand: {
    outline: 'M-3.6,-1 C-6,6 -5.5,14 -2.5,19 C0,21 3.5,19 4.5,15 C5.5,9 5,3 3.6,-1 C1.5,-3 -1.5,-3 -3.6,-1 Z',
    muscles: [], details: [],
  },
  head: {
    // base do pescoço em (0,0); rosto voltado para +x
    stroke: 'M-8,2 L-7.5,-12 C-14,-17 -16,-34 -8,-44 C0,-52 15,-50 19,-38 C20.5,-33 20.6,-29 20.4,-26 L23.4,-21 L20.6,-19.6 C21,-15.6 19.6,-12.6 15.6,-12.4 L11,-12 L9,-8.5 L9,2',
    outline: 'M-8,2 L-7.5,-12 C-14,-17 -16,-34 -8,-44 C0,-52 15,-50 19,-38 C20.5,-33 20.6,-29 20.4,-26 L23.4,-21 L20.6,-19.6 C21,-15.6 19.6,-12.6 15.6,-12.4 L11,-12 L9,-8.5 L9,2 Z',
    muscles: [], details: ['M3,-11 C4.5,-6 6,-2 7,2'],
  },
};

const rot = (x, y, a) => {
  const r = (a * Math.PI) / 180;
  return [x * Math.cos(r) - y * Math.sin(r), x * Math.sin(r) + y * Math.cos(r)];
};
const add = (p, v) => [p[0] + v[0], p[1] + v[1]];

// Resolve braço (ombro→mão) por cinemática inversa de 2 segmentos.
export function armIK(S, H, bend = 1) {
  const dx = H[0] - S[0], dy = H[1] - S[1];
  let d = Math.hypot(dx, dy);
  d = Math.min(d, L.uarm + L.farm - 0.01);
  const a = Math.acos((L.uarm ** 2 + d ** 2 - L.farm ** 2) / (2 * L.uarm * d));
  const base = Math.atan2(dy, dx);
  const t = base + bend * a; // direção do braço
  const E = [S[0] + L.uarm * Math.cos(t), S[1] + L.uarm * Math.sin(t)];
  // converte direção em ângulo da convenção (0 = para baixo)
  const toAng = (vx, vy) => (Math.atan2(-vx, vy) * 180) / Math.PI;
  return { uarm: toAng(E[0] - S[0], E[1] - S[1]), farm: toAng(H[0] - E[0], H[1] - E[1]) };
}

// pose: { ankle:[x,y] | hip:[x,y], torso, head, thigh, shank, foot, uarm, farm, hand }
export function solve(p) {
  const v = (len, a) => rot(0, len, a);
  let hip, knee, ankle;
  if (p.ballAt) {
    // raiz na planta do pé (ponta do pé apoiada): calcula o tornozelo a partir do ângulo do pé
    const k = K.foot, b = rot(22 * k[0], 9 * k[1], p.foot ?? 0);
    p = { ...p, ankle: [p.ballAt[0] - b[0], p.ballAt[1] - b[1]] };
  }
  if (p.ankle) {
    ankle = p.ankle;
    knee = add(ankle, v(-L.shank, p.shank));
    hip = add(knee, v(-L.thigh, p.thigh));
  } else {
    hip = p.hip;
    knee = add(hip, v(L.thigh, p.thigh));
    ankle = add(knee, v(L.shank, p.shank));
  }
  const shoulderBase = add(hip, rot(0, -L.torso, p.torso));
  const shoulder = add(hip, rot(1, -112, p.torso));
  const neck = add(hip, rot(0, -126, p.torso));
  let { uarm, farm } = p;
  if (p.handAt) ({ uarm, farm } = armIK(shoulder, p.handAt, p.bend ?? 1));
  const elbow = add(shoulder, v(L.uarm, uarm));
  const wrist = add(elbow, v(L.farm, farm));
  let knee2 = null, ankle2 = null;
  if (p.leg2) {
    knee2 = add(hip, v(L.thigh, p.leg2.thigh));
    ankle2 = add(knee2, v(L.shank, p.leg2.shank));
  }
  return { hip, knee, ankle, knee2, ankle2, shoulder, neck, elbow, wrist, shoulderBase, a: { ...p, uarm, farm } };
}

function seg(name, pos, ang, hl) {
  const s = SEG[name];
  const parts = s.outline ? [`<path d="${s.outline}" fill="${COLORS.skin}"/>`] : [];
  for (const [id, group, d, opt = {}] of s.muscles) {
    const role = (group && hl[group]) || hl[id];
    if (opt.deep) {
      if (!role) continue;
      parts.push(`<path d="${d}" fill="${role === 'primary' ? '#B9C09F' : '#D3D7C2'}" fill-opacity=".9" stroke="#F5F0E7" stroke-width=".7" stroke-dasharray="1.6 1.1"/>`);
      continue;
    }
    const fill = role === 'primary' ? COLORS.primary : role === 'secondary' ? COLORS.secondary : COLORS.muscle;
    parts.push(`<path d="${d}" fill="${fill}" stroke="${role ? 'rgba(255,255,255,.35)' : COLORS.muscleStroke}" stroke-width=".5" stroke-linejoin="round"/>`);
  }
  for (const d of s.details) parts.push(`<path d="${d}" fill="none" stroke="${COLORS.detail}" stroke-width=".5" stroke-linecap="round"/>`);
  // contorno por cima para manter a silhueta nítida
  const st = s.stroke ?? s.outline;
  if (st) parts.push(`<path d="${st}" fill="none" stroke="${COLORS.outline}" stroke-width=".9" stroke-linejoin="round" stroke-linecap="round"/>`);
  return `<g transform="translate(${pos[0].toFixed(2)},${pos[1].toFixed(2)}) rotate(${ang.toFixed(2)}) scale(${(K[name]||[1,1]).join(',')})">${parts.join('')}</g>`;
}

// Catmull-Rom fechado -> curvas Bézier
function smoothClosed(pts) {
  const n = pts.length; let d = `M${pts[0][0].toFixed(2)},${pts[0][1].toFixed(2)}`;
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i - 1 + n) % n], p1 = pts[i], p2 = pts[(i + 1) % n], p3 = pts[(i + 2) % n];
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += ` C${c1[0].toFixed(2)},${c1[1].toFixed(2)} ${c2[0].toFixed(2)},${c2[1].toFixed(2)} ${p2[0].toFixed(2)},${p2[1].toFixed(2)}`;
  }
  return d + ' Z';
}
function smoothOpen(pts) {
  let d = `M${pts[0][0].toFixed(2)},${pts[0][1].toFixed(2)}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)];
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += ` C${c1[0].toFixed(2)},${c1[1].toFixed(2)} ${c2[0].toFixed(2)},${c2[1].toFixed(2)} ${p2[0].toFixed(2)},${p2[1].toFixed(2)}`;
  }
  return d;
}
const loc = (name, joint, ang, [x, y]) => { const k = K[name] || [1, 1]; return add(joint, rot(x * k[0], y * k[1], ang)); };

// Glúteo máximo: une pelve (tronco) e fêmur (coxa), deformando com a flexão do quadril.
function gluteMax(J, hl) {
  const a = J.a, T = (p) => loc('torso', J.hip, a.torso, p), H = (p) => loc('thigh', J.hip, a.thigh, p);
  const mid = (p, q) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
  const flex = Math.max(0, a.torso - a.thigh); // flexão do quadril (graus)
  const bulge = 1 + Math.min(flex, 120) / 600;
  const back = mid(T([-23.5 * bulge, 5]), H([-23 * bulge, -3]));
  const pts = [T([-12.6, -11]), T([-21, -3]), back, H([-20.5, 12]), H([-15, 23]), H([-5.5, 17]), T([-2.6, -2])];
  const role = hl.gluteo_maximo;
  const fill = role === 'primary' ? COLORS.primary : role === 'secondary' ? COLORS.secondary : COLORS.muscle;
  const contour = smoothOpen([T([-11.6, -13]), T([-21, -3]), back, H([-20.5, 12]), H([-17.4, 27])]);
  return `<path d="${smoothClosed(pts)}" fill="${fill}" stroke="${role ? 'rgba(255,255,255,.35)' : COLORS.muscleStroke}" stroke-width=".5"/>` +
    `<path d="${contour}" fill="none" stroke="${COLORS.outline}" stroke-width=".9" stroke-linecap="round"/>`;
}

// Desenha a figura; `behind` e `front` são SVG extra (equipamento) atrás/à frente.
export function figure(p, hl = {}, { behind = '', between = '', front = '' } = {}) {
  const J = solve(p);
  const a = J.a;
  const far = a.leg2
    ? `<g opacity=".72">${seg('foot', J.ankle2, a.leg2.foot ?? 0, hl)}${seg('shank', J.knee2, a.leg2.shank, hl)}${seg('thigh', J.hip, a.leg2.thigh, hl)}</g>`
    : '';
  return [
    behind,
    far,
    seg('foot', J.ankle, a.foot ?? 0, hl),
    seg('shank', J.knee, a.shank, hl),
    seg('head', J.neck, a.head ?? a.torso, hl),
    seg('thigh', J.hip, a.thigh, hl),
    seg('torso', J.hip, a.torso, hl),
    `<circle cx="${J.hip[0]}" cy="${J.hip[1]}" r="0"/>`,
    seg('pelvis', J.hip, a.torso, hl),
    gluteMax(J, hl),
    between,
    seg('uarm', J.shoulder, a.uarm, hl),
    seg('farm', J.elbow, a.farm, hl),
    seg('hand', J.wrist, a.hand ?? a.farm, hl),
    front,
  ].join('');
}

export { L as SEGMENT_LENGTHS, K as SEGMENT_SCALE };
export const localPoint = loc;
