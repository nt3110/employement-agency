import { esc } from '../../core/dom.js';
import { icon } from './icon.js';
/** entries: [label, value, iconName?] */
export const stats = (entries) =>
  `<section class="grid-${Math.min(4, Math.max(2, entries.length))} stat-row">${entries.map(([label, value, ic]) => `<article class="card stat"><span class="muted">${esc(label)}</span>${ic ? icon(ic) : ''}<strong>${esc(value ?? 0)}</strong></article>`).join('')}</section>`;
