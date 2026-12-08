import { account } from './components/domain/account-menu.js';
import { saveButton } from './components/domain/job-card.js';
import { notifications } from './components/domain/notification-panel.js';
import { confirm, link, modal, toast } from './components/ui/index.js';
import { DATA_SOURCE } from './config.js';
import { $, $$, href, on } from './core/dom.js';
import { dashboards } from './core/guard.js';
import { errorText, lang, setLang, t } from './core/i18n.js';
import { setSession } from './core/session.js';
import { store } from './core/store.js';
import { request } from './data/data-source.js';
import { savedJob } from './services/index.js';

let changingLanguage = false;

async function switchLanguage({ element, layout, renderPage }) {
  if (changingLanguage || element.disabled) return;
  changingLanguage = true;
  element.disabled = true;

  try {
    setLang(lang() === 'en' ? 'vi' : 'en');
    store.set('lang', lang());
    layout.mount();
    await renderPage();
    $('[data-lang]')?.focus();
  } catch (error) {
    toast(errorText(error), 'error');
  } finally {
    changingLanguage = false;
    element.disabled = false;
  }
}

function toggleMenu({ element, role, user }) {
  if (role) {
    const isOpen = $('#app-sidebar').classList.toggle('is-open');
    element.setAttribute('aria-expanded', String(isOpen));
    return;
  }

  const home = link(t('nav.home'), 'index.html');
  const jobs = link(t('nav.jobs'), 'jobs.html');
  const profileLink = user
    ? link(t('nav.dashboard'), dashboards[user.role])
    : link(t('nav.register'), 'register.html');
  modal(
    t('app.navigation'),
    `<div class="stack-sm">${home}${jobs}${profileLink}</div>`,
  );
}

async function resetDemo({ element }) {
  if (DATA_SOURCE !== 'mock' || element.disabled) return;
  element.disabled = true;

  try {
    const shouldReset = await confirm(
      t('common.reset'),
      t('app.discardDemoChangesInThisBrowserAndRestore'),
    );
    if (!shouldReset) return;

    await request('POST', '/demo/reset');
    setSession(null);
    location.assign(href('index.html'));
  } catch (error) {
    toast(errorText(error), 'error');
  } finally {
    element.disabled = false;
  }
}

async function toggleSavedJob({ element, user, role, page, renderPage }) {
  if (element.disabled) return;
  if (!user) {
    location.assign(href('login.html', { next: location.href }));
    return;
  }
  if (user.role !== 'candidate') {
    toast(t('app.onlyCandidatesCanSaveJobs'), 'error');
    return;
  }

  const id = Number(element.dataset.save);
  if (!Number.isInteger(id) || id <= 0) return;

  element.disabled = true;
  const selector = '[data-save="' + id + '"]';
  try {
    const { isSaved } = await savedJob.toggle(
      id,
      element.getAttribute('aria-pressed') === 'true',
    );
    const ids = new Set(store.get('savedJobIds'));
    if (isSaved) ids.add(id);
    else ids.delete(id);
    store.set('savedJobIds', ids);
    for (const button of $$(selector)) {
      button.outerHTML = saveButton({ id, isSaved });
    }

    toast(isSaved ? t('app.jobSaved') : t('app.jobUnsaved'));
    if (role === 'candidate' && page === 'saved-jobs') await renderPage();
    else $(selector)?.focus();
  } catch (error) {
    toast(errorText(error), 'error');
  } finally {
    element.disabled = false;
  }
}

export function bindAppEvents({
  user,
  role,
  page,
  layout,
  pageContext,
  renderPage,
}) {
  on(
    document,
    'click',
    '[data-lang]',
    (_, element) => void switchLanguage({ element, layout, renderPage }),
  );
  on(document, 'click', '[data-menu]', (_, element) =>
    toggleMenu({ element, role, user }),
  );
  on(document, 'click', '[data-account]', () => {
    if (user) account(pageContext, user);
  });
  on(document, 'click', '[data-notifications]', () => {
    if (user) void notifications(pageContext, layout.refreshUnread);
  });
  on(
    document,
    'click',
    '[data-reset]',
    (_, element) => void resetDemo({ element }),
  );
  on(
    document,
    'click',
    '[data-save]',
    (_, element) =>
      void toggleSavedJob({ element, user, role, page, renderPage }),
  );
}
