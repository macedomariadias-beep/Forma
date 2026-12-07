// FORMA — cronômetro de descanso.
// O tempo é calculado a partir de um horário de término (endAt), então continua
// correto mesmo com a tela bloqueada ou o app em segundo plano.
import { db } from './db.js';

const st = { dur: 90, endAt: null, left: 90, done: false };
const subs = new Set();
let tick = null;
let audio = null;

export async function initTimer(defaultDur) {
  const saved = await db.meta('rest');
  if (saved) Object.assign(st, saved);
  else { st.dur = defaultDur; st.left = defaultDur; }
  if (st.endAt) ensureTick();
  document.addEventListener('visibilitychange', () => { if (!document.hidden) update(); });
}

const persist = () => db.setMeta('rest', { dur: st.dur, endAt: st.endAt, left: st.left, done: st.done }).catch(() => {});
export const timerState = () => ({ ...st, remaining: remaining(), running: !!st.endAt });
const remaining = () => (st.endAt ? Math.max(0, (st.endAt - Date.now()) / 1000) : st.left);
export const subscribe = (fn) => { subs.add(fn); return () => subs.delete(fn); };
const emit = () => { const s = timerState(); subs.forEach((f) => f(s)); };

function ensureTick() {
  if (tick) return;
  tick = setInterval(update, 250);
}
function update() {
  if (st.endAt && Date.now() >= st.endAt) {
    st.endAt = null; st.left = 0; st.done = true;
    clearInterval(tick); tick = null;
    persist();
    alertDone();
  }
  emit();
}

// O iOS só libera som depois de um toque do usuário: preparamos o áudio no primeiro toque.
export function unlockAudio() {
  try {
    if (!audio) audio = new (window.AudioContext || window.webkitAudioContext)();
    if (audio.state === 'suspended') audio.resume();
  } catch (e) { /* sem áudio */ }
}
function beep(t0, freq) {
  const o = audio.createOscillator(), g = audio.createGain();
  o.type = 'sine'; o.frequency.value = freq;
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(0.35, t0 + 0.02);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.32);
  o.connect(g).connect(audio.destination);
  o.start(t0); o.stop(t0 + 0.35);
}
function alertDone() {
  try {
    if (audio && !document.hidden) { const t = audio.currentTime + 0.02; beep(t, 880); beep(t + 0.4, 880); beep(t + 0.8, 1175); }
  } catch (e) { /* ignora */ }
  if (navigator.vibrate) navigator.vibrate([200, 100, 200]);
  document.dispatchEvent(new CustomEvent('rest-done'));
}

export function start(dur) {
  unlockAudio();
  if (dur) st.dur = dur;
  const secs = dur || (st.left > 0 && st.left < st.dur ? st.left : st.dur);
  st.endAt = Date.now() + secs * 1000; st.done = false;
  ensureTick(); persist(); emit();
}
export function pause() {
  if (!st.endAt) return;
  st.left = remaining(); st.endAt = null;
  clearInterval(tick); tick = null; persist(); emit();
}
export function toggle() { st.endAt ? pause() : start(); }
export function reset() {
  st.endAt = null; st.left = st.dur; st.done = false;
  clearInterval(tick); tick = null; persist(); emit();
}
export function setDuration(d) {
  st.dur = d; st.left = d; st.endAt = null; st.done = false;
  clearInterval(tick); tick = null; persist(); emit();
}
export const fmtClock = (s) => { const n = Math.ceil(s); return `${String(Math.floor(n / 60)).padStart(2, '0')}:${String(n % 60).padStart(2, '0')}`; };

// Mantém a tela acesa durante o treino (iOS 16.4+ / navegadores compatíveis)
let lock = null, wantLock = false;
export async function keepAwake(on) {
  wantLock = on;
  try {
    if (on && 'wakeLock' in navigator && !lock) {
      lock = await navigator.wakeLock.request('screen');
      lock.addEventListener('release', () => { lock = null; });
    } else if (!on && lock) { await lock.release(); lock = null; }
  } catch (e) { lock = null; }
}
document.addEventListener('visibilitychange', () => { if (!document.hidden && wantLock) keepAwake(true); });
