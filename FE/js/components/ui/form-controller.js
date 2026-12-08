import { $, formValues } from '../../core/dom.js';
import { t, errorText } from '../../core/i18n.js';
import {
  isFormField,
  validateField,
  validateForm,
} from '../../core/validate.js';
import { toast } from './toast.js';
let fieldErrorId = 0;
const relatedFields = {
  password: ['confirmPassword'],
  salaryMin: ['salaryMax'],
  isNegotiable: ['salaryMin', 'salaryMax'],
  mode: ['locationOrLink'],
  role: ['companyName'],
};
const fieldLabel = (field) =>
  field.labels?.[0]?.querySelector(':scope > span')?.textContent?.trim() ||
  field.getAttribute('aria-label') ||
  field.name;
function activeField(form, fieldName) {
  const camelName = fieldName.replace(/_([a-z])/g, (_, letter) =>
    letter.toUpperCase(),
  );
  const field =
    form.elements.namedItem(fieldName) ?? form.elements.namedItem(camelName);
  return isFormField(field) ? field : null;
}
function describeField(field, errorElement, show) {
  const describedBy = new Set(
    (field.getAttribute('aria-describedby') ?? '').split(/\s+/).filter(Boolean),
  );
  if (show) {
    describedBy.add(errorElement.id);
    field.setAttribute('aria-invalid', 'true');
  } else {
    describedBy.delete(errorElement?.id);
    field.removeAttribute('aria-invalid');
  }
  if (describedBy.size)
    field.setAttribute('aria-describedby', [...describedBy].join(' '));
  else field.removeAttribute('aria-describedby');
}
function detailMessage(detail) {
  if (typeof detail === 'string') return detail;
  if (Array.isArray(detail))
    return detail.filter((value) => typeof value === 'string').join(' ');
  if (typeof detail?.message === 'string') {
    return errorText({
      code: detail.code,
      message: detail.message,
    });
  }
  return '';
}
export function bindForm(form, handler, { asyncValidators = {} } = {}) {
  if (!form) return;

  // Keep native constraint semantics, but show errors together in the form.
  form.noValidate = true;
  const alert = $('.form-alert', form);
  const fieldErrors = new Map();
  const feedback = new Map();
  const touched = new Set();
  const pendingChecks = new Map();
  function setFieldError(field, message) {
    let feedbackNode = feedback.get(field);
    if (message) {
      if (!feedbackNode) {
        feedbackNode = document.createElement('small');
        feedbackNode.id = 'form-field-error-' + ++fieldErrorId;
        feedbackNode.className = 'field-error';
        feedbackNode.setAttribute('aria-live', 'polite');
        const label = field.closest('.field, .check');
        if (label?.classList.contains('field')) label.append(feedbackNode);
        else (label ?? field).after(feedbackNode);
        feedback.set(field, feedbackNode);
      }
      if (feedbackNode.textContent !== message)
        feedbackNode.textContent = message;
      feedbackNode.hidden = false;
      fieldErrors.set(field, message);
    } else {
      if (feedbackNode) {
        feedbackNode.hidden = true;
        feedbackNode.textContent = '';
      }
      fieldErrors.delete(field);
    }
    describeField(field, feedbackNode, Boolean(message));
  }
  function showSummary(intro = '') {
    if (!alert) return;
    alert.replaceChildren();
    if (intro) {
      const paragraph = document.createElement('p');
      paragraph.textContent = intro;
      alert.append(paragraph);
    }
    if (!fieldErrors.size) return;
    const list = document.createElement('ul');
    for (const [field, error] of fieldErrors) {
      const item = document.createElement('li');
      item.textContent = fieldLabel(field) + ': ' + error;
      list.append(item);
    }
    alert.append(list);
  }
  function cancelFieldCheck(field) {
    const pending = pendingChecks.get(field);
    if (pending) clearTimeout(pending.timer);
    pendingChecks.delete(field);
  }
  function cancelAllChecks() {
    for (const field of pendingChecks.keys()) cancelFieldCheck(field);
  }
  async function checkRemotely(field, validator) {
    const value = field.value.trim();
    try {
      return (await validator(value, form)) || '';
    } catch {
      // The actual submit endpoint validates again if availability cannot be checked.
      return '';
    }
  }
  function scheduleField(field) {
    cancelFieldCheck(field);
    const token = {};
    pendingChecks.set(field, token);
    token.timer = setTimeout(async () => {
      if (!form.isConnected || form.dataset.busy) return;
      const localError = validateField(field, form);
      const validator = asyncValidators[field.name];
      const initialValue = field.value;
      const error =
        localError ||
        (validator && initialValue.trim()
          ? await checkRemotely(field, validator)
          : '');
      if (
        pendingChecks.get(field) !== token ||
        initialValue !== field.value ||
        !form.isConnected
      )
        return;
      pendingChecks.delete(field);
      setFieldError(field, error);
      showSummary();
    }, 300);
  }
  function onFieldInteraction(event) {
    const field = event.target;
    if (!isFormField(field)) return;
    touched.add(field);
    scheduleField(field);
    for (const name of relatedFields[field.name] ?? []) {
      const related = activeField(form, name);
      if (related && touched.has(related)) scheduleField(related);
      for (const existing of fieldErrors.keys()) {
        if (existing.name === name && !isFormField(existing))
          setFieldError(existing, '');
      }
    }
  }
  form.addEventListener('input', onFieldInteraction);
  form.addEventListener('change', onFieldInteraction);
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (form.dataset.busy) return;
    cancelAllChecks();
    const localErrors = validateForm(form);
    for (const field of fieldErrors.keys()) setFieldError(field, '');
    for (const [field, error] of localErrors) {
      touched.add(field);
      setFieldError(field, error);
    }
    if (localErrors.size) {
      showSummary(t('component.formController.reviewTheFollowingFields'));
      localErrors.keys().next().value?.focus();
      return;
    }
    form.dataset.busy = '1';
    const button = $('button[type=submit]', form);
    const buttonLabel = button?.textContent;
    if (button) {
      button.disabled = true;
      button.textContent = t('common.loading');
    }
    showSummary();
    try {
      const values = formValues(form);
      await handler(values, form);
    } catch (error) {
      for (const [name, detail] of Object.entries(error?.details ?? {})) {
        const field = activeField(form, name);
        const message = detailMessage(detail);
        if (!field || !message) continue;
        touched.add(field);
        setFieldError(field, message);
      }
      const message = errorText(error);
      if (alert) showSummary(message);
      else toast(message, 'error');
      fieldErrors.keys().next().value?.focus();
    } finally {
      delete form.dataset.busy;
      if (button) {
        button.disabled = false;
        button.textContent = buttonLabel;
      }
    }
  });
}
export const formAlert = () =>
  '<div class="form-alert full" role="alert"></div>';
