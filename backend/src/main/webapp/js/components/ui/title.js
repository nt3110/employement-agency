import { esc } from '../../core/dom.js';
export const title = (name, sub = '', extra = '') =>
  `<div class="titlebar spread"><div><h1>${esc(name)}</h1>${sub ? `<p class="muted">${esc(sub)}</p>` : ''}</div>${extra}</div>`;
