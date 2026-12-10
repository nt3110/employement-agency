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
import { icon } from '../../components/ui/index.js';
import { authShell } from '../../components/domain/auth-shell.js';
function login(pageContext) {
  pageContext.paint(
    authShell(`<form id="login-form" class="stack">
      ${input('email', 'Email', { type: 'email', attr: 'required maxlength="255" autocomplete="email"' })}
      <label class="field"><span>${t('form.password')}</span><span class="pw-input"><input name="password" type="password" required autocomplete="current-password"><button type="button" class="pw-toggle" data-pw aria-label="${t('ui.showPassword')}">${icon('eye')}</button></span></label>
      ${formAlert()}${submit(t('nav.login'))}</form>
      <p class="auth-switch">${t('ui.noAccount')} <a href="${esc(href('register.html', { next: pageContext.query.next }))}">${t('nav.register')}</a></p>`),
  );
  const form = $('#login-form', pageContext.main);
  $('[data-pw]', form).onclick = (e) => {
    const f = form.elements.password;
    f.type = f.type === 'password' ? 'text' : 'password';
    e.currentTarget.innerHTML = icon(f.type === 'password' ? 'eye' : 'eyeOff');
  };
  bindForm(form, async (data) => {
    const signedInUser = await auth.login(data);
    setSession(signedInUser);
    location.assign(afterLogin(signedInUser, pageContext.query.next));
  });
}
void start(login);
