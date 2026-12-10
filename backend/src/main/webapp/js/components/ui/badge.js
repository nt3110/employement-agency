import { esc } from '../../core/dom.js';
import { enumLabel } from '../../core/i18n.js';
import { BADGE } from '../../core/enums.js';
export const badge = (type, value) =>
  `<span class="badge ${BADGE[type]?.[value] ?? 'neutral'}">${esc(
    enumLabel(
      {
        application: 'applicationStatus',
        job: 'jobStatus',
        company: 'companyStatus',
        user: 'userStatus',
      }[type],
      value,
    ),
  )}</span>`;
