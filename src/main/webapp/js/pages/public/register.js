import { start } from '../../app.js';
import { $, esc, href } from '../../core/dom.js';
import { t, enumOptions } from '../../core/i18n.js';
import { afterLogin } from '../../core/guard.js';
import { setSession } from '../../core/session.js';
import { auth } from '../../services/index.js';
import {
  submit,
  input,
  select,
  bindForm,
  formAlert,
} from '../../components/ui/index.js';
import { icon } from '../../components/ui/index.js';
import { authShell } from '../../components/domain/auth-shell.js';
function register(pageContext) {
  pageContext.paint(
    authShell(
      `<form id="register-form" class="stack-sm">
      <div class="seg" role="radiogroup"><label><input type="radio" name="role" value="candidate" checked><span>${t('ui.candidate')}</span></label><label><input type="radio" name="role" value="employer"><span>${t('ui.employer')}</span></label></div>
      <div id="company-field" class="stack-sm" hidden>
      ${input('companyName', t('public.register.companyName'), { attr: 'maxlength="200" autocomplete="organization"' })}
      <p class="banner">${icon('clock')}${t('ui.companyPending')}</p></div>
      ${input('fullName', t('form.fullName'), { attr: 'required maxlength="150" autocomplete="name"' })}
      ${input('email', 'Email', { type: 'email', attr: 'required maxlength="255" autocomplete="email"' })}
      <label class="field"><span>${t('ui.phoneOptional')} <em class="opt">(${t('ui.optional')})</em></span><input name="phone" type="tel" class="mono" maxlength="20" pattern="\\+?[0-9]{1,20}" autocomplete="tel"></label>
      <div class="form-grid">${input('password', t('form.password'), { type: 'password', attr: 'required minlength="8" autocomplete="new-password"', hint: t('ui.atLeast8') })}${input('confirmPassword', t('public.register.confirmPassword'), { type: 'password', attr: 'required minlength="8" autocomplete="new-password"' })}</div>
      ${formAlert()}${submit(t('nav.register'))}</form>
      <p class="auth-switch">${t('ui.haveAccount')} <a href="${esc(href('login.html', { next: pageContext.query.next }))}">${t('nav.login')}</a></p>`,
      true,
    ),
  );
  const form = $('#register-form', pageContext.main);
  form.addEventListener('change', (event) => {
    if (event.target.name !== 'role') return;
    const employer = event.target.value === 'employer';
    $('#company-field', form).hidden = !employer;
    form.elements.companyName.required = employer;
  });
  bindForm(
    form,
    async (data) => {
      const user = await auth.register(data);
      setSession(user);
      location.assign(afterLogin(user, pageContext.query.next));
    },
    {
      asyncValidators: {
        email: async (email) =>
          (await auth.checkEmail(email)).available
            ? ''
            : t('public.register.thisEmailIsAlreadyInUse'),
      },
    },
  );
}
void start(register);
