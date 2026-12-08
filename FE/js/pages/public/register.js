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
import { authShell } from '../../components/domain/auth-shell.js';
function register(pageContext) {
  pageContext.paint(
    authShell(
      `<form id="register-form" class="stack-sm">
      ${input('fullName', t('form.fullName'), {
        attr: 'required maxlength="150" autocomplete="name"',
      })}${input('email', 'Email', {
        type: 'email',
        attr: 'required maxlength="255" autocomplete="email"',
      })}${select('role', t('form.role'), enumOptions('userRole', ['candidate', 'employer']))}
      <div id="company-field" hidden>
      ${input('companyName', t('public.register.companyName'), {
        attr: 'maxlength="200" autocomplete="organization"',
      })}</div>
      ${input('password', t('form.password'), {
        type: 'password',
        attr: 'required minlength="8" autocomplete="new-password"',
        hint: t('public.register.useAFakePasswordForThisDemo'),
      })}${input('confirmPassword', t('public.register.confirmPassword'), {
        type: 'password',
        attr: 'required minlength="8" autocomplete="new-password"',
      })}${formAlert()}${submit(t('nav.register'))}</form>
      <p>
      ${t('public.register.alreadyHaveAnAccount')} <a href="${esc(
        href('login.html', {
          next: pageContext.query.next,
        }),
      )}">${t('nav.login')}</a>
      </p>`,
      true,
    ),
  );
  const form = $('#register-form', pageContext.main);
  form.elements.role.onchange = () => {
    const employer = form.elements.role.value === 'employer';
    $('#company-field', form).hidden = !employer;
    form.elements.companyName.required = employer;
  };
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
