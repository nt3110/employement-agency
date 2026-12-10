import { start } from '../../app.js';
import { $ } from '../../core/dom.js';
import { t, errorText } from '../../core/i18n.js';
import { catalog, profile } from '../../services/index.js';
import {
  submit,
  title,
  input,
  select,
  check,
  entityOpts,
  formAlert,
  bindForm,
  toast,
} from '../../components/ui/index.js';
async function profilePage(pageContext) {
  const [profileData, locations] = await Promise.all([
    profile.get(),
    catalog.listLocations(),
  ]);
  pageContext.paint(
    title(
      t('candidate.profile.myProfile'),
      t('candidate.profile.manageYourInformationAndPrivacySettings'),
    ) +
      `<div class="stack">
      <form class="card stack" id="profile">
      <h2>
      ${t('candidate.profile.basicInformation')}</h2>
      <div class="form-grid">
      ${input('fullName', t('form.fullName'), {
        value: profileData.fullName,
        attr: 'required maxlength="150"',
      })}${input('email', 'Email', {
        value: profileData.email,
        attr: 'readonly',
      })}${input('phone', t('candidate.profile.phoneNumber'), {
        value: profileData.phone,
        type: 'tel',
        attr: 'maxlength="20" pattern="\\+?[0-9]{1,20}"',
      })}${select('locationId', t('form.location'), entityOpts(locations), {
        value: profileData.locationId,
        first: t('candidate.profile.selectLocation'),
      })}</div>
      ${check('isSearchable', t('candidate.profile.makeMyProfileSearchable'), profileData.isSearchable)}${formAlert()}
      <div>
      ${submit(t('candidate.profile.saveProfile'))}</div>
      </form>
      <section class="card stack-sm">
      <h2>
      ${t('candidate.profile.privacyAi')}</h2>
      <p class="muted">
      ${t('candidate.profile.allowUseOfTheTitleAndSelectedSkills')}</p>
      ${check('aiConsent', t('candidate.profile.allowAiSummarySuggestions'), profileData.aiConsent)}
      <p id="consent-message" class="small-text muted" aria-live="polite">
      </p>
      </section>
      </div>`,
  );
  bindForm($('#profile', pageContext.main), async (formData) => {
    const updated = await profile.update({
      ...formData,
      isSearchable: !!formData.isSearchable,
    });
    pageContext.user.fullName = updated.fullName;
    toast(t('candidate.profile.profileSaved'));
  });
  const toggle = $('[name=aiConsent]', pageContext.main);
  toggle.onchange = async () => {
    const enabled = toggle.checked;
    toggle.disabled = true;
    try {
      await profile.setAiConsent(enabled);
      $('#consent-message', pageContext.main).textContent = t(
        'candidate.profile.preferenceSaved',
      );
    } catch (error) {
      toggle.checked = !enabled;
      toast(errorText(error), 'error');
    } finally {
      toggle.disabled = false;
    }
  };
}
void start(profilePage);
