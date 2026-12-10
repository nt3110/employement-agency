import { API_BASE } from '../config.js';
import { AppError } from '../core/errors.js';
export async function request(method, path, { query = {}, body } = {}) {
  const url = new URL(API_BASE.replace(/\/$/, '') + path, location.origin);
  for (const [name, value] of Object.entries(query))
    if (value !== undefined && value !== null && value !== '')
      url.searchParams.set(name, String(value));
  try {
    const response = await fetch(url, {
      method,
      credentials: 'same-origin',
      headers: {
        Accept: 'application/json',
        ...(body === undefined
          ? {}
          : {
              'Content-Type': 'application/json',
            }),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: AbortSignal.timeout(10000),
    });
    const data =
      response.status === 204 ? null : await response.json().catch(() => null);
    if (!response.ok) {
      const error = new AppError(
        data?.code ?? 'HTTP_ERROR',
        data?.message ?? 'HTTP ' + response.status,
        data?.details,
      );
      error.i18nKey = data?.i18nKey;
      error.params = data?.params;
      throw error;
    }
    return data;
  } catch (error) {
    if (error instanceof AppError) throw error;
    throw new AppError('NETWORK', 'Không kết nối được dịch vụ.');
  }
}
