import { request } from '../data/data-source.js';
export const current = () => request('GET', '/auth/session');
export const login = (body) =>
  request('POST', '/auth/login', {
    body,
  });
export const register = (body) =>
  request('POST', '/auth/register', {
    body,
  });
export const logout = () => request('POST', '/auth/logout');
export const checkEmail = (email) =>
  request('GET', '/users/email-availability', {
    query: {
      email,
    },
  });
