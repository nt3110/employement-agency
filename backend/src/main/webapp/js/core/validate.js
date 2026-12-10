import { CvTemplate, InterviewMode, JobLevel, JobType } from './enums.js';
import { t } from './i18n.js';
export function debounce(callback, delayMs = 300) {
  let timer;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => callback(...args), delayMs);
  };
}
export function isFormField(field) {
  return Boolean(
    field?.name &&
    ['INPUT', 'SELECT', 'TEXTAREA'].includes(field.tagName) &&
    !field.disabled &&
    !field.readOnly &&
    !['button', 'hidden', 'reset', 'submit'].includes(field.type) &&
    !field.closest('[hidden]'),
  );
}
function localDate() {
  const now = new Date();
  const offset = now.getTimezoneOffset() * 60_000;
  return new Date(now.getTime() - offset).toISOString().slice(0, 10);
}
function validateBusinessField(field, form, value) {
  switch (field.name) {
    case 'password':
      if (
        form.elements.namedItem('confirmPassword') &&
        (!/[A-Za-z]/.test(value) || !/\d/.test(value))
      ) {
        return t('validation.includeBothALetterAndANumberIn');
      }
      break;
    case 'confirmPassword':
      if (value !== form.elements.namedItem('password')?.value) {
        return t('validation.thePasswordsDoNotMatch');
      }
      break;
    case 'phone':
      if (!/^\+?\d{1,20}$/.test(value) || value.length > 20) {
        return t('validation.useAtMost20CharactersDigitsAndAn');
      }
      break;
    case 'templateCode':
      if (!CvTemplate.includes(value))
        return t('validation.chooseAValidCvTemplate');
      break;
    case 'jobType':
      if (!JobType.includes(value)) return t('validation.chooseAValidJobType');
      break;
    case 'jobLevel':
      if (!JobLevel.includes(value))
        return t('validation.chooseAValidJobLevel');
      break;
    case 'headcount':
      if (!Number.isInteger(Number(value)) || Number(value) < 1) {
        return t('validation.enterAPositiveWholeNumberOfOpenings');
      }
      break;
    case 'deadline':
      if (value < localDate())
        return t('validation.theDeadlineCannotBeEarlierThanToday');
      break;
    case 'salaryMax': {
      const minimum = form.elements.namedItem('salaryMin')?.value;
      if (
        minimum !== '' &&
        minimum !== undefined &&
        Number(value) < Number(minimum)
      ) {
        return t('validation.maximumSalaryMustBeAtLeastTheMinimum');
      }
      break;
    }
    case 'mode':
      if (!InterviewMode.includes(value))
        return t('validation.chooseAValidInterviewMode');
      break;
    case 'scheduledAt':
      if (
        !Number.isFinite(Date.parse(value)) ||
        new Date(value) <= new Date()
      ) {
        return t('validation.chooseAFutureInterviewDateAndTime');
      }
      break;
    case 'locationOrLink':
      if (form.elements.namedItem('mode')?.value === 'online') {
        try {
          const url = new URL(value);
          if (['https:', 'http:'].includes(url.protocol)) break;
        } catch {
          // A malformed URL gets the same guidance as an unsupported protocol.
        }
        return t('validation.useAnInterviewLinkBeginningWithHttpOr');
      }
      break;
  }
  return '';
}
export function validateField(field, form = field?.form) {
  if (!isFormField(field)) return '';
  const value = field.type === 'password' ? field.value : field.value.trim();
  const validity = field.validity;
  if (validity?.badInput) return t('validation.enterAValidValue');
  if (
    validity?.valueMissing ||
    (field.required && !value && field.type !== 'checkbox')
  ) {
    return t('validation.thisFieldIsRequired');
  }
  if (!value || field.type === 'checkbox' || field.type === 'radio') return '';
  if (field.minLength >= 0 && value.length < field.minLength) {
    return t('validation.minimumLength') + ' ' + field.minLength + '.';
  }
  if (field.maxLength >= 0 && value.length > field.maxLength) {
    return t('validation.maximumLength') + ' ' + field.maxLength + '.';
  }
  if (validity?.typeMismatch) {
    return field.type === 'email'
      ? t('validation.enterAValidEmailAddress')
      : t('validation.enterAValidUrl');
  }
  const businessError = validateBusinessField(field, form, value);
  if (businessError) return businessError;
  if (
    validity?.rangeUnderflow ||
    validity?.rangeOverflow ||
    validity?.stepMismatch
  ) {
    return t('validation.theValueIsOutsideThePermittedRange');
  }
  if (validity?.patternMismatch)
    return t('validation.theValueHasTheWrongFormat');
  if (validity?.customError) return field.validationMessage;
  return '';
}
export function validateForm(form) {
  return new Map(
    [...form.elements]
      .filter(isFormField)
      .map((field) => [field, validateField(field, form)])
      .filter(([, error]) => Boolean(error)),
  );
}
