import { esc } from '../../core/dom.js';
import { t } from '../../core/i18n.js';
export const skeleton = () =>
  `<div class="stack" aria-label="${esc(t('common.loading'))}" role="status"><div class="skeleton"></div><div class="skeleton"></div><div class="skeleton"></div></div>`;
