import { esc } from '../../core/dom.js';
import { t } from '../../core/i18n.js';
import { icon } from './icon.js';
export const empty = (head = t('common.empty'), body = '', action = '') =>
  `<section class="card empty">${icon('inbox')}<h2>${esc(head)}</h2>${body ? `<p class="muted">${esc(body)}</p>` : ''}${action ? `<div class="empty-action">${action}</div>` : ''}</section>`;
