import { esc, href } from '../../core/dom.js';
export const btn = (label, classes = 'secondary', attr = '') =>
  `<button type="button" class="btn ${classes}" ${attr}>${esc(label)}</button>`;
export const submit = (label) =>
  `<button type="submit" class="btn primary">${esc(label)}</button>`;
export const link = (label, path, classes = 'secondary', q) =>
  `<a class="btn ${classes}" href="${esc(href(path, q))}">${esc(label)}</a>`;
