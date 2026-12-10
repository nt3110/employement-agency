import { start } from '../../app.js';
import { $, $$, esc, href, formValues } from '../../core/dom.js';
import { t, enumOptions, enumLabel } from '../../core/i18n.js';
import { UserRole, UserStatus } from '../../core/enums.js';
import { formatDate } from '../../core/format.js';
import { admin } from '../../services/index.js';
import {
  btn,
  submit,
  link,
  title,
  input,
  select,
  empty,
  table,
  toast,
  confirm,
  badge,
  pagination,
} from '../../components/ui/index.js';
const all = () => t('common.all');
async function users(pageContext) {
  const query = pageContext.query,
    result = await admin.listUsers(query);
  pageContext.paint(
    title(t('nav.users'), t('admin.users.searchFilterAndManageAccountStatus')) +
      `<div class="stack">
      <form id="user-filters" class="card form-grid align-end">
      ${input('q', t('admin.users.nameOrEmail'), {
        value: query.q,
      })}${select('role', t('form.role'), enumOptions('userRole', UserRole), {
        value: query.role,
        first: all(),
      })}${select(
        'status',
        t('common.status'),
        enumOptions('userStatus', UserStatus),
        {
          value: query.status,
          first: all(),
        },
      )}
      <div class="row">
      ${submit(t('common.search'))}${link(t('common.clearFilters'), 'admin/users.html')}</div>
      </form>
      ${
        result.items.length
          ? table(
              [
                t('admin.users.user'),
                'Email',
                t('form.role'),
                t('common.status'),
                t('admin.users.created'),
                t('common.actions'),
              ],
              result.items.map((account) => [
                `<strong>${esc(account.fullName)}</strong><p class="small-text muted">${esc(account.companyName)}</p>`,
                esc(account.email),
                esc(enumLabel('userRole', account.role)),
                badge('user', account.status),
                esc(formatDate(account.createdAt)),
                account.id === pageContext.user.id
                  ? '—'
                  : btn(
                      account.status === 'locked'
                        ? t('admin.users.unlock')
                        : t('admin.users.lock'),
                      'secondary small',
                      'data-user="' + Number(account.id) + '"',
                    ),
              ]),
            )
          : empty(t('admin.users.noUsersFound'))
      }${pagination(result, 'admin/users.html', query)}</div>`,
  );
  $('#user-filters', pageContext.main).onsubmit = (event) => {
    event.preventDefault();
    location.assign(href('admin/users.html', formValues(event.currentTarget)));
  };
  $$('[data-user]', pageContext.main).forEach(
    (actionButton) =>
      (actionButton.onclick = pageContext.action(async () => {
        const account = result.items.find(
          (accountEntry) =>
            accountEntry.id === Number(actionButton.dataset.user),
        );
        const locked = account.status === 'locked';
        if (
          !(await confirm(
            locked
              ? t('admin.users.unlockAccount')
              : t('admin.users.lockAccount'),
            account.email,
            {
              danger: !locked,
            },
          ))
        )
          return;
        if (locked) await admin.unlockUser(account.id);
        else await admin.lockUser(account.id);
        toast(t('admin.users.accountUpdated'));
        await pageContext.reload();
      })),
  );
}
void start(users);
