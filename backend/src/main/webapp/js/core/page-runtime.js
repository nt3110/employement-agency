import { $, params } from './dom.js';
import { applyI18n, errorText, lang, t } from './i18n.js';
import { btn, empty, skeleton, toast } from '../components/ui/index.js';

function withBusyControl(handler) {
  return async (event) => {
    const control = event?.currentTarget;
    if (control?.disabled) return;
    if (control) control.disabled = true;

    try {
      await handler(event);
    } catch (error) {
      toast(errorText(error), 'error');
    } finally {
      if (control) control.disabled = false;
    }
  };
}

export function preparePage(main, role) {
  main.classList.add('page-main');
  if (!role) main.classList.add('wrap');
  main.tabIndex = -1;
}

export function showPageError(main, heading, error, retry) {
  main.innerHTML = empty(
    heading,
    errorText(error),
    btn(t('common.retry'), 'secondary', 'data-retry'),
  );
  $('[data-retry]', main).onclick = retry;
  applyI18n(main);
}

export function createPageRuntime({ main, user, render }) {
  let renderCount = 0;
  const pageContext = {
    main,
    user,
    query: params(),
    get lang() {
      return lang();
    },
    paint(html) {
      main.innerHTML = html;
      applyI18n(main);
    },
    reload: renderPage,
    action: withBusyControl,
  };

  async function renderPage() {
    const renderId = ++renderCount;
    const isCurrent = () => renderId === renderCount;

    main.setAttribute('aria-busy', 'true');
    main.innerHTML = skeleton();

    try {
      await render({
        ...pageContext,
        paint(html) {
          if (isCurrent()) pageContext.paint(html);
        },
      });
      if (isCurrent()) {
        const heading = $('h1', main);
        document.title = heading
          ? heading.textContent + ' | Verda Jobs'
          : 'Verda Jobs';
      }
    } catch (error) {
      if (isCurrent()) {
        showPageError(main, t('app.couldNotLoadThisPage'), error, renderPage);
      }
    } finally {
      if (isCurrent()) main.removeAttribute('aria-busy');
    }
  }

  return { pageContext, renderPage };
}
