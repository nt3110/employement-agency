import { esc } from '../../core/dom.js';
import { t } from '../../core/i18n.js';
const scores = [1, 2, 3, 4, 5];
export function starRating(applicationId, currentRating = 0) {
  const name = 'rating_' + applicationId;
  const label = t('common.rating');
  const options = scores.map((score) => {
    const description = score + ' ' + t('component.starRating.outOf5Stars');
    return (
      '<label class="star-rating-option' +
      (score <= currentRating ? ' star-rating-active' : '') +
      '">' +
      '<input type="radio" name="' +
      esc(name) +
      '" data-rating="' +
      esc(applicationId) +
      '" value="' +
      score +
      '" aria-label="' +
      esc(description) +
      '"' +
      (score === Number(currentRating) ? ' checked' : '') +
      '>' +
      '<span class="star-rating-icon" aria-hidden="true">★</span></label>'
    );
  });
  return (
    '<fieldset class="star-rating" data-rating-group="' +
    esc(applicationId) +
    '"><legend>' +
    esc(label) +
    '</legend><div class="star-rating-options">' +
    options.join('') +
    '</div></fieldset>'
  );
}
export function setStarRating(group, rating = 0) {
  if (!group) return;
  const numericRating = Number(rating);
  for (const input of group.querySelectorAll('[data-rating]')) {
    const score = Number(input.value);
    input.checked = score === numericRating;
    input
      .closest('.star-rating-option')
      ?.classList.toggle('star-rating-active', score <= numericRating);
  }
}
