import { auth } from '../services/index.js';
import { requireRole } from './guard.js';
import { lang } from './i18n.js';
import { session, setSession } from './session.js';
import { store } from './store.js';

/** The cached session is a hint: validate it against the active data source. */
export async function bootstrapSession(role) {
  let user = null;
  if (session()) {
    user = await auth.current();
    setSession(user);
  }

  const allowed = requireRole(role, user);
  if (allowed) {
    store.set('user', user);
    store.set('lang', lang());
  }

  return { user, allowed };
}
