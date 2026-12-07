// FORMA — figuras anatômicas em SVG (vista frontal e posterior)
// Cada músculo é uma peça independente. Desenha-se a metade esquerda (x <= 100)
// e espelha-se para obter a figura completa. viewBox 0 0 200 440.

export const COLORS = {
  skin: '#DCD0BC',
  muscle: '#ECE4D6',
  muscleStroke: '#C4B6A0',
  outline: '#655747',
  detail: '#B9AB95',
  primary: '#3F4936',
  secondary: '#97A07F',
};

// Contorno (metade). Pontos centrais em x=101 para sobrepor as metades sem fenda.
const BODY_FILL =
  'M101,10 C88,10 81,20 81,34 C81,46 85,56 89,62 L89,72 C84,78 72,80 62,84 ' +
  'C52,88 47,98 47,111 C45,126 44,146 43,165 C42,181 40,201 38,221 C37,235 36,245 36,252 ' +
  'C34,262 36,272 42,274 C47,275 49,266 49,256 C50,245 53,230 55,215 C57,200 59,186 59,176 ' +
  'C60,160 63,140 65,126 C66,146 68,166 72,186 C70,200 66,210 64,221 C62,241 62,266 66,291 ' +
  'C70,306 74,318 76,329 C76,346 74,361 77,381 C79,396 80,405 80,412 C78,420 76,428 82,430 ' +
  'L96,430 C97,422 94,412 93,405 C94,385 95,360 93,340 C92,330 92,325 93,318 ' +
  'C95,295 97,265 98,245 L101,238 Z';

const BODY_OUTLINE = BODY_FILL.replace(/^M101,10 /, 'M100,10 ').replace(/ L101,238 Z$/, ' L100,238');

// Grupos que o app usa nas fichas de exercício
export const GROUPS = {
  gluteo_maximo: 'Glúteo máximo',
  gluteo_medio: 'Glúteo médio',
  gluteo_minimo: 'Glúteo mínimo',
  quadriceps: 'Quadríceps',
  posterior_coxa: 'Posterior de coxa',
  adutores: 'Adutores',
  panturrilhas: 'Panturrilhas',
  costas: 'Costas',
  trapezio: 'Trapézio',
  peitoral: 'Peitoral',
  ombros: 'Ombros',
  biceps: 'Bíceps',
  triceps: 'Tríceps',
  antebracos: 'Antebraços',
  abdomen: 'Abdômen',
  obliquos: 'Oblíquos',
  lombar: 'Lombar',
};

