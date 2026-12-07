// FORMA — sugestões simples de divisão de treino (regras fixas, sem IA)
const POOL = {
  quad: ['agachamento', 'leg_press', 'cadeira_extensora', 'agachamento_bulgaro', 'afundo'],
  glute: ['elevacao_pelvica', 'coice_polia', 'ponte_gluteo'],
  gmed: ['abducao_maquina', 'abducao_deitada'],
  post: ['stiff', 'mesa_flexora', 'cadeira_flexora'],
  calf: ['panturrilha_em_pe', 'panturrilha_sentado'],
  back: ['puxada_frontal', 'remada_baixa', 'remada_curvada', 'remada_unilateral'],
  chest: ['supino_reto', 'supino_inclinado', 'voador', 'crucifixo'],
  shoulder: ['desenvolvimento_halteres', 'elevacao_lateral', 'crucifixo_inverso'],
  biceps: ['rosca_direta', 'rosca_martelo', 'rosca_alternada'],
  triceps: ['triceps_polia', 'triceps_frances'],
  forearm: ['rosca_punho', 'rosca_inversa'],
  core: ['prancha', 'abdominal_supra', 'elevacao_pernas'],
  oblique: ['prancha_lateral', 'rotacao_russa'],
  lower_back: ['extensao_lombar'],
};
// grupo da biblioteca -> categoria
const PRIORITY_POOL = {
  gluteo_maximo: 'glute', gluteo_medio: 'gmed', gluteo_minimo: 'gmed', quadriceps: 'quad', posterior_coxa: 'post', panturrilhas: 'calf',
  costas: 'back', peitoral: 'chest', ombros: 'shoulder', biceps: 'biceps', triceps: 'triceps', antebracos: 'forearm', abdomen: 'core', obliquos: 'oblique', lombar: 'lower_back',
};
// regiões cobertas por cada treino-modelo
const TEMPLATES = {
  full: { nome: 'Corpo inteiro', slots: [['quad', 1], ['glute', 1], ['back', 1], ['chest', 1], ['shoulder', 1], ['core', 1]] },
  upper: { nome: 'Superiores', slots: [['chest', 2], ['back', 2], ['shoulder', 1], ['biceps', 1], ['triceps', 1]] },
  lower: { nome: 'Inferiores', slots: [['quad', 2], ['glute', 1], ['post', 1], ['calf', 1], ['core', 1]] },
  push: { nome: 'Empurrar', slots: [['chest', 2], ['shoulder', 2], ['triceps', 2]] },
  pull: { nome: 'Puxar', slots: [['back', 3], ['biceps', 2], ['lower_back', 1]] },
  legs: { nome: 'Pernas', slots: [['quad', 2], ['glute', 1], ['post', 2], ['calf', 1]] },
  a_chest_tri: { nome: 'Peito e tríceps', slots: [['chest', 3], ['triceps', 2], ['core', 1]] },
  a_chest_sh_tri: { nome: 'Peito, ombros e tríceps', slots: [['chest', 2], ['shoulder', 2], ['triceps', 2]] },
  b_back_bi: { nome: 'Costas e bíceps', slots: [['back', 3], ['biceps', 2], ['lower_back', 1]] },
  c_legs: { nome: 'Pernas', slots: [['quad', 2], ['glute', 1], ['post', 1], ['calf', 1]] },
  d_shoulder_core: { nome: 'Ombros e abdômen', slots: [['shoulder', 3], ['core', 2], ['oblique', 1]] },
  quad_day: { nome: 'Quadríceps e panturrilhas', slots: [['quad', 3], ['calf', 2]] },
  glute_day: { nome: 'Glúteos e posterior', slots: [['glute', 2], ['gmed', 1], ['post', 2]] },
  arms: { nome: 'Braços', slots: [['biceps', 2], ['triceps', 2], ['forearm', 1]] },
  chest_day: { nome: 'Peito', slots: [['chest', 3], ['triceps', 1], ['core', 1]] },
  back_day: { nome: 'Costas', slots: [['back', 4], ['lower_back', 1]] },
};
const SPLITS = {
  full: { nome: 'Full Body', desc: 'Corpo inteiro em todas as sessões. Boa frequência para cada músculo com poucos dias.', tpl: ['full'] },
  ul: { nome: 'Upper/Lower', desc: 'Alterna superiores e inferiores.', tpl: ['upper', 'lower'] },
  abc: { nome: 'ABC', desc: 'Três treinos: peito, ombros e tríceps; costas e bíceps; pernas.', tpl: ['a_chest_sh_tri', 'b_back_bi', 'c_legs'] },
  ppl: { nome: 'Push/Pull/Legs', desc: 'Empurrar, puxar e pernas.', tpl: ['push', 'pull', 'legs'] },
  abcd: { nome: 'ABCD', desc: 'Quatro treinos: peito e tríceps; costas e bíceps; pernas; ombros e abdômen.', tpl: ['a_chest_tri', 'b_back_bi', 'c_legs', 'd_shoulder_core'] },
  abcde: { nome: 'ABCDE', desc: 'Um grupo principal por dia, com mais volume por sessão.', tpl: ['chest_day', 'back_day', 'quad_day', 'd_shoulder_core', 'glute_day'] },
  pplul: { nome: 'Push/Pull/Legs + Upper/Lower', desc: 'Cinco dias combinando as duas divisões.', tpl: ['push', 'pull', 'legs', 'upper', 'lower'] },
};
const BY_DAYS = { 2: ['full', 'ul'], 3: ['full', 'abc', 'ppl'], 4: ['ul', 'abcd'], 5: ['abcde', 'pplul'], 6: ['ppl', 'abc'] };
const WEEKDAYS = { 2: [1, 4], 3: [1, 3, 5], 4: [1, 2, 4, 5], 5: [1, 2, 3, 4, 5], 6: [1, 2, 3, 4, 5, 6] };
const LETTERS = 'ABCDEF';

