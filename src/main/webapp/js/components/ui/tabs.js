import { esc } from '../../core/dom.js';
export const tabs = (label, links) =>
  '<nav class="tabs" aria-label="' +
  esc(label) +
  '">' +
  links.join('') +
  '</nav>';
