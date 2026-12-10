import { start } from '../../app.js';
import { $, $$, esc, href } from '../../core/dom.js';
import { t, enumLabel } from '../../core/i18n.js';
import { afterLogin } from '../../core/guard.js';
import { setSession } from '../../core/session.js';
import { auth } from '../../services/index.js';
import {
  btn,
  submit,
  input,
  bindForm,
  formAlert,
} from '../../components/ui/index.js';
import { authShell } from '../../components/domain/auth-shell.js';
const demoRows = [
  ['candidate@verda.test', 'candidate'],
  ['employer@verda.test', 'employer'],
  ['pending@verda.test', 'pending'],
  ['admin@verda.test', 'admin'],
];
function login(pageContext) {
  const demos = demoRows
    .map(([email, key]) =>
      btn(
        key === 'pending'
          ? t('public.login.pendingEmployer')
          : enumLabel('userRole', key),
        'small secondary',
        'data-demo="' + email + '"',
      ),
    )
    .join('');
  pageContext.paint(
    authShell(`<form id="login-form" class="stack">
      ${input('email', 'Email', {
        type: 'email',
        attr: 'required maxlength="255" autocomplete="email"',
      })}${input('password', t('form.password'), {
        type: 'password',
        attr: 'required autocomplete="current-password"',
      })}${formAlert()}${submit(t('nav.login'))}</form>
      <div class="stack-sm"><strong>${t('public.login.demoAccounts')}</strong>
      <div class="row">
      ${demos}</div><small class="muted">${t('public.login.demoOnlyDoNotEnterARealPassword')}</small>
      </div>
      <p>
      ${t('public.login.newHere')} <a href="${esc(
        href('register.html', {
          next: pageContext.query.next,
        }),
      )}">${t('nav.register')}</a>
      </p>`),
  );
  const form = $('#login-form', pageContext.main);
  $$('[data-demo]', pageContext.main).forEach(
    (actionButton) =>
      (actionButton.onclick = () => {
        form.elements.email.value = actionButton.dataset.demo;
        form.elements.password.value = 'Verda123';
        form.elements.email.focus();
      }),
  );
  bindForm(form, async (data) => {
    const signedInUser = await auth.login(data);
    setSession(signedInUser);
    location.assign(afterLogin(signedInUser, pageContext.query.next));
  });
}
void start(login);
