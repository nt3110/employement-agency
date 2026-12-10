import { read, save } from '../db.js';
import { byId, member } from '../relations.js';
import { session } from '../../../core/session.js';
import { found, requireCondition } from './helpers.js';

export function requestContext({ query = {}, body = {} } = {}) {
  const db = read();
  const signedIn = byId(db.users, session()?.id);
  const currentUser = signedIn?.status === 'active' ? signedIn : null;

  function requireRole(...roles) {
    requireCondition(currentUser, 'UNAUTHENTICATED', 'Vui lòng đăng nhập.');
    requireCondition(
      roles.includes(currentUser.role),
      'FORBIDDEN',
      'Bạn không có quyền thực hiện thao tác này.',
    );
    return currentUser;
  }

  function employerCompany() {
    const employer = requireRole('employer');
    return found(
      byId(db.companies, member(db, employer.id)?.company_id),
      'Công ty',
    );
  }

  function commit(result) {
    save(db);
    return result;
  }

  return {
    db,
    currentUser,
    query: query ?? {},
    body: body ?? {},
    requireRole,
    employerCompany,
    commit,
  };
}