export function suggest(days, priorities = []) {
  days = Math.max(2, Math.min(6, days));
  const prioCats = [...new Set(priorities.map((g) => PRIORITY_POOL[g]).filter(Boolean))];
  return BY_DAYS[days].map((key) => {
    const sp = SPLITS[key];
    const treinos = sp.tpl.map((t, i) => build(TEMPLATES[t], prioCats, `Treino ${LETTERS[i]} · ${TEMPLATES[t].nome}`));
    // prioridades sem lugar em nenhum treino entram no treino que tiver menos exercícios
    for (const c of prioCats) {
      if (!treinos.some((t) => t.cats.includes(c))) {
        const tgt = treinos.reduce((a, b) => (a.exercicios.length <= b.exercicios.length ? a : b));
        addFrom(tgt, c, 1, true);
      }
    }
    const wd = WEEKDAYS[days];
    treinos.forEach((t) => { t.dias = []; });
    wd.forEach((d, i) => treinos[i % treinos.length].dias.push(d));
    const vezes = days / treinos.length;
    return {
      key, nome: sp.nome, desc: sp.desc + (vezes > 1 ? ` Cada treino é repetido ${vezes % 1 === 0 ? vezes + ' vezes' : 'até 2 vezes'} na semana.` : ''),
      treinos: treinos.map(({ cats, ...t }) => t),
    };
  });
}

function build(tpl, prioCats, nome) {
  const t = { nome, exercicios: [], cats: [] };
  for (const [cat, n] of tpl.slots) {
    const pr = prioCats.includes(cat);
    addFrom(t, cat, n + (pr ? 1 : 0), pr);
  }
  return t;
}
function addFrom(t, cat, n, prio) {
  const used = new Set(t.exercicios.map((e) => e.exId));
  const opts = POOL[cat].filter((id) => !used.has(id));
  for (const id of opts.slice(0, n)) {
    const isCore = ['core', 'oblique'].includes(cat);
    t.exercicios.push({ exId: id, series: prio ? 4 : 3, reps: isCore ? 15 : cat === 'calf' ? 15 : 10 });
  }
  if (!t.cats.includes(cat)) t.cats.push(cat);
}
