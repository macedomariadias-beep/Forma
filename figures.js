// FORMA — desenho (com cache) das ilustrações de cada exercício
import { figureSVG } from './anatomy.js';
import { renderFrames } from './illustrations.js';
import { BY_ID, FRAME_SPEC, expandHighlight } from './library.js';

const cache = new Map();
const memo = (k, fn) => { if (!cache.has(k)) cache.set(k, fn()); return cache.get(k); };
const fixWidth = (svg) => svg.replace(/ width="\d+"/, ' width="100%"');

export function mapSVG(exId, view) {
  return memo(`m:${exId}:${view}`, () => fixWidth(figureSVG(view, BY_ID[exId].highlight, { width: 74 })));
}
export function framesFor(exId) {
  return memo(`f:${exId}`, () => renderFrames(FRAME_SPEC[exId] || exId, expandHighlight(BY_ID[exId].highlight)));
}

export function mapsHTML(exId, labels = true) {
  return `<div class="maps">
    <figure>${mapSVG(exId, 'front')}${labels ? '<figcaption class="xs muted">Frente</figcaption>' : ''}</figure>
    <figure>${mapSVG(exId, 'back')}${labels ? '<figcaption class="xs muted">Costas</figcaption>' : ''}</figure>
  </div>`;
}
export function thumbHTML(exId) {
  return `<div class="thumb" aria-hidden="true">${mapSVG(exId, 'front')}${mapSVG(exId, 'back')}</div>`;
}
export function framesHTML(exId) {
  const fr = framesFor(exId);
  if (!fr) return '';
  const wide = fr[0].ratio < 0.72; // quadros horizontais ficam um sobre o outro
  return `<div class="frames ${wide && fr.length > 1 ? 'rows' : ''}">${fr.map((f, i) => `<figure>${f.svg}<figcaption>${fr.length > 1 ? `<span class="step-n">${i + 1}</span>` : ''}${f.label}</figcaption></figure>`).join('')}</div>`;
}
export const hasFrames = (exId) => !!framesFor(exId);
