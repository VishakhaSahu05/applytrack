/**
 * Where to send a user after they log in: back to the protected page that
 * sent them to /login (including its query string), or the dashboard.
 */
export function postLoginPath(location) {
  const from = location.state?.from;
  return from ? `${from.pathname}${from.search ?? ''}` : '/';
}
