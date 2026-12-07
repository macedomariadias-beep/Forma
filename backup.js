// FORMA — backup: exportar, validar e importar todos os dados
import { db, STORES } from './db.js';
import { BY_ID } from './library.js';
import { isoDate } from './ui.js';

export const FORMAT = 'FORMA-backup';
export const VERSION = 1;

async function buildBackup() {
  const dados = await db.dump();
  dados.meta = dados.meta.filter((m) => m.id !== 'preImport'); // não exporta a cópia de segurança interna
  return { formato: FORMAT, versao: VERSION, exportadoEm: new Date().toISOString(), dados };
}

// Entrega o arquivo: folha de compartilhamento do iOS quando possível, senão download.
async function deliver(blob, filename) {
  const file = new File([blob], filename, { type: blob.type });
  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: filename });
      return 'shared';
    } catch (e) {
      if (e && e.name === 'AbortError') return 'cancelled';
      // cai no download abaixo
    }
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = filename; a.rel = 'noopener';
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
  return 'downloaded';
}

export async function exportJSON() {
  const data = await buildBackup();
  const blob = new Blob([JSON.stringify(data, null, 1)], { type: 'application/json' });
  const res = await deliver(blob, `forma-backup-${isoDate(Date.now())}.json`);
  if (res !== 'cancelled') await db.setMeta('lastBackup', Date.now());
  return res;
}

export async function exportCSV() {
  const sessions = (await db.all('sessions')).filter((s) => s.fim).sort((a, b) => a.inicio - b.inicio);
  const rows = [['data', 'treino', 'exercicio', 'serie', 'repeticoes', 'carga_kg']];
  for (const s of sessions) for (const it of s.itens) it.series.forEach((x, i) => {
    if (x.feito) rows.push([isoDate(s.inicio), s.nome, BY_ID[it.exId]?.nome || it.exId, i + 1, x.reps ?? '', x.kg ?? '']);
  });
  const meas = (await db.all('measurements')).sort((a, b) => a.data - b.data);
  const csvEsc = (v) => { const s = String(v).replace('.', ','); return /[;"\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
  let csv = '﻿' + rows.map((r) => r.map(csvEsc).join(';')).join('\n');
  if (meas.length) {
    csv += '\n\ndata;peso_kg;cintura_cm;quadril_cm;bracos_cm;coxas_cm;panturrilhas_cm\n';
    csv += meas.map((m) => [isoDate(m.data), m.peso, m.cintura, m.quadril, m.bracos, m.coxas, m.panturrilhas].map((v) => csvEsc(v ?? '')).join(';')).join('\n');
  }
  return deliver(new Blob([csv], { type: 'text/csv' }), `forma-registros-${isoDate(Date.now())}.csv`);
}

// Lê e confere o arquivo; retorna um resumo ou lança erro com mensagem clara.
export async function readBackup(file) {
  if (!file) throw new Error('Nenhum arquivo escolhido.');
  if (file.size > 50 * 1024 * 1024) throw new Error('Arquivo grande demais para ser um backup do FORMA.');
  let data;
  try { data = JSON.parse(await file.text()); } catch { throw new Error('O arquivo não é um backup válido (não foi possível ler o conteúdo).'); }
  if (!data || data.formato !== FORMAT || !data.dados) throw new Error('Este arquivo não é um backup do FORMA.');
  if (data.versao > VERSION) throw new Error('Backup criado por uma versão mais nova do FORMA. Atualize o app e tente de novo.');
  for (const s of STORES) {
    const arr = data.dados[s] ?? [];
    if (!Array.isArray(arr) || arr.some((x) => !x || typeof x !== 'object' || typeof x.id !== 'string')) throw new Error(`Backup danificado: a parte "${s}" está com formato inválido.`);
    data.dados[s] = arr;
  }
  for (const s of data.dados.sessions) if (!Array.isArray(s.itens)) throw new Error('Backup danificado: há um treino registrado sem exercícios.');
  return {
    data,
    resumo: {
      exportadoEm: data.exportadoEm,
      treinos: data.dados.workouts.length,
      sessoes: data.dados.sessions.filter((s) => s.fim).length,
      medidas: data.dados.measurements.length,
    },
  };
}

// Substitui os dados atuais pelos do backup, guardando antes uma cópia de segurança
export async function applyBackup(data) {
  const current = await db.dump();
  current.meta = current.meta.filter((m) => m.id !== 'preImport');
  const incoming = { ...data.dados, meta: [...data.dados.meta.filter((m) => m.id !== 'preImport'), { id: 'preImport', value: { em: Date.now(), dados: current } }] };
  await db.replaceAll(incoming);
}

export async function restorePreImport() {
  const pre = await db.meta('preImport');
  if (!pre) throw new Error('Não há cópia anterior para restaurar.');
  await db.replaceAll({ ...pre.dados, meta: pre.dados.meta || [] });
}
