import { esc, href } from '../../core/dom.js';
import { t, lang } from '../../core/i18n.js';
import { initials } from '../../core/format.js';
import { icon } from '../ui/index.js';

export function brand() {
  return `<a class="brand" href="${esc(href('index.html'))}">
    <span class="brand-icon">${icon('sprout')}</span>
    Verda Jobs
  </a>`;
}

const page = () => location.pathname.split('/').pop() || 'index.html';

function topLinks(user) {
  const here = page();
  const findCurrent = ['index.html', 'jobs.html', 'job-detail.html', ''].includes(here);
  const links = [
    `<a class="top-link" ${findCurrent ? 'aria-current="page"' : ''} href="${esc(href('jobs.html'))}">${t('nav.jobs')}</a>`,
  ];
  if (user?.role === 'employer')
    links.push(
      `<a class="top-link" ${here === 'job-new.html' ? 'aria-current="page"' : ''} href="${esc(href('employer/job-new.html'))}">${t('nav.post')}</a>`,
    );
  return `<nav class="top-links" aria-label="${t('component.header.mainNavigation')}">${links.join('')}</nav>`;
}

function userActions(user) {
  if (!user) {
    return `<a class="btn secondary" href="${esc(href('login.html'))}">${t('nav.login')}</a>
      <a class="btn primary auth-register" href="${esc(href('register.html'))}">${t('nav.register')}</a>`;
  }
  return `
    <button type="button" class="icon-btn" data-notifications aria-label="${t('nav.notifications')}">
      ${icon('bell')}
      <span id="notification-count" class="notification-count" hidden></span>
    </button>
    <button type="button" class="account-btn" data-account aria-label="${esc(user.fullName)}">
      <span class="avatar">${esc(initials(user.fullName))}</span>
      <span class="account-name">${esc(user.fullName)}</span>
      ${icon('chevron')}
    </button>`;
}

export function langSwitch() {
  const vi = lang() === 'vi';
  return `<button type="button" class="lang-switch" data-lang aria-label="${t('nav.switchLanguage')}">
    <span class="${vi ? 'on' : ''}">VI</span><span class="${vi ? '' : 'on'}">EN</span></button>`;
}

export function header(user) {
  return `
    <a class="skip" href="#page">${t('component.header.skipToContent')}</a>
    <header class="topbar">
      <div class="wrap top-inner">
        <div class="row brand-row">
          <button type="button" class="icon-btn mobile-menu" data-menu
            data-i18n-aria="common.menu" aria-expanded="false">
            ${icon('menu')}
          </button>
          ${brand()}
          ${topLinks(user)}
        </div>
        <div class="top-actions">
          ${langSwitch()}
          ${userActions(user)}
        </div>
      </div>
    </header>`;
}
