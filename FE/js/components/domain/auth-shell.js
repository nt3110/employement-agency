import { t } from '../../core/i18n.js';
import { icon } from '../ui/index.js';
export function authShell(form, register = false) {
  return `<section class="auth-grid">
      <div class="auth-form stack">
      <header>
      <h1>
      ${register ? t('component.authShell.createAccount') : t('nav.login')}</h1>
      <p class="muted">
      ${register ? t('component.authShell.joinTheVerdaJobsCommunity') : t('component.authShell.welcomeBackToVerdaJobs')}</p>
      </header>
      ${form}</div>
      <aside class="auth-art"><span class="brand-icon">${icon('leaf')}</span>
      <h2>Verda Jobs</h2>
      <p>
      ${t('component.authShell.findTheRightRoleBuildABetterTeam')}</p>
      </aside>
      </section>`;
}
