import { t } from '../../core/i18n.js';
import { btn, link } from '../ui/index.js';
import { DATA_SOURCE } from '../../config.js';
export const footer = () => `<footer class="site-footer">
      <div class="wrap"><span>Verda Jobs · ${t('component.footer.recruitmentPlatform')}</span>
      <div class="row">
      ${link(t('nav.jobs'), 'jobs.html', '')}${DATA_SOURCE === 'mock' ? btn(t('common.reset'), '', 'data-reset') : ''}</div>
      </div>
      </footer>`;
