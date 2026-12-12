const API_BASE = `${import.meta.env.VITE_API_URL ?? ''}/api`;

/** Error thrown for any failed request, normalised from the API's error shape. */
export class HttpError extends Error {
  constructor(message, { status = 0, code, details = [] } = {}) {
    super(message);
    this.name = 'HttpError';
    this.status = status;
    this.code = code;
    this.details = details;
  }

  /** Server field errors as `{ fieldName: message }`, ready to show next to form inputs. */
  get fieldErrors() {
    const errors = {};
    for (const { field, message } of this.details) {
      if (field && !errors[field]) errors[field] = message;
    }
    return errors;
  }
}

let unauthorizedHandler = null;

/** Lets the auth layer react when any request finds the session has expired. */
export function onUnauthorized(handler) {
  unauthorizedHandler = handler;
  return () => {
    if (unauthorizedHandler === handler) unauthorizedHandler = null;
  };
}

function buildUrl(path, query) {
  const url = `${API_BASE}${path}`;
  if (!query) return url;

  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined && value !== null && value !== '') params.set(key, value);
  }
  const search = params.toString();
  return search ? `${url}?${search}` : url;
}

export async function request(path, { method = 'GET', body, query, signal } = {}) {
  let response;
  try {
    response = await fetch(buildUrl(path, query), {
      method,
      signal,
      credentials: 'include',
      headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch (err) {
    if (err.name === 'AbortError') throw err;
    throw new HttpError('Cannot reach the server. Check your connection and try again.');
  }

  if (response.status === 204) return null;

  const payload = await response.json().catch(() => null);

  if (!response.ok) {
    if (response.status === 401 && !path.startsWith('/auth/')) unauthorizedHandler?.();

    const error = payload?.error;
    throw new HttpError(error?.message ?? `Request failed with status ${response.status}`, {
      status: response.status,
      code: error?.code,
      details: error?.details ?? [],
    });
  }

  return payload;
}
