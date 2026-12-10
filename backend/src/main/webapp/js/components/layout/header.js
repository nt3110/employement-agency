import { esc, href } from '../../core/dom.js';
import { t, lang } from '../../core/i18n.js';
import { initials } from '../../core/format.js';
import { icon, link } from '../ui/index.js';

export function brand() {
  return `<a class="brand" href="${esc(href('index.html'))}">
    <span class="brand-icon">${icon('leaf')}</span>
    Verda Jobs
  </a>`;
}

function topLinks(user) {
  const dashboardLink = user
    ? `<a class="top-link" href="${esc(href(user.role + '/dashboard.html'))}">
        ${t('nav.dashboard')}
      </a>`
    : '';

  return `<nav class="top-links" aria-label="${t('component.header.mainNavigation')}">
    <a class="top-link" href="${esc(href('jobs.html'))}">${t('nav.jobs')}</a>
    ${dashboardLink}
  </nav>`;
}

function userActions(user) {
  if (!user) {
    return (
      link(t('nav.login'), 'login.html', 'secondary') +
      link(t('nav.register'), 'register.html', 'primary auth-register')
    );
  }

  return `
    <button type="button" class="btn icon" data-notifications aria-label="${t('nav.notifications')}">
      ${icon('bell')}
      <span id="notification-count" class="notification-count" hidden></span>
    </button>
    <button type="button" class="btn icon" data-account aria-label="${esc(user.fullName)}">
      <span class="avatar">${esc(initials(user.fullName))}</span>
    </button>`;
}

export function header(user) {
  const languageLabel =
    lang() === 'vi' ? '<strong>VI</strong> / EN' : 'VI / <strong>EN</strong>';

  return `
    <a class="skip" href="#page">${t('component.header.skipToContent')}</a>
    <header class="topbar">
      <div class="wrap top-inner">
        <div class="row">
          <button type="button" class="btn icon mobile-menu" data-menu
            data-i18n-aria="common.menu" aria-expanded="false">
            ${icon('menu')}
          </button>
          ${brand()}
        </div>
        ${topLinks(user)}
        <div class="top-actions">
          <button type="button" class="btn language" data-lang aria-label="${t('nav.switchLanguage')}">
            ${languageLabel}
          </button>
          ${userActions(user)}
        </div>
      </div>
    </header>`;
}
