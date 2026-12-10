import { esc } from '../../core/dom.js';
export const chips = (array = []) =>
  `<div class="chips">${array.map((x) => `<span class="chip">${esc(x)}</span>`).join('')}</div>`;