// [id, grupo, path, opções]
export const FRONT = [
  ['esternocleidomastoideo', null, 'M89.5,62 C92,69 95,77 98.5,84 L95.5,85.5 C93,78 90,71 88.5,65 Z'],
  ['trapezio_sup', 'trapezio', 'M89,68 C85,75 76,80 63,84 C73,87 84,86 94.5,82 C92,78 90,73 89,68 Z'],
  ['triceps_lat_f', 'triceps', 'M47.6,116 C46,134 45,152 45.5,170 C47,160 48.5,146 50.5,134 Z'],
  ['biceps', 'biceps', 'M58,127 C62.5,140 62.5,160 58.5,175 C55,179.5 50,179.5 47.5,175 C45.5,160 46.5,142 51.5,132 C53.5,128 56,126 58,127 Z'],
  ['peitoral_maior', 'peitoral', 'M99.5,88 C90,85 79,87 72,90 C70,101 68,112 65,122 C73,133 86,140 99.5,138 Z'],
  ['deltoide_ant', 'ombros', 'M63,85 C53,88 47.5,98 47.5,111 C47,124 49,135 53,144 C57,139 61,128 64,118 C67,108 70,97 73,89 C70,86 66,85 63,85 Z'],
  ['serratil', 'obliquos', 'M65.6,126 C68,128 72,129 77,131 C74,133 71,134 70,135 C73,136 76,137 79,138.5 C76,140 73,141 70.5,142.5 C68,138 66.5,132 65.6,126 Z'],
  ['braquiorradial', 'antebracos', 'M45,176 C41,192 39,212 38.5,232 L43,236 C44,214 46,196 51,180 C49,178 47,177 45,176 Z'],
  ['flexores_antebraco', 'antebracos', 'M58.6,178 C58.5,196 55.5,218 49.5,248 L43.5,247 C43.5,226 46,200 51,180 C53.5,177 56.5,177 58.6,178 Z'],
  ['reto_abdominal', 'abdomen', 'M99.5,141 C93,141 89,143 88,147 C87,171 88,196 90,222 C93,229 96,232 99.5,234 Z'],
  ['obliquo_externo', 'obliquos', 'M86.5,147 C80,145 74,143.5 70.5,143 C70.5,160 72,178 72,188 C70,199 68,207 66,214 C74,215 83,220 89.5,224 C87.5,200 86,172 86.5,147 Z'],
  ['gluteo_medio_ant', 'gluteo_medio', 'M66,214.5 C65,218 64.6,221 64.5,223.5 L70.5,220.5 C69,218.5 67.5,216.5 66,214.5 Z'],
  ['tensor_fascia', null, 'M64,224 C62,235 61.5,247 62.6,257 L71.5,251 C71.5,240 71.5,230 70.5,221 Z'],
  ['vasto_lateral', 'quadriceps', 'M62.4,258 C60.9,278 63,299 69.6,318 C73,320.5 77,319 78.5,314 C76,296 74,276 72.5,253 C69,252.5 65,254 62.4,258 Z'],
  ['reto_femoral', 'quadriceps', 'M73.5,236 C71.5,256 73.5,286 79.5,313 C83.5,302 87.5,282 88.5,262 C88.5,250 85.5,242 80.5,234 Z'],
  ['adutores', 'adutores', 'M99.2,244 C95,239 90,236 82,236 C84.5,252 87.5,272 90.5,298 C95,284 97.6,264 99.2,244 Z'],
  ['vasto_medial', 'quadriceps', 'M89,279 C94,289 95.4,304 92.4,316 C88,320.5 83.5,319 80.5,316 C82.5,303 85.5,290 89,279 Z'],
  ['sartorio', null, 'M70,219 C77,244 84,270 90.5,298 C92,306 93,313 94,320 L91,321.5 C90,312 88,305 86.8,299 C80.5,271 73.5,246 67.5,222 Z'],
  ['tibial_anterior', null, 'M77.8,334 C76.3,352 77.3,372 80.5,394 L84.5,394 C85,372 85.5,352 85.5,336 C83,333 80.3,333 77.8,334 Z'],
  ['fibular', null, 'M75.6,337 C73.6,352 74.2,368 77.4,384 L79.4,376 C78,360 77.4,348 77.4,336.5 Z'],
  ['gastrocnemio_med_f', 'panturrilhas', 'M87.4,334 C93,340 95.6,352 94.8,368 C91.5,371 88.6,365 87.8,350 Z'],
  ['soleo_f', 'panturrilhas', 'M88.2,369 C91.5,372 94.4,376 94.6,382 C94,389 93,394 92.4,398 L89,397 C88.4,388 88,378 88.2,369 Z'],
];

export const FRONT_DETAILS = [
  'M88.6,163 C92,164 96,164 99.5,163', 'M89,184 C92,185 96,185 99.5,184', 'M89.6,205 C92.5,206 96,206 99.5,205',
  'M100,88 L100,236',
  'M80,323 C80,318 85,317 86,322 C86,328 80,329 80,323 Z',
  'M94,83 C86,85 77,86 69,87',
  'M41,262 L41.5,271', 'M44.5,264 L45,273.5',
];

