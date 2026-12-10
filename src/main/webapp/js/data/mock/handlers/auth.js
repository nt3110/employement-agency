import { nextId, reset } from '../db.js';
import { makeRow } from '../schema.js';
import {
  audit,
  clean,
  fail,
  creationAudit,
  now,
  publicUser,
  requireCondition,
} from './helpers.js';
import { AI_KEY, LOGIN_KEY, recentUses } from './limits.js';

const isValidEmail = (email) =>
  email.length <= 255 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
const tooManyAttempts = 'Bạn nhập sai quá nhiều lần. Hãy thử lại sau 10 phút.';

function getSession({ db, currentUser }) {
  return currentUser ? publicUser(db, currentUser) : null;
}

function login({ db, body, commit }) {
  const email = clean(body.email).toLowerCase();
  const attempts = recentUses(LOGIN_KEY, email);
  requireCondition(attempts.count < 5, 'THROTTLED', tooManyAttempts);

  const user = db.users.find(
    (entry) => entry.email === email && entry.password_hash === body.password,
  );
  if (!user) {
    attempts.add();
    if (attempts.count === 4) fail('THROTTLED', tooManyAttempts);
    fail('LOGIN_FAILED', 'Email hoặc mật khẩu không đúng.');
  }

  requireCondition(user.status === 'active', 'LOCKED', 'Tài khoản đã bị khóa.');
  attempts.clear();
  audit(db, user, 'LOGIN', 'user', user.id);
  return commit(publicUser(db, user));
}

function logout({ db, currentUser, commit }) {
  if (currentUser) audit(db, currentUser, 'LOGOUT', 'user', currentUser.id);
  return commit({ ok: true });
}

function checkEmail({ db, query }) {
  const email = clean(query.email).toLowerCase();
  return {
    available:
      isValidEmail(email) && !db.users.some((user) => user.email === email),
  };
}

function register({ db, body, commit }) {
  const email = clean(body.email).toLowerCase();
  const fullName = clean(body.fullName);
  const companyName = clean(body.companyName);
  const password = String(body.password ?? '');
  const role = body.role;

  requireCondition(isValidEmail(email), 'VALIDATION', 'Email không hợp lệ.', {
    email: 'Email không hợp lệ.',
  });
  requireCondition(
    !db.users.some((user) => user.email === email),
    'DUPLICATE',
    'Email này đã được dùng.',
    { email: 'Email đã tồn tại.' },
  );
  requireCondition(
    fullName && fullName.length <= 150,
    'VALIDATION',
    'Họ tên phải từ 1 đến 150 ký tự.',
    { fullName: 'Nhập họ tên từ 1 đến 150 ký tự.' },
  );
  requireCondition(
    password.length >= 8 && /[a-z]/i.test(password) && /\d/.test(password),
    'VALIDATION',
    'Mật khẩu phải có ít nhất 8 ký tự, gồm chữ và số.',
    { password: 'Dùng ít nhất 8 ký tự, gồm chữ và số.' },
  );
  requireCondition(
    password === body.confirmPassword,
    'VALIDATION',
    'Hai mật khẩu không trùng khớp.',
    { confirmPassword: 'Hai mật khẩu không trùng khớp.' },
  );
  requireCondition(
    ['candidate', 'employer'].includes(role),
    'VALIDATION',
    'Vai trò không hợp lệ.',
  );
  requireCondition(
    role !== 'employer' || (companyName && companyName.length <= 200),
    'VALIDATION',
    'Nhập tên công ty tối đa 200 ký tự.',
    { companyName: 'Nhập tên công ty tối đa 200 ký tự.' },
  );

  const timestamp = now();
  const userId = nextId(db.users);
  const user = makeRow('users', {
    id: userId,
    email,
    full_name: fullName,
    password_hash: password, // Mật khẩu giả, không dùng tài khoản thật trên bản demo.
    role,
    status: 'active',
    ...creationAudit(userId, timestamp),
  });
  db.users.push(user);

  if (role === 'candidate') {
    db.candidate_profiles.push(
      makeRow('candidate_profiles', {
        user_id: user.id,
        is_searchable: false,
        updated_at: timestamp,
        updated_by: user.id,
      }),
    );
  } else {
    const companyId = nextId(db.companies);
    db.companies.push(
      makeRow('companies', {
        id: companyId,
        name: companyName,
        status: 'pending',
        ...creationAudit(user.id, timestamp),
      }),
    );
    db.company_members.push(
      makeRow('company_members', {
        user_id: user.id,
        company_id: companyId,
        created_at: timestamp,
      }),
    );
  }

  audit(db, user, 'REGISTER', 'user', user.id, { role });
  return commit(publicUser(db, user));
}

function resetDemo() {
  reset();
  localStorage.removeItem(LOGIN_KEY);
  localStorage.removeItem(AI_KEY);
  return { ok: true };
}

export const authRoutes = {
  'GET /auth/session': getSession,
  'POST /auth/login': login,
  'POST /auth/logout': logout,
  'GET /users/email-availability': checkEmail,
  'POST /auth/register': register,
  'POST /demo/reset': resetDemo,
};
