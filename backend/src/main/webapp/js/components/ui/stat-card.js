import { esc } from '../../core/dom.js';
export const stats = (entries) =>
  `<section class="grid-${Math.min(4, Math.max(2, entries.length))}">${entries.map(([label, value]) => `<article class="card stat"><span class="muted">${esc(label)}</span><strong>${esc(value ?? 0)}</strong></article>`).join('')}</section>`;
