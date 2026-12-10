import { start } from '../../app.js';
import { $, esc } from '../../core/dom.js';
import { t, errorText } from '../../core/i18n.js';
import { initials } from '../../core/format.js';
import { catalog, profile } from '../../services/index.js';
import { input, select, entityOpts, formAlert, bindForm, toast, icon } from '../../components/ui/index.js';
const toggleRow = (name, title, hint, checked) => `<label class="toggle-row">
  <span class="toggle-text"><strong>${esc(title)}</strong><small class="muted">${esc(hint)}</small></span>
  <span class="switch"><input type="checkbox" name="${name}" ${checked ? 'checked' : ''}><i></i></span></label>`;
async function profilePage(pageContext) {
  const [data, locations] = await Promise.all([profile.get(), catalog.listLocations()]);
  pageContext.paint(`<form id="profile" class="stack">
      <div class="titlebar"><h1>${t('candidate.profile.myProfile')}</h1>
      <p class="muted">${t('candidate.profile.manageYourInformationAndPrivacySettings')}</p></div>
      <section class="card stack"><h2>${t('candidate.profile.basicInformation')}</h2>
      <div class="form-grid">
      ${input('fullName', t('form.fullName'), { value: data.fullName, attr: 'required maxlength="150"' })}
      <label class="field"><span>Email</span><span class="locked-input"><input name="email" value="${esc(data.email)}" readonly>${icon('lock')}</span><small>${t('ui.emailLocked')}</small></label>
      ${input('phone', t('candidate.profile.phoneNumber'), { value: data.phone, type: 'tel', cls: 'mono-input', attr: 'maxlength="20" pattern="\\+?[0-9]{1,20}"' })}
      ${select('locationId', t('form.location'), entityOpts(locations), { value: data.locationId, first: t('candidate.profile.selectLocation') })}
      </div></section>
      <section class="card stack-sm"><h2>${t('ui.privacyAi')}</h2>
      ${toggleRow('isSearchable', t('ui.discoverTitle'), t('ui.discoverHint'), data.isSearchable)}
      ${toggleRow('aiConsent', t('ui.aiTitle'), t('ui.aiHint'), data.aiConsent)}
      <p id="consent-message" class="small-text muted" aria-live="polite"></p></section>
      ${formAlert()}
      <div class="form-actions"><a class="btn secondary" href="">${t('ui.cancel')}</a><button type="submit" class="btn primary">${t('ui.saveChanges')}</button></div>
      </form>`);
  const form = $('#profile', pageContext.main);
  bindForm(form, async (formData) => {
    const updated = await profile.update({ ...formData, isSearchable: !!formData.isSearchable });
    pageContext.user.fullName = updated.fullName;
    toast(t('candidate.profile.profileSaved'));
  });
  const toggle = $('[name=aiConsent]', pageContext.main);
  toggle.onchange = async () => {
    const enabled = toggle.checked;
    toggle.disabled = true;
    try {
      await profile.setAiConsent(enabled);
      $('#consent-message', pageContext.main).textContent = t('candidate.profile.preferenceSaved');
    } catch (error) {
      toggle.checked = !enabled;
      toast(errorText(error), 'error');
    } finally {
      toggle.disabled = false;
    }
  };
}
void start(profilePage);
