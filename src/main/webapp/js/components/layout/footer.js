import { t } from '../../core/i18n.js';
import { btn, icon } from '../ui/index.js';
import { DATA_SOURCE } from '../../config.js';
export const footer = () => `<footer class="site-footer">
      <div class="wrap"><span class="foot-brand"><span class="foot-icon">${icon('sprout')}</span>${t('ui.footer')}</span>
      ${DATA_SOURCE === 'mock' ? btn(t('common.reset'), 'small', 'data-reset') : ''}
      </div>
      </footer>`;
