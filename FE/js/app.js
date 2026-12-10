import { bindAppEvents } from './app-events.js';
import { createLayout } from './components/layout/mount-layout.js';
import { empty, link, title } from './components/ui/index.js';
import { bootstrapSession } from './core/bootstrap-session.js';
import { $ } from './core/dom.js';
import { applyI18n, t } from './core/i18n.js';
import {
  createPageRuntime,
  preparePage,
  showPageError,
} from './core/page-runtime.js';

let started = false;

export async function start(render) {
  if (started) return;
  started = true;

  const main = $('#page');
  const { role, active: page } = document.body.dataset;
  preparePage(main, role);
  applyI18n();

  let sessionState;
  try {
    sessionState = await bootstrapSession(role);
  } catch (error) {
    createLayout({ user: null }).mount();
    showPageError(main, t('app.couldNotCheckYourSession'), error, () =>
      location.reload(),
    );
    return;
  }

  const { user, allowed } = sessionState;
  if (!allowed) return;

  const layout = createLayout({ user, role, page });
  const runtime = createPageRuntime({ main, user, render });
  layout.mount();
  bindAppEvents({ user, role, page, layout, ...runtime });
  await runtime.renderPage();
}

export const errorPage = (code) => (pageContext) => {
  const denied = code === 403;
  pageContext.paint(
    title(denied ? t('app.403AccessDenied') : t('app.404PageNotFound')) +
      empty(
        denied
          ? t('app.youCannotAccessThisPage')
          : t('app.thisPageIsNotAvailable'),
        t('app.goBackToTheHomepageToContinue'),
        link(t('nav.home'), 'index.html', 'primary'),
      ),
  );
};
