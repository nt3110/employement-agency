import { request } from '../data/data-source.js';
export const get = () => request('GET', '/me');
export const update = (body) =>
  request('PATCH', '/me', {
    body,
  });
export const setAiConsent = (enabled) =>
  request('PUT', '/me/ai-consent', {
    body: {
      enabled,
    },
  });
