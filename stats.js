// FORMA — cálculos de evolução de cargas (sem IA: regras simples e explicáveis)
import { kg, fmtDate } from './ui.js';

// Melhor série de um exercício numa sessão: maior carga entre as séries concluídas
export function bestSet(item) {
  let best = null;
  for (const s of item.series || []) {
    if (!s.feito || s.kg == null) continue;
    if (!best || s.kg > best.kg || (s.kg === best.kg && (s.reps || 0) > (best.reps || 0))) best = s;
  }
  return best;
}

// Histórico de um exercício: [{ ts, kg, reps, series, alvo }]
export function history(sessions, exId) {
  const out = [];
  for (const s of sessions) {
    if (!s.fim) continue;
    for (const it of s.itens || []) {
      if (it.exId !== exId) continue;
      const b = bestSet(it);
      if (!b) continue;
      const done = it.series.filter((x) => x.feito);
      out.push({ ts: s.inicio, kg: b.kg, reps: b.reps, series: done.length, alvo: it.alvoReps, allReps: done.every((x) => (x.reps || 0) >= (it.alvoReps || 0)) });
    }
  }
  return out.sort((a, b) => a.ts - b.ts);
}

export const PERIODS = [['4s', '4 semanas', 28], ['3m', '3 meses', 91], ['1a', '1 ano', 365], ['tudo', 'Tudo', Infinity]];

export function inPeriod(hist, days) {
  if (!Number.isFinite(days)) return hist;
  const from = Date.now() - days * 86400000;
  return hist.filter((h) => h.ts >= from);
}

// Quantas sessões seguidas no fim do histórico tiveram a mesma carga máxima
export function plateau(hist) {
  if (!hist.length) return 0;
  const last = hist[hist.length - 1].kg;
  let n = 0;
  for (let i = hist.length - 1; i >= 0 && hist[i].kg === last; i--) n++;
  return n;
}

const pct = (a, b) => (a > 0 ? Math.round(((b - a) / a) * 100) : null);

// Resumo por escrito de um exercício no período
export function summary(hist, periodLabel) {
  if (!hist.length) return null;
  const first = hist[0], last = hist[hist.length - 1];
  const delta = last.kg - first.kg;
  const p = pct(first.kg, last.kg);
  const pl = plateau(hist);
  let text;
  if (hist.length === 1) {
    text = `Primeiro registro no período: <strong>${kg(last.kg)} kg</strong> em ${fmtDate(last.ts)}. Com mais sessões, a evolução aparece aqui.`;
  } else if (delta > 0) {
    text = `Sua carga subiu de <strong>${kg(first.kg)} kg</strong> para <strong>${kg(last.kg)} kg</strong> entre ${fmtDate(first.ts)} e ${fmtDate(last.ts)}${p != null ? `, um aumento de ${p}%` : ''}.`;
  } else if (delta < 0) {
    text = `Sua carga foi de <strong>${kg(first.kg)} kg</strong> para <strong>${kg(last.kg)} kg</strong> entre ${fmtDate(first.ts)} e ${fmtDate(last.ts)}.`;
  } else {
    text = `Sua carga se manteve em <strong>${kg(last.kg)} kg</strong> entre ${fmtDate(first.ts)} e ${fmtDate(last.ts)}.`;
  }
  let status = 'progresso', badge = delta > 0 ? 'Em progresso' : 'Estável';
  if (pl >= 3) {
    status = 'estavel';
    badge = `Estável há ${pl} sessões`;
    text += ` Nas últimas ${pl} sessões ela ficou em ${kg(last.kg)} kg`;
    text += last.allReps && last.alvo ? `, completando as repetições planejadas: vale tentar ${kg(last.kg + (last.kg >= 20 ? 2.5 : 1))} kg.` : '. Completar todas as repetições planejadas é o próximo passo antes de subir a carga.';
  } else if (hist.length > 1 && last.allReps && last.alvo && delta >= 0) {
    text += ' Na última sessão você completou as repetições planejadas.';
  }
  return { delta, pct: p, first, last, text, badge, status, periodLabel };
}

// Frase curta para a lista de todos os exercícios
export function shortLine(hist) {
  const s = hist.length;
  const first = hist[0], last = hist[s - 1];
  const pl = plateau(hist);
  if (s === 1) return `${kg(last.kg)} kg no primeiro registro.`;
  const base = first.kg === last.kg ? `Em ${kg(last.kg)} kg.` : `De ${kg(first.kg)} para ${kg(last.kg)} kg.`;
  if (pl >= 3) return `${base} Sem aumento há ${pl} sessões.`;
  return `${base} ${s} sessões no período.`;
}
