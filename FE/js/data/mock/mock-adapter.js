import { MOCK_DELAY } from '../../config.js';
import { adminRoutes } from './handlers/admin.js';
import { aiRoutes } from './handlers/ai.js';
import { applicationRoutes } from './handlers/applications.js';
import { authRoutes } from './handlers/auth.js';
import { requestContext } from './handlers/context.js';
import { cvRoutes } from './handlers/cvs.js';
import { employerRoutes } from './handlers/employer.js';
import { fail } from './handlers/helpers.js';
import { jobRoutes } from './handlers/jobs.js';
import { notificationRoutes } from './handlers/notifications.js';
import { profileRoutes } from './handlers/profile.js';
import { savedJobRoutes } from './handlers/saved-jobs.js';

const routes = {
  ...authRoutes,
  ...jobRoutes,
  ...savedJobRoutes,
  ...profileRoutes,
  ...cvRoutes,
  ...aiRoutes,
  ...applicationRoutes,
  ...notificationRoutes,
  ...employerRoutes,
  ...adminRoutes,
};

const exactRoutes = Object.fromEntries(
  Object.entries(routes).filter(([pattern]) => !pattern.includes('/:')),
);

const parameterizedRoutes = Object.entries(routes)
  .filter(([pattern]) => pattern.includes('/:'))
  .map(([pattern, handler]) => {
    const names = [...pattern.matchAll(/:(\w+)/g)].map((match) => match[1]);
    const matcher = new RegExp('^' + pattern.replace(/:\w+/g, '(\\d+)') + '$');
    return { names, matcher, handler };
  });

export function dispatch(method, path, options) {
  const key = method + ' ' + path;
  if (Object.hasOwn(exactRoutes, key))
    return exactRoutes[key](requestContext(options), {});

  for (const { names, matcher, handler } of parameterizedRoutes) {
    const match = matcher.exec(key);
    if (!match) continue;
    const parameters = Object.fromEntries(
      names.map((name, index) => [name, Number(match[index + 1])]),
    );
    return handler(requestContext(options), parameters);
  }

  fail('NOT_FOUND', 'Không tìm thấy thao tác.');
}

export async function request(method, path, options) {
  const { min, max } = MOCK_DELAY;
  await new Promise((resolve) =>
    setTimeout(resolve, min + Math.random() * Math.max(0, max - min)),
  );
  return dispatch(method, path, options);
}
