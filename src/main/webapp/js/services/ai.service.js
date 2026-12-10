import { request } from '../data/data-source.js';
export const suggestSummary = (body) =>
  request('POST', '/ai/suggest-summary', {
    body,
  });