export const BACK = [
  ['triceps', 'triceps', 'M48,114 C45.2,133 44,154 45,176 L58.6,177 C60,160 62,142 64.6,127 C62.5,119 58.5,115 55,117 C52,121 50,121 48,114 Z'],
  ['trapezio_post', 'trapezio', 'M99.5,62 C95,71 90,78 64,85 C71,92 79,100 85,111 C89,129 94,150 99.5,172 Z'],
  ['deltoide_post', 'ombros', 'M63,85 C53,88 47.5,98 47.5,111 C47,125 50,136 53.5,143 C57.5,131 63.5,114 72,101 C70,94 67.5,89 63,85 Z'],
  ['infraespinhal', null, 'M85,112 C79,104 74,101 70,103 C67,111 66,120 67.5,128 C74,132 81,131 87,128 C87,122 86,117 85,112 Z'],
  ['latissimo', 'costas', 'M87,129 C80,133 72,132 66,127.5 C66,145 68,165 71,184 C76,192 84,196 91,198 C93,186 96,178 99.5,172 C95,160 91,146 87,129 Z'],
  ['eretores', 'lombar', 'M99.5,170 C95,177 92,188 91,200 C90,212 92,224 99.5,232 Z'],
  ['obliquo_post', 'obliquos', 'M71,186 C70,196 68,206 66,214 C74,212 83,208 90,206 C83,200 76,194 71,186 Z'],
  ['extensores_antebraco', 'antebracos', 'M45,178 C41,196 39,216 38.4,234 L41,246.5 L48.5,247.5 C53.5,222 57.5,200 58.6,180 C54,177.5 49,177.5 45,178 Z'],
  ['gluteo_medio', 'gluteo_medio', 'M66,215 C64.2,222 63.6,229 63.6,236 C73,230 82,223 91,215.5 C84,212 74,212 66,215 Z'],
  ['gluteo_minimo', 'gluteo_minimo', 'M67.5,219.5 C73,225 80.5,222.5 86.5,216.8 C80,215 73.5,215.8 67.5,219.5 Z', { deep: true }],
  ['gluteo_maximo', 'gluteo_maximo', 'M91,216.5 C82,222 71,229.5 63.4,238.5 C61.6,250 63.4,262 68,270 C80,275.5 92,273.5 99.5,268 L99.5,226 C97,220.5 94,218 91,216.5 Z'],
  ['trato_iliotibial', null, 'M62.6,266 C62.4,285 65.6,304 72,321 L75.6,322 C70,305 67.2,288 66.4,273 Z'],
  ['biceps_femoral', 'posterior_coxa', 'M66.6,273 C66.8,290 69.6,307 76.4,323 L82,320 C82,302 82,287 83.5,273.5 C78,272.5 72.5,272.5 66.6,273 Z'],
  ['semitendinoso', 'posterior_coxa', 'M84.5,273.5 C84,290 86,306 89.5,323 L95.6,320 C96.8,302 98.4,287 99.2,270 C94,272 89,273 84.5,273.5 Z'],
  ['gastrocnemio_lat', 'panturrilhas', 'M75.6,331 C73.2,344 73.4,358 79.6,373 C83,362 85,348 85.5,333 C83,330 79.6,330 75.6,331 Z'],
  ['gastrocnemio_med', 'panturrilhas', 'M86.5,332 C88,347 89.5,362 86.5,376 C91.5,372 95.2,358 94.8,343 C94.2,336 91,332 86.5,332 Z'],
  ['soleo', 'panturrilhas', 'M76.2,371 C76.6,383 78,393 80.5,400 L91.8,400 C93.6,390 94.6,380 93.4,370 C89,377 84,380 79.6,374 Z'],
];

export const BACK_DETAILS = [
  'M100,62 L100,236',
  'M70,103 C74,106 80,110 85,112',
  'M86,400 C86,408 87,416 88,424',
  'M92,326 C88,328 82,328 78,326',
];

function renderHalf(defs, details, highlight, idPrefix) {
  const out = [], deep = [];
  out.push(`<path d="${BODY_FILL}" fill="${COLORS.skin}"/>`);
  for (const [id, group, d, opt = {}] of defs) {
    const role = (group && highlight[group]) || highlight[id];
    if (opt.deep) {
      // músculo profundo: só aparece (tracejado) quando estiver em destaque
      if (!role) continue;
      deep.push(`<path d="${d}" fill="${role === 'primary' ? '#B9C09F' : '#D3D7C2'}" fill-opacity=".9" stroke="#F5F0E7" stroke-width=".8" stroke-dasharray="1.6 1.1"/>`);
      continue;
    }
    const fill = role === 'primary' ? COLORS.primary : role === 'secondary' ? COLORS.secondary : COLORS.muscle;
    const stroke = role ? 'rgba(255,255,255,.35)' : COLORS.muscleStroke;
    out.push(`<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width=".55" stroke-linejoin="round"/>`);
  }
  out.push(...deep);
  for (const d of details) out.push(`<path d="${d}" fill="none" stroke="${COLORS.detail}" stroke-width=".5" stroke-linecap="round"/>`);
  out.push(`<path d="${BODY_OUTLINE}" fill="none" stroke="${COLORS.outline}" stroke-width=".9" stroke-linejoin="round"/>`);
  return out.join('');
}

// highlight: { grupo_ou_id: 'primary' | 'secondary' }
export function figureSVG(view, highlight = {}, { width = 200 } = {}) {
  const defs = view === 'back' ? BACK : FRONT;
  const det = view === 'back' ? BACK_DETAILS : FRONT_DETAILS;
  const half = renderHalf(defs, det, highlight);
  const head = view === 'back'
    ? `<path d="M90,62 C94,64 106,64 110,62" fill="none" stroke="${COLORS.detail}" stroke-width=".5"/>`
    : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="30 4 140 432" width="${width}" role="img" aria-label="Vista ${view === 'back' ? 'posterior' : 'frontal'}">` +
    `<g>${half}</g><g transform="translate(200,0) scale(-1,1)">${half}</g>${head}</svg>`;
}
